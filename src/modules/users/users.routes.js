'use strict';

const express = require('express');
const router = express.Router();
const controller = require('./users.controller');
const { authenticate, authorize } = require('../../middlewares/auth.middleware');
const { z } = require('zod');
const { validateBody, validateQuery } = require('../../middlewares/validate.middleware');

/**
 * @swagger
 * tags:
 *   name: Users
 *   description: User profile and admin management
 */

/**
 * @swagger
 * /users/me:
 *   get:
 *     summary: Get current user profile
 *     tags: [Users]
 *     responses:
 *       200:
 *         description: User profile
 */
router.get('/me', authenticate, controller.getMe);

/**
 * @swagger
 * /users/me:
 *   patch:
 *     summary: Update current user profile
 *     tags: [Users]
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               full_name: { type: string }
 *               avatar_url: { type: string }
 *     responses:
 *       200:
 *         description: Profile updated
 */
router.patch(
  '/me',
  authenticate,
  validateBody(z.object({ full_name: z.string().optional(), avatar_url: z.string().url().optional() })),
  controller.updateMe
);

/**
 * @swagger
 * /users:
 *   get:
 *     summary: List all users (Admin only)
 *     tags: [Users]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer }
 *       - in: query
 *         name: limit
 *         schema: { type: integer }
 *       - in: query
 *         name: role
 *         schema: { type: string, enum: [user, service_provider, admin] }
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Paginated user list
 */
router.get('/', authenticate, authorize('admin'), controller.listUsers);

/**
 * @swagger
 * /users/{id}/role:
 *   patch:
 *     summary: Assign role to user (Admin only)
 *     tags: [Users]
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
 *             required: [role]
 *             properties:
 *               role: { type: string, enum: [user, service_provider, admin] }
 *     responses:
 *       200:
 *         description: Role assigned
 */
router.patch(
  '/:id/role',
  authenticate,
  authorize('admin'),
  validateBody(z.object({ role: z.enum(['user', 'service_provider', 'admin']) })),
  controller.assignRole
);

/**
 * @swagger
 * /users/{id}/toggle:
 *   patch:
 *     summary: Activate or deactivate a user (Admin only)
 *     tags: [Users]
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
 *             required: [is_active]
 *             properties:
 *               is_active: { type: boolean }
 *     responses:
 *       200:
 *         description: User status changed
 */
router.patch(
  '/:id/toggle',
  authenticate,
  authorize('admin'),
  validateBody(z.object({ is_active: z.boolean() })),
  controller.toggleUser
);

module.exports = router;
