'use strict';

const supabase = require('../../config/db');
const { chargePayment } = require('../../utils/mockPayment');
const logger = require('../../utils/logger');

const getWallet = async (userId) => {
  const { data, error } = await supabase
    .from('wallets')
    .select('id, balance, currency, locked_balance, updated_at')
    .eq('user_id', userId)
    .single();

  if (error || !data) {
    const err = new Error('Wallet not found');
    err.statusCode = 404;
    throw err;
  }
  return data;
};

const deposit = async (userId, { amount, currency = 'USD', idempotency_key, payment_method }) => {
  // Check idempotency: prevent duplicate deposits
  const { data: existing } = await supabase
    .from('transactions')
    .select('id, status, amount')
    .eq('idempotency_key', idempotency_key)
    .single();

  if (existing) {
    logger.warn(`Duplicate deposit attempt: idempotency_key=${idempotency_key}`);
    return existing; // Return original transaction
  }

  // Get user wallet
  const wallet = await getWallet(userId);

  // Call mock payment gateway
  const paymentResult = await chargePayment({ amount, currency, idempotencyKey: idempotency_key, paymentMethod: payment_method });

  if (!paymentResult.success) {
    // Log failed transaction
    await supabase.from('transactions').insert({
      to_wallet_id: wallet.id,
      amount,
      type: 'deposit',
      status: 'failed',
      idempotency_key,
      metadata: { reason: paymentResult.message, gateway_ref: null },
    });

    const err = new Error(paymentResult.message || 'Payment failed');
    err.statusCode = 402;
    throw err;
  }

  // Use Supabase RPC for atomic balance update + transaction creation
  const { data: txn, error: rpcError } = await supabase.rpc('process_deposit', {
    p_wallet_id: wallet.id,
    p_amount: amount,
    p_idempotency_key: idempotency_key,
    p_gateway_ref: paymentResult.transactionRef,
  });

  if (rpcError) {
    logger.error('Deposit RPC error:', rpcError);
    throw new Error('Failed to process deposit');
  }

  return txn;
};

const getTransactionHistory = async (userId, { page = 1, limit = 20, type, status }) => {
  const wallet = await getWallet(userId);

  let query = supabase
    .from('transactions')
    .select('*', { count: 'exact' })
    .or(`from_wallet_id.eq.${wallet.id},to_wallet_id.eq.${wallet.id}`);

  if (type) query = query.eq('type', type);
  if (status) query = query.eq('status', status);

  const from = (page - 1) * limit;
  query = query.range(from, from + limit - 1).order('created_at', { ascending: false });

  const { data, count, error } = await query;
  if (error) throw error;
  return { data, count };
};

module.exports = { getWallet, deposit, getTransactionHistory };
