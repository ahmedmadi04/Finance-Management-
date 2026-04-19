'use strict';

const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');
const supabase = require('../../config/db');
const env = require('../../config/env');
const logger = require('../../utils/logger');
const { sendWelcomeEmail } = require('../../utils/email');

const SALT_ROUNDS = 12;

// ─── Token Helpers ────────────────────────────────────────────────────────────

const signAccessToken = (userId, role) =>
  jwt.sign({ sub: userId, role }, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN });

const signRefreshToken = (userId) =>
  jwt.sign({ sub: userId }, env.JWT_REFRESH_SECRET, { expiresIn: env.JWT_REFRESH_EXPIRES_IN });

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

// ─── Auth Service ─────────────────────────────────────────────────────────────

const register = async ({ email, password, full_name }) => {
  // Check existing user
  const { data: existing } = await supabase
    .from('users')
    .select('id')
    .eq('email', email)
    .single();

  if (existing) {
    const err = new Error('Email already registered');
    err.statusCode = 409;
    throw err;
  }

  const password_hash = await bcrypt.hash(password, SALT_ROUNDS);

  // Create user
  const { data: user, error: userError } = await supabase
    .from('users')
    .insert({ email, password_hash, full_name, role: 'user', is_active: true })
    .select('id, email, full_name, role')
    .single();

  if (userError) throw userError;

  // Auto-create wallet
  await supabase.from('wallets').insert({ user_id: user.id, balance: 0, currency: 'USD' });

  // Send welcome email (non-blocking)
  sendWelcomeEmail(user).catch((e) => logger.warn('Welcome email failed:', e));

  // Issue tokens
  const accessToken = signAccessToken(user.id, user.role);
  const refreshToken = signRefreshToken(user.id);

  // Store hashed refresh token
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  await supabase.from('refresh_tokens').insert({
    user_id: user.id,
    token_hash: hashToken(refreshToken),
    expires_at: expiresAt.toISOString(),
  });

  return { user, accessToken, refreshToken };
};

const login = async ({ email, password }) => {
  const { data: user, error } = await supabase
    .from('users')
    .select('id, email, full_name, role, password_hash, is_active, oauth_provider')
    .eq('email', email)
    .single();

  if (error || !user) {
    const err = new Error('Invalid email or password');
    err.statusCode = 401;
    throw err;
  }

  if (!user.is_active) {
    const err = new Error('Account is disabled');
    err.statusCode = 403;
    throw err;
  }

  if (user.oauth_provider && !user.password_hash) {
    const err = new Error(`Please sign in with ${user.oauth_provider}`);
    err.statusCode = 400;
    throw err;
  }

  const isValid = await bcrypt.compare(password, user.password_hash);
  if (!isValid) {
    const err = new Error('Invalid email or password');
    err.statusCode = 401;
    throw err;
  }

  const accessToken = signAccessToken(user.id, user.role);
  const refreshToken = signRefreshToken(user.id);

  // Store hashed refresh token
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  await supabase.from('refresh_tokens').insert({
    user_id: user.id,
    token_hash: hashToken(refreshToken),
    expires_at: expiresAt.toISOString(),
  });

  const { password_hash: _, ...safeUser } = user;
  return { user: safeUser, accessToken, refreshToken };
};

const refresh = async (refreshToken) => {
  let payload;
  try {
    payload = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET);
  } catch {
    const err = new Error('Invalid or expired refresh token');
    err.statusCode = 401;
    throw err;
  }

  const tokenHash = hashToken(refreshToken);
  const { data: stored, error } = await supabase
    .from('refresh_tokens')
    .select('id, revoked, expires_at')
    .eq('token_hash', tokenHash)
    .eq('user_id', payload.sub)
    .single();

  if (error || !stored || stored.revoked || new Date(stored.expires_at) < new Date()) {
    const err = new Error('Refresh token is invalid or has been revoked');
    err.statusCode = 401;
    throw err;
  }

  // Rotate: revoke old, issue new
  await supabase.from('refresh_tokens').update({ revoked: true }).eq('id', stored.id);

  const { data: user } = await supabase
    .from('users')
    .select('id, role, is_active')
    .eq('id', payload.sub)
    .single();

  if (!user || !user.is_active) {
    const err = new Error('User not found or disabled');
    err.statusCode = 401;
    throw err;
  }

  const newAccessToken = signAccessToken(user.id, user.role);
  const newRefreshToken = signRefreshToken(user.id);

  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  await supabase.from('refresh_tokens').insert({
    user_id: user.id,
    token_hash: hashToken(newRefreshToken),
    expires_at: expiresAt.toISOString(),
  });

  return { accessToken: newAccessToken, refreshToken: newRefreshToken };
};

const logout = async (refreshToken) => {
  if (!refreshToken) return;
  const tokenHash = hashToken(refreshToken);
  await supabase
    .from('refresh_tokens')
    .update({ revoked: true })
    .eq('token_hash', tokenHash);
};

const handleOAuthCallback = async (user) => {
  const accessToken = signAccessToken(user.id, user.role);
  const refreshToken = signRefreshToken(user.id);

  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  await supabase.from('refresh_tokens').insert({
    user_id: user.id,
    token_hash: hashToken(refreshToken),
    expires_at: expiresAt.toISOString(),
  });

  return { accessToken, refreshToken };
};

module.exports = { register, login, refresh, logout, handleOAuthCallback };
