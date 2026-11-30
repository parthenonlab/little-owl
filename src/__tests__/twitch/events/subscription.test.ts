jest.mock('@/discord/helpers', () => ({ log: jest.fn() }));
jest.mock('@parthenonlab/services', () => ({
  findOrCreateTwitchUser: jest.fn(),
  setTwitchAccount: jest.fn(),
}));

import { EventSubChannelChatSubNotificationEvent } from '@twurple/eventsub-base';

import {
  findOrCreateTwitchUser,
  setTwitchAccount,
} from '@parthenonlab/services';

import { log } from '@/discord/helpers';
import { onSubscription } from '@/twitch/events/subscription';

import { fake } from '../../fixtures';

const EVENT = fake<EventSubChannelChatSubNotificationEvent>({
  type: 'sub',
  chatterId: '123',
  chatterName: 'owlfan',
  messageText: 'hi',
});

describe('onSubscription', () => {
  beforeEach(() => jest.clearAllMocks());

  it('logs the sub', async () => {
    (findOrCreateTwitchUser as jest.Mock).mockResolvedValue({
      twitch: { id: '123', username: 'owlfan', cumulative_months: 0 },
    });

    await onSubscription(EVENT);

    expect((log as jest.Mock).mock.calls[0][0].description).toContain(
      'owlfan has subscribed',
    );
  });

  it('creates the user and sets cumulative months to 1 when they had none', async () => {
    (findOrCreateTwitchUser as jest.Mock).mockResolvedValue({
      twitch: { id: '123', username: 'owlfan', cumulative_months: 0 },
    });

    await onSubscription(EVENT);

    expect(findOrCreateTwitchUser).toHaveBeenCalledWith({
      id: '123',
      username: 'owlfan',
    });
    expect(setTwitchAccount).toHaveBeenCalledWith('123', {
      cumulative_months: 1,
    });
  });

  it('keeps existing cumulative months for returning subscribers', async () => {
    (findOrCreateTwitchUser as jest.Mock).mockResolvedValue({
      twitch: { id: '123', username: 'owlfan', cumulative_months: 10 },
    });

    await onSubscription(EVENT);

    expect(setTwitchAccount).not.toHaveBeenCalled();
  });
});
