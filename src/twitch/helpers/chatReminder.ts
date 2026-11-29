import { COPY } from '@/constants';

import {
  getChatCount,
  getReminderIndex,
  getTwitchIds,
  resetChatCount,
  setReminderIndex,
} from '@/state/twitch';

import { getLiveGameId } from './getLiveGameId';
import { say } from './say';

/**
 * Send a rotating reminder message to the Twitch channel if enough chat activity has occurred.
 * Only sends when the chat count reaches 11 messages, then resets the counter.
 * Reminders tied to a game are skipped unless the stream is live in that category.
 */
export const chatReminder = async () => {
  if (getChatCount() < 11) return;

  const liveGameId = await getLiveGameId(getTwitchIds().broadcasterId);
  const reminders = COPY.TWITCH_REMINDERS;

  for (let offset = 0; offset < reminders.length; offset++) {
    const index = (getReminderIndex() + offset) % reminders.length;
    const reminder = reminders[index];

    if (reminder.game && reminder.game !== liveGameId) continue;

    await say(reminder.message);
    resetChatCount();
    setReminderIndex((index + 1) % reminders.length);
    return;
  }
};
