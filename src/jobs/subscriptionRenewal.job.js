'use strict';

const cron = require('node-cron');
const logger = require('../utils/logger');
const subsService = require('../modules/subscriptions/subscriptions.service');

/**
 * Subscription renewal job.
 * Runs daily at 08:00 server time.
 * - Renews subscriptions expiring within 24h if user has sufficient balance.
 * - Marks expired subscriptions as 'expired'.
 */
const subscriptionRenewalJob = cron.schedule(
  '0 8 * * *',
  async () => {
    logger.info('[SubscriptionJob] Starting subscription renewal check...');
    try {
      const result = await subsService.renewSubscriptions();
      logger.info(`[SubscriptionJob] Completed. Renewed: ${result.renewed}, Expired: ${result.expired}`);
    } catch (err) {
      logger.error('[SubscriptionJob] Error during renewal:', err);
    }
  },
  { scheduled: false } // Start manually via start()
);

module.exports = subscriptionRenewalJob;
