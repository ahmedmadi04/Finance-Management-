'use strict';

const express = require('express');
const router = express.Router();
const controller = require('./transactions.controller');
const { authenticate } = require('../../middlewares/auth.middleware');
const { validateBody } = require('../../middlewares/validate.middleware');
const { financialLimiter } = require('../../middlewares/rateLimiter.middleware');
const { z } = require('zod');

/**
 * @swagger
 * tags:
 *   name: Transactions
 *   description: Financial transactions — transfers and service payments
 */

/**
 * @swagger
 * /transactions/transfer:
 *   post:
 *     summary: Transfer money to another user
 *     tags: [Transactions]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [amount]
 *             properties:
 *               recipient_email: { type: string, format: email }
 *               recipient_wallet_id: { type: string, format: uuid }
 *               amount: { type: number, minimum: 0.01 }
 *               note: { type: string }
 *     responses:
 *       200:
 *         description: Transfer successful
 *       402:
 *         description: Insufficient balance
 *       404:
 *         description: Recipient not found
 */
router.post(
  '/transfer',
  authenticate,
  financialLimiter,
  validateBody(
    z
      .object({
        recipient_email: z.string().email().optional(),
        recipient_wallet_id: z.string().uuid().optional(),
        amount: z.number().positive().min(0.01),
        note: z.string().max(255).optional(),
      })
      .refine((d) => d.recipient_email || d.recipient_wallet_id, {
        message: 'Provide either recipient_email or recipient_wallet_id',
      })
  ),
  controller.transfer
);

/**
 * @swagger
 * /transactions/pay:
 *   post:
 *     summary: Pay for a service
 *     tags: [Transactions]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [service_id]
 *             properties:
 *               service_id: { type: string, format: uuid }
 *               note: { type: string }
 *     responses:
 *       200:
 *         description: Payment and order created
 *       402:
 *         description: Insufficient balance
 */
router.post(
  '/pay',
  authenticate,
  financialLimiter,
  validateBody(
    z.object({
      service_id: z.string().uuid(),
      note: z.string().max(255).optional(),
    })
  ),
  controller.payForService
);

/**
 * @swagger
 * /transactions/{id}:
 *   get:
 *     summary: Get transaction details (audit trail)
 *     tags: [Transactions]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Transaction detail
 *       403:
 *         description: Not authorized to view this transaction
 */
router.get('/:id', authenticate, controller.getOne);

module.exports = router;
