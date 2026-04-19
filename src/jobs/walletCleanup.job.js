'use strict';

const cron = require('node-cron');
const supabase = require('../config/db');
const logger = require('../utils/logger');

/**
 * Wallet cleanup job.
 * Runs on the 1st of every month at midnight.
 * Releases locked_balance that has been stuck > 7 days (stale locks).
 */
const walletCleanupJob = cron.schedule(
  '0 0 1 * *',
  async () => {
    logger.info('[WalletCleanup] Starting stale lock cleanup...');
    try {
      // Find wallets with locked_balance > 0 and no pending transaction in last 7 days
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

      const { data: staleLocks, error } = await supabase
        .from('wallets')
        .select('id, locked_balance')
        .gt('locked_balance', 0)
        .lt('updated_at', sevenDaysAgo);

      if (error) throw error;

      let released = 0;
      for (const wallet of staleLocks || []) {
        await supabase
          .from('wallets')
          .update({ locked_balance: 0 })
          .eq('id', wallet.id);
        released++;
        logger.info(`[WalletCleanup] Released lock on wallet ${wallet.id} ($${wallet.locked_balance})`);
      }

      logger.info(`[WalletCleanup] Released ${released} stale locks.`);
    } catch (err) {
      logger.error('[WalletCleanup] Error:', err);
    }
  },
  { scheduled: false }
);

module.exports = walletCleanupJob;
