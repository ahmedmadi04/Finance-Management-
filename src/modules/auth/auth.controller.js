'use strict';

const authService = require('./auth.service');
const passport = require('passport');
const { success, created, error } = require('../../utils/response');
const env = require('../../config/env');

const register = async (req, res, next) => {
  try {
    const { user, accessToken, refreshToken } = await authService.register(req.body);
    res.cookie('refresh_token', refreshToken, {
      httpOnly: true,
      secure: env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    return created(res, { user, accessToken }, 'Registration successful');
  } catch (err) {
    next(err);
  }
};

const login = async (req, res, next) => {
  try {
    const { user, accessToken, refreshToken } = await authService.login(req.body);
    res.cookie('refresh_token', refreshToken, {
      httpOnly: true,
      secure: env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    return success(res, { user, accessToken }, 'Login successful');
  } catch (err) {
    next(err);
  }
};

const refresh = async (req, res, next) => {
  try {
    // Accept token from cookie OR body
    const token = req.cookies?.refresh_token || req.body?.refresh_token;
    if (!token) {
      return res.status(401).json({ success: false, message: 'Refresh token not provided' });
    }
    const { accessToken, refreshToken } = await authService.refresh(token);
    res.cookie('refresh_token', refreshToken, {
      httpOnly: true,
      secure: env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    return success(res, { accessToken }, 'Token refreshed');
  } catch (err) {
    next(err);
  }
};

const logout = async (req, res, next) => {
  try {
    const token = req.cookies?.refresh_token || req.body?.refresh_token;
    await authService.logout(token);
    res.clearCookie('refresh_token');
    return success(res, null, 'Logged out successfully');
  } catch (err) {
    next(err);
  }
};

const googleOAuth = passport.authenticate('google', { scope: ['profile', 'email'], session: false });

const googleOAuthCallback = (req, res, next) => {
  passport.authenticate('google', { session: false }, async (err, user) => {
    if (err || !user) {
      return res.redirect(`/api/auth/oauth/failure`);
    }
    try {
      const { accessToken, refreshToken } = await authService.handleOAuthCallback(user);
      res.cookie('refresh_token', refreshToken, {
        httpOnly: true,
        secure: env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });
      // Redirect to frontend with access token in query (or use a deeper OAuth flow)
      return res.redirect(`/oauth/success?token=${accessToken}`);
    } catch (e) {
      next(e);
    }
  })(req, res, next);
};

const oauthFailure = (req, res) => {
  return res.status(401).json({ success: false, message: 'OAuth authentication failed' });
};

module.exports = { register, login, refresh, logout, googleOAuth, googleOAuthCallback, oauthFailure };
