'use strict';

const supabase = require('../../config/db');
const cache = require('../../utils/cache');
const { sendSubscriptionEmail } = require('../../utils/email');
const logger = require('../../utils/logger');

const PLANS_CACHE_KEY = 'subscription_plans';

const getPlans = async () => {
  return cache.wrap(
    PLANS_CACHE_KEY,
    async () => {
      const { data, error } = await supabase
        .from('subscription_plans')
        .select('*')
        .order('price', { ascending: true });

      if (error) throw error;
      return data;
    },
    3600 // 1 hour
  );
};

const subscribe = async (userId, planId) => {
  // Get plan
  const { data: plan, error: planErr } = await supabase
    .from('subscription_plans')
    .select('*')
    .eq('id', planId)
    .single();

  if (planErr || !plan) {
    const err = new Error('Subscription plan not found');
    err.statusCode = 404;
    throw err;
  }

  // Get user wallet
  const { data: wallet, error: walletErr } = await supabase
    .from('wallets')
    .select('id, balance')
    .eq('user_id', userId)
    .single();

  if (walletErr || !wallet || wallet.balance < plan.price) {
    const err = new Error('Insufficient balance to subscribe to this plan');
    err.statusCode = 402;
    throw err;
  }

  // Check for existing active subscription
  const { data: existingSub } = await supabase
    .from('user_subscriptions')
    .select('id, plan_id')
    .eq('user_id', userId)
    .eq('status', 'active')
    .single();

  if (existingSub && existingSub.plan_id === planId) {
    const err = new Error('You are already subscribed to this plan');
    err.statusCode = 409;
    throw err;
  }

  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + plan.duration_days);

  // Atomic subscribe via RPC
  const { data: result, error: rpcErr } = await supabase.rpc('process_subscription', {
    p_user_id: userId,
    p_wallet_id: wallet.id,
    p_plan_id: planId,
    p_amount: plan.price,
    p_expires_at: expiresAt.toISOString(),
  });

  if (rpcErr) {
    logger.error('Subscription RPC error:', rpcErr);
    throw new Error('Failed to process subscription');
  }

  // Send email (non-blocking)
  const { data: user } = await supabase.from('users').select('email, full_name').eq('id', userId).single();
  if (user) sendSubscriptionEmail(user, plan, expiresAt).catch(() => {});

  return result;
};

const getMySubscription = async (userId) => {
  const { data, error } = await supabase
    .from('user_subscriptions')
    .select('*, subscription_plans(*)')
    .eq('user_id', userId)
    .eq('status', 'active')
    .order('started_at', { ascending: false })
    .limit(1)
    .single();

  if (error) return null; // No active subscription — not an error
  return data;
};

const renewSubscriptions = async () => {
  const now = new Date().toISOString();

  // Find subscriptions expiring in <= 1 day
  const { data: expiringSoon } = await supabase
    .from('user_subscriptions')
    .select('*, subscription_plans(*), users!user_id(id, email), wallets!user_id(id, balance)')
    .eq('status', 'active')
    .lte('expires_at', new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString());

  let renewed = 0;
  let expired = 0;

  for (const sub of expiringSoon || []) {
    const wallet = sub.wallets;
    const plan = sub.subscription_plans;

    if (wallet && wallet.balance >= plan.price) {
      // Auto-renew
      const newExpiry = new Date(sub.expires_at);
      newExpiry.setDate(newExpiry.getDate() + plan.duration_days);

      await supabase.rpc('process_subscription', {
        p_user_id: sub.user_id,
        p_wallet_id: wallet.id,
        p_plan_id: plan.id,
        p_amount: plan.price,
        p_expires_at: newExpiry.toISOString(),
      });

      logger.info(`[SubscriptionJob] Renewed subscription for user ${sub.user_id}`);
      renewed++;
    } else {
      // Expire subscription
      await supabase
        .from('user_subscriptions')
        .update({ status: 'expired' })
        .eq('id', sub.id);

      logger.info(`[SubscriptionJob] Expired subscription for user ${sub.user_id} (insufficient balance)`);
      expired++;
    }
  }

  logger.info(`[SubscriptionJob] Renewed: ${renewed}, Expired: ${expired}`);
  return { renewed, expired };
};

module.exports = { getPlans, subscribe, getMySubscription, renewSubscriptions };
