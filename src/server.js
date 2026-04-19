'use strict';

const app = require('./app');
const logger = require('./utils/logger');
const env = require('./config/env');

// Background jobs
const subscriptionRenewalJob = require('./jobs/subscriptionRenewal.job');
const walletCleanupJob = require('./jobs/walletCleanup.job');

const PORT = parseInt(env.PORT, 10);

const server = app.listen(PORT, () => {
  logger.info(`🚀  FinPlatform API running on http://localhost:${PORT}`);
  logger.info(`📚  Swagger docs at http://localhost:${PORT}/api/docs`);
  logger.info(`🌍  Environment: ${env.NODE_ENV}`);

  // Start cron jobs
  subscriptionRenewalJob.start();
  walletCleanupJob.start();
  logger.info('⏰  Background jobs started (subscription renewal, wallet cleanup)');
});

// ─── Graceful Shutdown ────────────────────────────────────────────────────────
const shutdown = (signal) => {
  logger.info(`${signal} received. Shutting down gracefully...`);
  subscriptionRenewalJob.stop();
  walletCleanupJob.stop();
  server.close(() => {
    logger.info('HTTP server closed.');
    process.exit(0);
  });

  // Force close after 10s
  setTimeout(() => {
    logger.error('Forced shutdown after timeout');
    process.exit(1);
  }, 10_000);
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

// Unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

module.exports = server;
