'use strict';

const env = require('../config/env');

const COMMISSION_RATE = parseFloat(env.COMMISSION_RATE);

/**
 * Calculate commission and net amount for a transaction.
 * @param {number} amount - Gross transaction amount
 * @returns {{ commission: number, netAmount: number, grossAmount: number }}
 */
const calculate = (amount) => {
  if (typeof amount !== 'number' || amount <= 0) {
    throw new Error('Amount must be a positive number');
  }
  const commission = parseFloat((amount * COMMISSION_RATE).toFixed(2));
  const netAmount = parseFloat((amount - commission).toFixed(2));
  return { commission, netAmount, grossAmount: amount };
};

/**
 * Get current commission rate (for display purposes).
 */
const getRate = () => COMMISSION_RATE;

module.exports = { calculate, getRate };
