import cron from 'node-cron';

import {
  restockShopDaily,
  restockShopWeekly,
  sendServerGreeting,
  updateBotActivity,
} from '@/discord/helpers';

import { logger, withErrorLogging } from '@/lib/logger';
import { addTask } from '@/state/tasks';
import { chatReminder } from '@/twitch/helpers';

const safe = (task: string, fn: () => Promise<void>) =>
  withErrorLogging('Scheduled task failed', { task }, fn);

/** Schedule every recurring cron task and track it so it can be stopped on shutdown. */
export const scheduleTasks = () => {
  // Update bot activity and send Twitch chat reminder every HH:00 and HH:30
  addTask(
    cron.schedule(
      '0,30 * * * *',
      safe('activityAndReminder', async () => {
        updateBotActivity();
        await chatReminder();
      }),
    ),
  );

  // Send a daily Discord message every 7:00 AM
  addTask(
    cron.schedule(
      '0 7 * * *',
      safe('serverGreeting', () => sendServerGreeting()),
    ),
  );

  // Restock pokeballs, greatballs, and ultraballs every day at midnight
  addTask(
    cron.schedule(
      '0 0 * * *',
      safe('restockDaily', () => restockShopDaily()),
    ),
  );

  // Restock masterballs every Sunday at noon
  addTask(
    cron.schedule(
      '0 12 * * 0',
      safe('restockWeekly', () => restockShopWeekly()),
    ),
  );

  logger.info('Scheduled tasks added');
};
