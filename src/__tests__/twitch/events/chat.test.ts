jest.mock('@/discord/helpers', () => ({ log: jest.fn() }));
jest.mock('@parthenonlab/services', () => ({
  findOrCreateTwitchUser: jest.fn(),
  getUserByTwitchUsername: jest.fn(),
  incCash: jest.fn(),
  setTwitchAccount: jest.fn(),
}));
jest.mock('@/twitch/commands', () => ({
  onBonus: jest.fn(),
  onGamble: jest.fn(),
  onGive: jest.fn(),
}));
jest.mock('@/twitch/helpers/say', () => ({ say: jest.fn() }));
jest.mock('@/services/settings', () => ({
  setFeature: jest.fn(() => Promise.resolve({})),
}));

import { EventSubChannelChatMessageEvent } from '@twurple/eventsub-base';

import {
  findOrCreateTwitchUser,
  getUserByTwitchUsername,
  incCash,
  setTwitchAccount,
} from '@parthenonlab/services';

import { ECONOMY } from '@/constants';
import { log } from '@/discord/helpers';
import { resetSettings, setFeatureEnabled } from '@/state/settings';
import { getChatCount, resetTwitchState, setTwitchIds } from '@/state/twitch';
import { onBonus, onGamble, onGive } from '@/twitch/commands';
import { onChat } from '@/twitch/events/chat';
import { say } from '@/twitch/helpers/say';

import { fake } from '../../fixtures';

const IDS = { botId: '143', broadcasterId: '999' };
const USER = {
  cash: 50,
  twitch: { id: '123', username: 'owlfan', cumulative_months: 3 },
};

const makeEvent = (
  overrides: Partial<EventSubChannelChatMessageEvent> = {},
  subMonths: string | null = null,
) =>
  fake<EventSubChannelChatMessageEvent>({
    broadcasterId: '999',
    chatterId: '123',
    chatterName: 'owlfan',
    chatterDisplayName: 'OwlFan',
    messageText: 'hello there everyone',
    isCheer: false,
    bits: 0,
    rewardId: null,
    getBadgeInfo: (name: string) => (name === 'subscriber' ? subMonths : null),
    ...overrides,
  });

describe('onChat', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    resetSettings();
    resetTwitchState();
    setTwitchIds(IDS);
    (findOrCreateTwitchUser as jest.Mock).mockResolvedValue(USER);
  });

  it('ignores the bot itself', async () => {
    await onChat(makeEvent({ chatterId: IDS.botId }));

    expect(findOrCreateTwitchUser).not.toHaveBeenCalled();
  });

  it('ignores users on the ignore list', async () => {
    await onChat(makeEvent({ chatterName: 'nightbot' }));

    expect(findOrCreateTwitchUser).not.toHaveBeenCalled();
  });

  it('logs cheers without counting them as chat', async () => {
    await onChat(makeEvent({ isCheer: true, bits: 100 }));

    expect((log as jest.Mock).mock.calls[0][0].description).toContain(
      'owlfan cheered 100',
    );
    expect(findOrCreateTwitchUser).not.toHaveBeenCalled();
    expect(getChatCount()).toBe(0);
  });

  it('updates sub months from the subscriber badge when higher', async () => {
    await onChat(makeEvent({}, '7'));

    expect(setTwitchAccount).toHaveBeenCalledWith('123', {
      cumulative_months: 7,
    });
  });

  it('does not lower sub months', async () => {
    await onChat(makeEvent({}, '2'));

    expect(setTwitchAccount).not.toHaveBeenCalled();
  });

  it('saves a new username after a Twitch rename', async () => {
    await onChat(makeEvent({ chatterName: 'newowl' }));

    expect(setTwitchAccount).toHaveBeenCalledWith('123', {
      username: 'newowl',
    });
  });

  it('saves a rename and higher sub months in one update', async () => {
    await onChat(makeEvent({ chatterName: 'newowl' }, '7'));

    expect(setTwitchAccount).toHaveBeenCalledTimes(1);
    expect(setTwitchAccount).toHaveBeenCalledWith('123', {
      username: 'newowl',
      cumulative_months: 7,
    });
  });

  it('converts a known channel point redemption to cash', async () => {
    await onChat(makeEvent({ rewardId: ECONOMY.CHANNEL_POINTS[1].rewardId }));

    expect(incCash).toHaveBeenCalledWith({ twitch_id: '123' }, 500);
    expect(getChatCount()).toBe(0);
  });

  it('ignores unknown redemptions', async () => {
    await onChat(makeEvent({ rewardId: 'other-reward' }));

    expect(incCash).not.toHaveBeenCalled();
  });

  it('replies to !points with the balance', async () => {
    await setFeatureEnabled('points', true);

    await onChat(makeEvent({ messageText: '!points' }));

    expect(say).toHaveBeenCalledWith(
      expect.stringContaining('OwlFan you have 50'),
    );
  });

  it('ignores !points when the feature is off', async () => {
    await onChat(makeEvent({ messageText: '!points' }));

    expect(say).not.toHaveBeenCalled();
    expect(getChatCount()).toBe(0);
  });

  it('replies to !lurk without the unsupported /me prefix', async () => {
    await onChat(makeEvent({ messageText: '!lurk' }));

    const message = (say as jest.Mock).mock.calls[0][0];
    expect(message.startsWith('OwlFan has disappeared')).toBe(true);
  });

  it('passes !gamble args to the gamble command', async () => {
    await onChat(makeEvent({ messageText: '!gamble 10' }));

    expect(onGamble).toHaveBeenCalledWith(USER, ['10']);
  });

  it('ignores recipient commands without an argument', async () => {
    await expect(
      onChat(makeEvent({ messageText: '!hug' })),
    ).resolves.toBeUndefined();

    expect(say).not.toHaveBeenCalled();
  });

  it('passes !give to the give command', async () => {
    const recipient = { twitch: { id: '456', username: 'friend' } };
    (getUserByTwitchUsername as jest.Mock).mockResolvedValue(recipient);

    await onChat(makeEvent({ messageText: '!give @friend 5' }));

    expect(getUserByTwitchUsername).toHaveBeenCalledWith('friend');
    expect(onGive).toHaveBeenCalledWith(USER, recipient, 5);
  });

  it('only lets the broadcaster use !bonus', async () => {
    const recipient = { twitch: { id: '456', username: 'friend' } };
    (getUserByTwitchUsername as jest.Mock).mockResolvedValue(recipient);

    await onChat(makeEvent({ messageText: '!bonus @friend 5' }));
    expect(onBonus).not.toHaveBeenCalled();

    await onChat(
      makeEvent({ chatterId: '999', messageText: '!bonus @friend 5' }),
    );
    expect(onBonus).toHaveBeenCalledWith(recipient, 5);
  });

  it('counts chat messages and awards cash for valid ones', async () => {
    await onChat(makeEvent());

    expect(getChatCount()).toBe(1);
    expect(incCash).toHaveBeenCalledWith({ twitch_id: '123' }, 1);
  });

  it('counts short messages without awarding cash', async () => {
    await onChat(makeEvent({ messageText: 'hi' }));

    expect(getChatCount()).toBe(1);
    expect(incCash).not.toHaveBeenCalled();
  });
});
