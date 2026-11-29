jest.mock('@/discord/helpers', () => ({ reply: jest.fn() }));
jest.mock('@/services/activity', () => ({
  getActivity: jest.fn(),
  startCooldown: jest.fn(),
}));
jest.mock('@/services/user', () => ({ incDiscordUser: jest.fn() }));

import { ChatInputCommandInteraction, User } from 'discord.js';

import { COPY } from '@/constants';
import { Star } from '@/discord/commands/star';
import { reply } from '@/discord/helpers';
import { getActivity, startCooldown } from '@/services/activity';
import { incDiscordUser } from '@/services/user';

import { fake } from '../../fixtures';

const DAY = 24 * 60 * 60 * 1000;

const makeInteraction = () =>
  fake<ChatInputCommandInteraction>({
    user: {
      id: '42',
      displayName: 'Athena',
    } as ChatInputCommandInteraction['user'],
    reply: jest.fn(),
  });

const recipient = fake<User>({ id: '43', displayName: 'Friend' });
const replyContent = () => (reply as jest.Mock).mock.calls[0][0].content;

describe('Star', () => {
  beforeEach(() => jest.clearAllMocks());

  it('starts a 24-hour cooldown and gives the star', async () => {
    (startCooldown as jest.Mock).mockResolvedValue({});
    const interaction = makeInteraction();

    await Star.execute(interaction, recipient);

    expect(startCooldown).toHaveBeenCalledWith(
      '42',
      'star',
      DAY,
      expect.any(Date),
      { 'star.total_given': 1 },
    );
    expect(incDiscordUser).toHaveBeenCalledWith('43', 'stars', 1);
    expect(interaction.reply).toHaveBeenCalled();
  });

  it('says when the next star is available while on cooldown', async () => {
    (startCooldown as jest.Mock).mockResolvedValue(null);
    (getActivity as jest.Mock).mockResolvedValue({
      last_used: new Date(Date.now() - 60 * 60 * 1000),
    });

    await Star.execute(makeInteraction(), recipient);

    expect(replyContent()).toContain('Next star available <t:');
    expect(incDiscordUser).not.toHaveBeenCalled();
  });

  it('replies with the generic error when the cooldown fails for another reason', async () => {
    (startCooldown as jest.Mock).mockResolvedValue(null);
    (getActivity as jest.Mock).mockResolvedValue({
      last_used: new Date(Date.now() - 2 * DAY),
    });

    await Star.execute(makeInteraction(), recipient);

    expect(replyContent()).toBe(COPY.ERROR.GENERIC);
    expect(incDiscordUser).not.toHaveBeenCalled();
  });
});
