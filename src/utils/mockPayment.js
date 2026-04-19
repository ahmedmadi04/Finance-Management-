'use strict';

const { v4: uuidv4 } = require('uuid');
const logger = require('./logger');

/**
 * Simulates a payment gateway (Stripe-like mock).
 * In production, replace this with real Stripe/PayPal SDK calls.
 *
 * @param {Object} opts
 * @param {number} opts.amount - Amount to charge
 * @param {string} opts.currency - e.g., 'USD'
 * @param {string} opts.idempotencyKey - Prevents duplicate charges
 * @param {Object} opts.paymentMethod - { type: 'card', last4: '4242' }
 * @returns {Promise<{ success: boolean, transactionRef: string, message: string }>}
 */
const chargePayment = async ({ amount, currency = 'USD', idempotencyKey, paymentMethod }) => {
  // Simulate network delay
  await new Promise((r) => setTimeout(r, Math.random() * 300 + 100));

  // Simulate failure for test amounts (amount === 0.01 triggers failure)
  if (amount === 0.01) {
    logger.warn(`[MockPayment] Simulated failure for amount ${amount}`);
    return { success: false, transactionRef: null, message: 'Card declined (simulated)' };
  }

  const transactionRef = `mock_${uuidv4()}`;
  logger.info(`[MockPayment] Charged ${amount} ${currency} | ref=${transactionRef} | key=${idempotencyKey}`);

  return {
    success: true,
    transactionRef,
    message: 'Payment processed successfully',
    amount,
    currency,
    paymentMethod: paymentMethod?.type || 'card',
  };
};

/**
 * Simulate a refund.
 * @param {string} originalRef - Original payment reference
 * @param {number} amount
 */
const refundPayment = async (originalRef, amount) => {
  await new Promise((r) => setTimeout(r, 150));
  const refundRef = `refund_${uuidv4()}`;
  logger.info(`[MockPayment] Refunded ${amount} for ref=${originalRef} | refundRef=${refundRef}`);
  return { success: true, refundRef, message: 'Refund processed' };
};

module.exports = { chargePayment, refundPayment };
