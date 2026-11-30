jest.mock('@/discord/helpers', () => ({ log: jest.fn() }));
jest.mock('@parthenonlab/services', () => ({
  findOrCreateTwitchUser: jest.fn(),
  setTwitchAccount: jest.fn(),
}));

import { EventSubChannelChatSubGiftNotificationEvent } from '@twurple/eventsub-base';

import {
  findOrCreateTwitchUser,
  setTwitchAccount,
} from '@parthenonlab/services';

import { log } from '@/discord/helpers';
import { onSubGift } from '@/twitch/events/subgift';

import { fake } from '../../fixtures';

const makeEvent = (chatterIsAnonymous = false) =>
  fake<EventSubChannelChatSubGiftNotificationEvent>({
    type: 'sub_gift',
    chatterId: '999',
    chatterName: 'santa',
    chatterIsAnonymous,
    recipientId: '123',
    recipientName: 'owlfan',
  });

describe('onSubGift', () => {
  beforeEach(() => jest.clearAllMocks());

  it('creates the recipient and sets cumulative months to 1 when they had none', async () => {
    (findOrCreateTwitchUser as jest.Mock).mockResolvedValue({
      twitch: { id: '123', username: 'owlfan', cumulative_months: 0 },
    });

    await onSubGift(makeEvent());

    expect(findOrCreateTwitchUser).toHaveBeenCalledWith({
      id: '123',
      username: 'owlfan',
    });
    expect(setTwitchAccount).toHaveBeenCalledWith('123', {
      cumulative_months: 1,
    });
  });

  it("keeps the recipient's existing cumulative months", async () => {
    (findOrCreateTwitchUser as jest.Mock).mockResolvedValue({
      twitch: { id: '123', username: 'owlfan', cumulative_months: 8 },
    });

    await onSubGift(makeEvent());

    expect(setTwitchAccount).not.toHaveBeenCalled();
  });

  it('never writes to the gifter', async () => {
    (findOrCreateTwitchUser as jest.Mock).mockResolvedValue({
      twitch: { id: '123', username: 'owlfan', cumulative_months: 0 },
    });

    await onSubGift(makeEvent());

    expect(findOrCreateTwitchUser).not.toHaveBeenCalledWith(
      expect.objectContaining({ id: '999' }),
    );
    expect(setTwitchAccount).not.toHaveBeenCalledWith('999', expect.anything());
  });

  it('logs anonymous gifts without the gifter name', async () => {
    (findOrCreateTwitchUser as jest.Mock).mockResolvedValue({
      twitch: { id: '123', username: 'owlfan', cumulative_months: 0 },
    });

    await onSubGift(makeEvent(true));

    const description = (log as jest.Mock).mock.calls[0][0].description;
    expect(description).toContain('An anonymous gifter gifted');
    expect(description).not.toContain('santa');
  });
});
