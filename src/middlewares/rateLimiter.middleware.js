'use strict';

const rateLimit = require('express-rate-limit');

const createLimiter = (windowMs, max, message) =>
  rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message },
  });

/** General API rate limit: 100 requests per 15 minutes */
const generalLimiter = createLimiter(
  15 * 60 * 1000,
  100,
  'Too many requests, please try again later.'
);

/** Auth endpoints: 10 requests per 15 minutes (brute-force protection) */
const authLimiter = createLimiter(
  15 * 60 * 1000,
  10,
  'Too many authentication attempts, please try again in 15 minutes.'
);

/** Financial operations: 30 requests per minute */
const financialLimiter = createLimiter(
  60 * 1000,
  30,
  'Too many financial requests, please slow down.'
);

module.exports = { generalLimiter, authLimiter, financialLimiter };
