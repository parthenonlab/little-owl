jest.mock('@/discord/helpers', () =>
  jest.requireActual('../../fixtures').replyMocks(),
);
jest.mock('@parthenonlab/services', () => ({
  getActivity: jest.fn(),
  incStars: jest.fn(),
  startCooldown: jest.fn(),
}));

import { ChatInputCommandInteraction, User } from 'discord.js';

import { getActivity, incStars, startCooldown } from '@parthenonlab/services';

import { COPY } from '@/constants';
import { Star } from '@/discord/commands/star';
import { reply, sendReply } from '@/discord/helpers';

import { fake } from '../../fixtures';

const DAY = 24 * 60 * 60 * 1000;

const makeInteraction = () =>
  fake<ChatInputCommandInteraction>({
    user: {
      id: '42',
      displayName: 'Athena',
    } as ChatInputCommandInteraction['user'],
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
    expect(incStars).toHaveBeenCalledWith({ discord_id: '43' }, 1);
    expect(sendReply).toHaveBeenCalledWith(interaction, {
      embeds: [expect.any(Object)],
    });
  });

  it('says when the next star is available while on cooldown', async () => {
    (startCooldown as jest.Mock).mockResolvedValue(null);
    (getActivity as jest.Mock).mockResolvedValue({
      last_used: new Date(Date.now() - 60 * 60 * 1000),
    });

    await Star.execute(makeInteraction(), recipient);

    expect(replyContent()).toContain('Next star available <t:');
    expect(incStars).not.toHaveBeenCalled();
  });

  it('replies with the generic error when the cooldown fails for another reason', async () => {
    (startCooldown as jest.Mock).mockResolvedValue(null);
    (getActivity as jest.Mock).mockResolvedValue({
      last_used: new Date(Date.now() - 2 * DAY),
    });

    await Star.execute(makeInteraction(), recipient);

    expect(replyContent()).toBe(COPY.ERROR.GENERIC);
    expect(incStars).not.toHaveBeenCalled();
  });
});
