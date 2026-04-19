'use strict';

const express = require('express');
const router = express.Router();
const controller = require('./orders.controller');
const { authenticate, authorize } = require('../../middlewares/auth.middleware');
const { validateBody } = require('../../middlewares/validate.middleware');
const { z } = require('zod');

/**
 * @swagger
 * tags:
 *   name: Orders
 *   description: Order management
 */

/**
 * @swagger
 * /orders:
 *   get:
 *     summary: List orders (own orders for users, all for admin)
 *     tags: [Orders]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer }
 *       - in: query
 *         name: limit
 *         schema: { type: integer }
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [pending, in_progress, completed, cancelled, refunded] }
 *     responses:
 *       200:
 *         description: Paginated orders
 */
router.get('/', authenticate, controller.list);

/**
 * @swagger
 * /orders/{id}:
 *   get:
 *     summary: Get order detail
 *     tags: [Orders]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Order detail
 */
router.get('/:id', authenticate, controller.getOne);

/**
 * @swagger
 * /orders/{id}/status:
 *   patch:
 *     summary: Update order status (provider or admin)
 *     tags: [Orders]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [status]
 *             properties:
 *               status: { type: string, enum: [pending, in_progress, completed, cancelled, refunded] }
 *     responses:
 *       200:
 *         description: Status updated
 */
router.patch(
  '/:id/status',
  authenticate,
  authorize('service_provider', 'admin'),
  validateBody(
    z.object({
      status: z.enum(['pending', 'in_progress', 'completed', 'cancelled', 'refunded']),
    })
  ),
  controller.updateStatus
);

module.exports = router;
