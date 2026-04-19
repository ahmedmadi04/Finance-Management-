'use strict';

const express = require('express');
const router = express.Router();
const controller = require('./wallets.controller');
const { authenticate } = require('../../middlewares/auth.middleware');
const { validateBody, validateQuery } = require('../../middlewares/validate.middleware');
const { financialLimiter } = require('../../middlewares/rateLimiter.middleware');
const { z } = require('zod');

/**
 * @swagger
 * tags:
 *   name: Wallets
 *   description: Wallet balance and deposits
 */

/**
 * @swagger
 * /wallets/me:
 *   get:
 *     summary: Get current user's wallet
 *     tags: [Wallets]
 *     responses:
 *       200:
 *         description: Wallet information
 */
router.get('/me', authenticate, controller.getMyWallet);

/**
 * @swagger
 * /wallets/deposit:
 *   post:
 *     summary: Deposit funds into wallet via mock payment gateway
 *     tags: [Wallets]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [amount, idempotency_key]
 *             properties:
 *               amount: { type: number, minimum: 1 }
 *               currency: { type: string, default: USD }
 *               idempotency_key: { type: string }
 *               payment_method:
 *                 type: object
 *                 properties:
 *                   type: { type: string, enum: [card, bank_transfer] }
 *                   last4: { type: string }
 *     responses:
 *       200:
 *         description: Deposit processed
 *       402:
 *         description: Payment failed
 */
router.post(
  '/deposit',
  authenticate,
  financialLimiter,
  validateBody(
    z.object({
      amount: z.number().positive().min(1),
      currency: z.string().default('USD'),
      idempotency_key: z.string().uuid('Idempotency key must be a UUID'),
      payment_method: z
        .object({ type: z.enum(['card', 'bank_transfer']), last4: z.string().optional() })
        .optional(),
    })
  ),
  controller.deposit
);

/**
 * @swagger
 * /wallets/transactions:
 *   get:
 *     summary: Get paginated transaction history for current wallet
 *     tags: [Wallets]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer }
 *       - in: query
 *         name: limit
 *         schema: { type: integer }
 *       - in: query
 *         name: type
 *         schema: { type: string, enum: [deposit, transfer, payment, commission] }
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [pending, completed, failed, refunded] }
 *     responses:
 *       200:
 *         description: Transaction list
 */
router.get(
  '/transactions',
  authenticate,
  validateQuery(
    z.object({
      page: z.string().optional(),
      limit: z.string().optional(),
      type: z.enum(['deposit', 'transfer', 'payment', 'commission']).optional(),
      status: z.enum(['pending', 'completed', 'failed', 'refunded']).optional(),
    })
  ),
  controller.getTransactions
);

module.exports = router;
