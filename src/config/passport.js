'use strict';

const passport = require('passport');
const { Strategy: GoogleStrategy } = require('passport-google-oauth20');
const { Strategy: JwtStrategy, ExtractJwt } = require('passport-jwt');
const env = require('./env');
const supabase = require('./db');
const logger = require('../utils/logger');

// ─── JWT Strategy ─────────────────────────────────────────────────────────────
passport.use(
  new JwtStrategy(
    {
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: env.JWT_SECRET,
    },
    async (payload, done) => {
      try {
        const { data: user, error } = await supabase
          .from('users')
          .select('id, email, role, is_active')
          .eq('id', payload.sub)
          .single();

        if (error || !user) return done(null, false);
        if (!user.is_active) return done(null, false);

        return done(null, user);
      } catch (err) {
        logger.error('JWT strategy error:', err);
        return done(err, false);
      }
    }
  )
);

// ─── Google OAuth Strategy ────────────────────────────────────────────────────
if (env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET) {
  passport.use(
    new GoogleStrategy(
      {
        clientID: env.GOOGLE_CLIENT_ID,
        clientSecret: env.GOOGLE_CLIENT_SECRET,
        callbackURL: env.GOOGLE_CALLBACK_URL,
      },
      async (accessToken, refreshToken, profile, done) => {
        try {
          const email = profile.emails?.[0]?.value;
          if (!email) return done(new Error('No email from Google profile'));

          // Upsert user by oauth provider + id
          const { data: user, error } = await supabase
            .from('users')
            .upsert(
              {
                email,
                full_name: profile.displayName,
                oauth_provider: 'google',
                oauth_provider_id: profile.id,
                is_active: true,
                role: 'user',
              },
              { onConflict: 'oauth_provider_id' }
            )
            .select()
            .single();

          if (error) return done(error);

          // Auto-create wallet if missing
          const { data: wallet } = await supabase
            .from('wallets')
            .select('id')
            .eq('user_id', user.id)
            .single();

          if (!wallet) {
            await supabase.from('wallets').insert({ user_id: user.id, balance: 0 });
          }

          return done(null, user);
        } catch (err) {
          logger.error('Google OAuth error:', err);
          return done(err);
        }
      }
    )
  );
}

module.exports = passport;
