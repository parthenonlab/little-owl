import { CONFIG, EMOTES } from '@/constants';
import { TwitchReminder } from '@/interfaces/twitch';

import {
  getChatCount,
  getReminderIndex,
  getTwitchIds,
  resetChatCount,
  setReminderIndex,
} from '@/state/twitch';

import { getLiveGameId } from './getLiveGameId';
import { isSharedChatActive } from './isSharedChatActive';
import { say } from './say';

/** Sent in rotation; exported for tests. */
export const TWITCH_REMINDERS: TwitchReminder[] = [
  { message: `Reminder: You're awesome! ${EMOTES.REMINDER.POSITIVITY}` },
  {
    message:
      'Check out our community website: https://parthenon.app. Link with your Discord account to play and earn points!',
  },
  {
    message:
      'Enjoying the stream? Drop a follow to get notified next time Athena goes live!',
  },
  {
    message:
      'Earn points by chatting! Type !gamble to try your luck, or !give to share with friends.',
  },
  {
    message: `Want to play Overwatch with Athena? Redeem "Join QP Only" in the channel points to hop in! ${EMOTES.REDEEM.QUICKPLAY}`,
    game: CONFIG.TWITCH.GAMES.OVERWATCH,
  },
  {
    message:
      'Athena streams are rage-free and lurker-friendly! Thank you for your support.',
  },
  {
    message: `Subscribers can redeem "Join QP + Ranked" to queue with Athena in Overwatch competitive! (Rules apply) ${EMOTES.REDEEM.COMPETITIVE}`,
    game: CONFIG.TWITCH.GAMES.OVERWATCH,
  },
];

/**
 * Send a rotating reminder message to the Twitch channel if enough chat activity has occurred.
 * Only sends when the chat count reaches 11 messages, then resets the counter.
 * Skipped entirely during a shared chat session, keeping the chat count for the next run.
 * Reminders tied to a game are skipped unless the stream is live in that category.
 */
export const chatReminder = async () => {
  if (getChatCount() < 11) return;

  const { broadcasterId } = getTwitchIds();

  if (await isSharedChatActive(broadcasterId)) return;

  const liveGameId = await getLiveGameId(broadcasterId);
  const reminders = TWITCH_REMINDERS;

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
