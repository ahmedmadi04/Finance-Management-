'use strict';

const express = require('express');
const router = express.Router();
const controller = require('./services.controller');
const { authenticate, authorize } = require('../../middlewares/auth.middleware');
const { validateBody } = require('../../middlewares/validate.middleware');
const { z } = require('zod');

const serviceBodySchema = z.object({
  title: z.string().min(3).max(200),
  description: z.string().max(2000).optional(),
  price: z.number().positive(),
  category: z.string().max(100).optional(),
});

/**
 * @swagger
 * tags:
 *   name: Services
 *   description: Service catalog management
 */

/**
 * @swagger
 * /services:
 *   get:
 *     summary: List all available services (public)
 *     tags: [Services]
 *     security: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer }
 *       - in: query
 *         name: limit
 *         schema: { type: integer }
 *       - in: query
 *         name: category
 *         schema: { type: string }
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Paginated service list
 */
router.get('/', controller.list);

/**
 * @swagger
 * /services/{id}:
 *   get:
 *     summary: Get service details
 *     tags: [Services]
 *     security: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Service detail
 */
router.get('/:id', controller.getOne);

/**
 * @swagger
 * /services:
 *   post:
 *     summary: Create a new service (Service Providers only)
 *     tags: [Services]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title, price]
 *             properties:
 *               title: { type: string }
 *               description: { type: string }
 *               price: { type: number }
 *               category: { type: string }
 *     responses:
 *       201:
 *         description: Service created
 */
router.post('/', authenticate, authorize('service_provider', 'admin'), validateBody(serviceBodySchema), controller.create);

/**
 * @swagger
 * /services/{id}:
 *   patch:
 *     summary: Update a service (owner or admin)
 *     tags: [Services]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title: { type: string }
 *               description: { type: string }
 *               price: { type: number }
 *               category: { type: string }
 *               is_active: { type: boolean }
 *     responses:
 *       200:
 *         description: Service updated
 */
router.patch('/:id', authenticate, authorize('service_provider', 'admin'), validateBody(serviceBodySchema.partial().extend({ is_active: z.boolean().optional() })), controller.update);

/**
 * @swagger
 * /services/{id}:
 *   delete:
 *     summary: Delete a service (owner or admin)
 *     tags: [Services]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Service deleted
 */
router.delete('/:id', authenticate, authorize('service_provider', 'admin'), controller.remove);

module.exports = router;
