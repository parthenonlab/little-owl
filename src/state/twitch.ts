import { TwitchIds } from '@/interfaces/bot';

const EMPTY_IDS: TwitchIds = { botId: '', broadcasterId: '' };

let ids: TwitchIds = { ...EMPTY_IDS };
let chatCount = 0;
let reminderIndex = 0;

/**
 * Return the bot's and broadcaster's Twitch user IDs.
 *
 * @returns The IDs set by `initTwitchAuth()`, or empty strings before then.
 */
export const getTwitchIds = (): Readonly<TwitchIds> => ids;

/**
 * Store the bot's and broadcaster's Twitch user IDs.
 *
 * @param next - The IDs to store.
 */
export const setTwitchIds = (next: TwitchIds) => {
  ids = { ...next };
};

/**
 * Return how many non-command chat messages were sent since the last reminder.
 *
 * @returns The chat message count.
 */
export const getChatCount = () => chatCount;

/** Count one non-command chat message. */
export const incChatCount = () => {
  chatCount += 1;
};

/** Reset the chat message count after a reminder is sent. */
export const resetChatCount = () => {
  chatCount = 0;
};

/**
 * Return the position of the next chat reminder in the rotation.
 *
 * @returns The index into `COPY.TWITCH_REMINDERS`.
 */
export const getReminderIndex = () => reminderIndex;

/**
 * Set the position of the next chat reminder in the rotation.
 *
 * @param index - The index into `COPY.TWITCH_REMINDERS`.
 */
export const setReminderIndex = (index: number) => {
  reminderIndex = index;
};

/** Reset the IDs, chat count, and reminder rotation. For tests. */
export const resetTwitchState = () => {
  ids = { ...EMPTY_IDS };
  chatCount = 0;
  reminderIndex = 0;
};
