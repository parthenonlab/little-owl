jest.mock('@/discord/helpers', () => ({ log: jest.fn() }));
jest.mock('@parthenonlab/services', () => ({
  findOrCreateTwitchUser: jest.fn(),
  setTwitchAccount: jest.fn(),
}));

import { EventSubChannelChatResubNotificationEvent } from '@twurple/eventsub-base';

import {
  findOrCreateTwitchUser,
  setTwitchAccount,
} from '@parthenonlab/services';

import { log } from '@/discord/helpers';
import { onResub } from '@/twitch/events/resub';

import { fake } from '../../fixtures';

const makeEvent = (cumulativeMonths: number, streakMonths: number | null = 3) =>
  fake<EventSubChannelChatResubNotificationEvent>({
    type: 'resub',
    chatterId: '123',
    chatterName: 'owlfan',
    messageText: 'hi',
    cumulativeMonths,
    streakMonths,
  });

describe('onResub', () => {
  beforeEach(() => jest.clearAllMocks());

  it('creates the user and sets cumulative months from the event', async () => {
    await onResub(makeEvent(14));

    expect(findOrCreateTwitchUser).toHaveBeenCalledWith({
      id: '123',
      username: 'owlfan',
    });
    expect(setTwitchAccount).toHaveBeenCalledWith('123', {
      cumulative_months: 14,
    });
  });

  it('uses cumulative months, not the streak', async () => {
    await onResub(makeEvent(20, 2));

    expect(setTwitchAccount).toHaveBeenCalledWith('123', {
      cumulative_months: 20,
    });
  });

  it('logs when the streak is not shared', async () => {
    await onResub(makeEvent(20, null));

    expect((log as jest.Mock).mock.calls[0][0].description).toContain(
      'Streak: not shared',
    );
  });

  it('does not write when cumulative months is missing', async () => {
    await onResub(makeEvent(0));

    expect(findOrCreateTwitchUser).not.toHaveBeenCalled();
    expect(setTwitchAccount).not.toHaveBeenCalled();
  });
});
