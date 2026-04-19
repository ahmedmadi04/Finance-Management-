'use strict';

const { createClient } = require('@supabase/supabase-js');
const env = require('./env');

/**
 * Supabase service-role client (bypasses RLS — use server-side only).
 * Never expose this to the client/browser.
 */
const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

module.exports = supabase;
