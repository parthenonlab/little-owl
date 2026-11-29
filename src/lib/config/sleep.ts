import mongoose from 'mongoose';

import { closeBrowser } from '@/discord/helpers/getBrowser';
import { logger } from '@/lib/logger';
import { stopTasks } from '@/state/tasks';

import { discord, eventsub } from '../clients';

/**
 * Gracefully shut down the bot by stopping all scheduled tasks and disconnecting all clients.
 * Stops cron jobs, disconnects Discord.js, EventSub, and MongoDB, then exits the process.
 */
export const sleepTime = async () => {
  logger.info('Preparing for sleep..');

  stopTasks();
  logger.info('Scheduled tasks stopped');

  // close Puppeteer browser
  await closeBrowser();
  logger.info('Puppeteer browser closed');

  // disconnect Discord.js client
  discord.destroy();
  logger.info('Discord.js disconnected');

  // stop EventSub listener (closes its WebSockets)
  eventsub.stop();
  logger.info('EventSub stopped');

  // disconnect MongoDB client
  if (mongoose.connection.readyState === 1) {
    // intentional, so don't report it as a lost connection
    mongoose.connection.removeAllListeners('disconnected');
    await mongoose.disconnect();
    logger.info('Database disconnected');
  }

  logger.info('Good night!');
  process.exit(0);
};
