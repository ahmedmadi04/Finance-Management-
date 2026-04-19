'use strict';

const supabase = require('../../config/db');
const { calculate: calcCommission } = require('../../utils/commission');
const env = require('../../config/env');
const logger = require('../../utils/logger');
const notificationsService = require('../notifications/notifications.service');

// ─── Transfer ─────────────────────────────────────────────────────────────────

/**
 * Transfer money from authenticated user to another user by email or wallet ID.
 * Uses atomic Supabase RPC to ensure consistency.
 */
const transfer = async (senderId, { recipient_email, recipient_wallet_id, amount, note }) => {
  // Resolve recipient wallet
  let targetWalletId = recipient_wallet_id;

  if (recipient_email && !targetWalletId) {
    const { data: recipientUser, error: userErr } = await supabase
      .from('users')
      .select('id')
      .eq('email', recipient_email)
      .single();

    if (userErr || !recipientUser) {
      const err = new Error('Recipient user not found');
      err.statusCode = 404;
      throw err;
    }

    const { data: recipientWallet, error: walletErr } = await supabase
      .from('wallets')
      .select('id')
      .eq('user_id', recipientUser.id)
      .single();

    if (walletErr || !recipientWallet) {
      const err = new Error('Recipient wallet not found');
      err.statusCode = 404;
      throw err;
    }

    targetWalletId = recipientWallet.id;
  }

  // Get sender wallet
  const { data: senderWallet, error: swError } = await supabase
    .from('wallets')
    .select('id, balance')
    .eq('user_id', senderId)
    .single();

  if (swError || !senderWallet) {
    const err = new Error('Sender wallet not found');
    err.statusCode = 404;
    throw err;
  }

  if (senderWallet.id === targetWalletId) {
    const err = new Error('Cannot transfer to your own wallet');
    err.statusCode = 400;
    throw err;
  }

  const { commission, netAmount } = calcCommission(amount);

  if (senderWallet.balance < amount) {
    // Log failed attempt
    await supabase.from('transactions').insert({
      from_wallet_id: senderWallet.id,
      to_wallet_id: targetWalletId,
      amount,
      commission,
      net_amount: netAmount,
      type: 'transfer',
      status: 'failed',
      metadata: { reason: 'Insufficient balance', note },
    });

    const err = new Error('Insufficient balance');
    err.statusCode = 402;
    throw err;
  }

  // Atomic transfer via Supabase RPC
  const { data: txn, error: rpcErr } = await supabase.rpc('process_transfer', {
    p_from_wallet_id: senderWallet.id,
    p_to_wallet_id: targetWalletId,
    p_treasury_wallet_id: env.PLATFORM_TREASURY_WALLET_ID,
    p_amount: amount,
    p_commission: commission,
    p_net_amount: netAmount,
    p_note: note || null,
  });

  if (rpcErr) {
    logger.error('Transfer RPC error:', rpcErr);
    throw new Error('Transfer failed. Please try again.');
  }

  // Notify both parties
  notificationsService
    .create(senderId, 'transaction', 'Transfer Sent', `You sent $${amount} (fee: $${commission}). Net received by recipient: $${netAmount}.`)
    .catch(() => {});

  return txn;
};

// ─── Pay for Service ──────────────────────────────────────────────────────────

/**
 * Pay for a service. Creates an order and a payment transaction atomically.
 */
const payForService = async (userId, serviceId, note) => {
  // Get service details
  const { data: service, error: svcErr } = await supabase
    .from('services')
    .select('id, title, price, provider_id, is_active')
    .eq('id', serviceId)
    .single();

  if (svcErr || !service) {
    const err = new Error('Service not found');
    err.statusCode = 404;
    throw err;
  }

  if (!service.is_active) {
    const err = new Error('Service is not available');
    err.statusCode = 400;
    throw err;
  }

  // Get buyer wallet
  const { data: buyerWallet } = await supabase
    .from('wallets')
    .select('id, balance')
    .eq('user_id', userId)
    .single();

  if (!buyerWallet || buyerWallet.balance < service.price) {
    const err = new Error('Insufficient balance to pay for this service');
    err.statusCode = 402;
    throw err;
  }

  // Get provider wallet
  const { data: providerWallet } = await supabase
    .from('wallets')
    .select('id')
    .eq('user_id', service.provider_id)
    .single();

  if (!providerWallet) {
    const err = new Error('Service provider wallet not found');
    err.statusCode = 500;
    throw err;
  }

  const { commission, netAmount } = calcCommission(service.price);

  // Atomic pay via RPC
  const { data: result, error: rpcErr } = await supabase.rpc('process_payment', {
    p_buyer_wallet_id: buyerWallet.id,
    p_provider_wallet_id: providerWallet.id,
    p_treasury_wallet_id: env.PLATFORM_TREASURY_WALLET_ID,
    p_service_id: serviceId,
    p_buyer_user_id: userId,
    p_amount: service.price,
    p_commission: commission,
    p_net_amount: netAmount,
    p_note: note || null,
  });

  if (rpcErr) {
    logger.error('Payment RPC error:', rpcErr);
    throw new Error('Payment failed. Please try again.');
  }

  // Notifications
  notificationsService
    .create(userId, 'transaction', 'Payment Successful', `You paid $${service.price} for "${service.title}".`)
    .catch(() => {});
  notificationsService
    .create(service.provider_id, 'transaction', 'New Order Received', `You received a payment of $${netAmount} for "${service.title}".`)
    .catch(() => {});

  return result;
};

// ─── Get Transaction ──────────────────────────────────────────────────────────

const getOne = async (userId, txnId) => {
  const { data, error } = await supabase
    .from('transactions')
    .select('*, from_wallet:from_wallet_id(user_id), to_wallet:to_wallet_id(user_id)')
    .eq('id', txnId)
    .single();

  if (error || !data) {
    const err = new Error('Transaction not found');
    err.statusCode = 404;
    throw err;
  }

  // Security: user must be party to the transaction OR admin
  const { data: wallet } = await supabase
    .from('wallets')
    .select('id')
    .eq('user_id', userId)
    .single();

  const isOwner = wallet && (data.from_wallet_id === wallet.id || data.to_wallet_id === wallet.id);
  if (!isOwner) {
    const err = new Error('Forbidden');
    err.statusCode = 403;
    throw err;
  }

  return data;
};

module.exports = { transfer, payForService, getOne };
