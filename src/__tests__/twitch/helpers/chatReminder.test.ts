jest.mock('@/lib/logger', () => ({ logger: { error: jest.fn() } }));
jest.mock('@/lib/clients', () => ({
  helix: {
    chat: { getSharedChatSession: jest.fn() },
    streams: { getStreamByUserId: jest.fn() },
  },
}));
jest.mock('@/twitch/helpers/say', () => ({ say: jest.fn() }));

import { CONFIG } from '@/constants';
import { helix } from '@/lib/clients';
import { logger } from '@/lib/logger';

import {
  getChatCount,
  getReminderIndex,
  incChatCount,
  resetTwitchState,
  setReminderIndex,
  setTwitchIds,
} from '@/state/twitch';

import { TWITCH_REMINDERS, chatReminder } from '@/twitch/helpers/chatReminder';
import { say } from '@/twitch/helpers/say';

const getSharedChat = helix.chat.getSharedChatSession as jest.Mock;
const getStream = helix.streams.getStreamByUserId as jest.Mock;
const REMINDERS = TWITCH_REMINDERS;
const OVERWATCH = CONFIG.TWITCH.GAMES.OVERWATCH;

const firstIndex = (predicate: (game?: string) => boolean) =>
  REMINDERS.findIndex(r => predicate(r.game));

/** Seed the Twitch store with a reminder position and chat count. */
const seed = (reminderIndex: number, chatCount = 11) => {
  setReminderIndex(reminderIndex);
  for (let i = 0; i < chatCount; i++) incChatCount();
};

describe('chatReminder', () => {
  const owIndex = firstIndex(game => game === OVERWATCH);
  const lastOwIndex = REMINDERS.map(r => r.game).lastIndexOf(OVERWATCH);

  beforeEach(() => {
    jest.clearAllMocks();
    resetTwitchState();
    setTwitchIds({ botId: '143', broadcasterId: '999' });
    getSharedChat.mockResolvedValue(null);
    getStream.mockResolvedValue(null);
  });

  it('does nothing during a shared chat session and keeps the chat count', async () => {
    getSharedChat.mockResolvedValue({ sessionId: 'abc' });
    seed(0);

    await chatReminder();

    expect(getSharedChat).toHaveBeenCalledWith('999');
    expect(getStream).not.toHaveBeenCalled();
    expect(say).not.toHaveBeenCalled();
    expect(getChatCount()).toBe(11);
    expect(getReminderIndex()).toBe(0);
  });

  it('sends a reminder when the shared chat check fails', async () => {
    getSharedChat.mockRejectedValue(new Error('boom'));
    seed(0);

    await chatReminder();

    expect(logger.error).toHaveBeenCalled();
    expect(say).toHaveBeenCalledWith(REMINDERS[0].message);
  });

  it('does nothing when the chat count is below 11', async () => {
    seed(0, 10);

    await chatReminder();

    expect(getStream).not.toHaveBeenCalled();
    expect(say).not.toHaveBeenCalled();
    expect(getChatCount()).toBe(10);
    expect(getReminderIndex()).toBe(0);
  });

  it('sends the current reminder and advances the rotation', async () => {
    seed(0);

    await chatReminder();

    expect(getStream).toHaveBeenCalledWith('999');
    expect(say).toHaveBeenCalledWith(REMINDERS[0].message);
    expect(getChatCount()).toBe(0);
    expect(getReminderIndex()).toBe(1);
  });

  it('skips an Overwatch reminder when the stream is offline', async () => {
    seed(owIndex);

    await chatReminder();

    const next = owIndex + 1;
    expect(say).toHaveBeenCalledWith(REMINDERS[next].message);
    expect(getChatCount()).toBe(0);
    expect(getReminderIndex()).toBe(next + 1);
  });

  it('skips an Overwatch reminder when live in another category', async () => {
    getStream.mockResolvedValue({ gameId: '509658' });
    seed(owIndex);

    await chatReminder();

    expect(say).not.toHaveBeenCalledWith(REMINDERS[owIndex].message);
  });

  it('sends an Overwatch reminder when live in Overwatch', async () => {
    getStream.mockResolvedValue({ gameId: OVERWATCH });
    seed(owIndex);

    await chatReminder();

    expect(say).toHaveBeenCalledWith(REMINDERS[owIndex].message);
    expect(getChatCount()).toBe(0);
    expect(getReminderIndex()).toBe(owIndex + 1);
  });

  it('wraps around the rotation when skipping past the end', async () => {
    seed(lastOwIndex);

    await chatReminder();

    const next = (lastOwIndex + 1) % REMINDERS.length;
    expect(say).toHaveBeenCalledWith(REMINDERS[next].message);
    expect(getReminderIndex()).toBe((next + 1) % REMINDERS.length);
  });

  it('logs and treats the stream as offline when the API call fails', async () => {
    getStream.mockRejectedValue(new Error('boom'));
    seed(owIndex);

    await chatReminder();

    expect(logger.error).toHaveBeenCalled();
    expect(say).toHaveBeenCalledWith(REMINDERS[owIndex + 1].message);
  });
});
