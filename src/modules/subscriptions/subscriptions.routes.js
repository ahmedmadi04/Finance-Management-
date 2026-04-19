'use strict';

const express = require('express');
const router = express.Router();
const controller = require('./subscriptions.controller');
const { authenticate } = require('../../middlewares/auth.middleware');
const { validateBody } = require('../../middlewares/validate.middleware');
const { z } = require('zod');

/**
 * @swagger
 * tags:
 *   name: Subscriptions
 *   description: Subscription plans and management
 */

/**
 * @swagger
 * /subscriptions/plans:
 *   get:
 *     summary: List all subscription plans (public, cached)
 *     tags: [Subscriptions]
 *     security: []
 *     responses:
 *       200:
 *         description: List of plans
 */
router.get('/plans', controller.getPlans);

/**
 * @swagger
 * /subscriptions/me:
 *   get:
 *     summary: Get my active subscription
 *     tags: [Subscriptions]
 *     responses:
 *       200:
 *         description: Active subscription or null
 */
router.get('/me', authenticate, controller.getMySubscription);

/**
 * @swagger
 * /subscriptions/subscribe:
 *   post:
 *     summary: Subscribe to a plan (deducts from wallet)
 *     tags: [Subscriptions]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [plan_id]
 *             properties:
 *               plan_id: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Subscription activated
 *       402:
 *         description: Insufficient balance
 *       409:
 *         description: Already subscribed to this plan
 */
router.post(
  '/subscribe',
  authenticate,
  validateBody(z.object({ plan_id: z.string().uuid() })),
  controller.subscribe
);

module.exports = router;
