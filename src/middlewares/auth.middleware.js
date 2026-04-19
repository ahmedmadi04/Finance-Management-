'use strict';

const passport = require('passport');
const { unauthorized, forbidden } = require('../utils/response');

/**
 * Attach the authenticated user to req.user.
 * Returns 401 if token is missing or invalid.
 */
const authenticate = (req, res, next) => {
  passport.authenticate('jwt', { session: false }, (err, user) => {
    if (err) return next(err);
    if (!user) return unauthorized(res, 'Access token is invalid or expired');
    req.user = user;
    next();
  })(req, res, next);
};

/**
 * Authorize by role(s). Must be used after `authenticate`.
 * @param {...string} roles - Allowed roles (e.g. 'admin', 'user', 'service_provider')
 */
const authorize = (...roles) =>
  (req, res, next) => {
    if (!req.user) return unauthorized(res);
    if (!roles.includes(req.user.role)) {
      return forbidden(res, 'You do not have permission to perform this action');
    }
    next();
  };

module.exports = { authenticate, authorize };
