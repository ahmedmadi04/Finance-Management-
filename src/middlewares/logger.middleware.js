'use strict';

const morgan = require('morgan');
const logger = require('../utils/logger');

// Custom Morgan token: request body (sanitize sensitive fields)
morgan.token('body', (req) => {
  const body = { ...req.body };
  if (body.password) body.password = '***';
  if (body.password_confirm) body.password_confirm = '***';
  if (body.refresh_token) body.refresh_token = '***';
  return JSON.stringify(body);
});

const httpLogger = morgan(
  ':method :url :status :res[content-length] - :response-time ms | body=:body',
  {
    stream: {
      write: (message) => logger.http(message.trim()),
    },
  }
);

module.exports = httpLogger;
