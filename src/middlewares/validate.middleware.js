'use strict';

const { badRequest } = require('../utils/response');

/**
 * Factory: returns a middleware that validates req.body against a Zod schema.
 * @param {import('zod').ZodSchema} schema
 */
const validateBody = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    const errors = result.error.errors.map((e) => ({
      field: e.path.join('.'),
      message: e.message,
    }));
    return badRequest(res, 'Validation failed', errors);
  }
  req.body = result.data; // replace with parsed/coerced data
  next();
};

/**
 * Factory: validates req.query against a Zod schema.
 */
const validateQuery = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.query);
  if (!result.success) {
    const errors = result.error.errors.map((e) => ({
      field: e.path.join('.'),
      message: e.message,
    }));
    return badRequest(res, 'Invalid query parameters', errors);
  }
  req.query = result.data;
  next();
};

/**
 * Factory: validates req.params against a Zod schema.
 */
const validateParams = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.params);
  if (!result.success) {
    const errors = result.error.errors.map((e) => ({
      field: e.path.join('.'),
      message: e.message,
    }));
    return badRequest(res, 'Invalid URL parameters', errors);
  }
  req.params = result.data;
  next();
};

module.exports = { validateBody, validateQuery, validateParams };
