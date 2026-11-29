jest.mock('@/discord/helpers', () => ({ reply: jest.fn() }));
jest.mock('@/lib/utils', () => ({
  ...jest.requireActual('@/lib/utils'),
  weightedRandom: jest.fn(),
}));
jest.mock('@/services/activity', () => ({ updateActivity: jest.fn() }));
jest.mock('@/services/stats', () => ({ updateGambleStats: jest.fn() }));
jest.mock('@/services/user', () => ({
  incDiscordUser: jest.fn(),
  spendDiscordUserCash: jest.fn(),
}));

import { ChatInputCommandInteraction } from 'discord.js';

import { UserDocument } from '@parthenonlab/models';

import { Gamble } from '@/discord/commands/gamble';
import { reply } from '@/discord/helpers';
import { weightedRandom } from '@/lib/utils';
import { incDiscordUser, spendDiscordUserCash } from '@/services/user';

import { fake } from '../../fixtures';

const makeInteraction = (amount: string) =>
  fake<ChatInputCommandInteraction>({
    user: { id: '42' } as ChatInputCommandInteraction['user'],
    options: {
      get: () => ({ value: amount }),
    } as unknown as ChatInputCommandInteraction['options'],
  });

const user = fake<UserDocument>({ discord_id: '42', cash: 100 });
const replyContent = () => (reply as jest.Mock).mock.calls[0][0].content;

describe('Gamble', () => {
  beforeEach(() => jest.clearAllMocks());

  it.each(['10abc', '1.5', 'lots'])('rejects %s', async amount => {
    await Gamble.execute(makeInteraction(amount), user);

    expect(replyContent()).toBe('Enter a specific amount, "all", or "half".');
    expect(spendDiscordUserCash).not.toHaveBeenCalled();
  });

  it('takes the wager, then pays back twice the wager on a win', async () => {
    (spendDiscordUserCash as jest.Mock).mockResolvedValue({ cash: 60 });
    (incDiscordUser as jest.Mock).mockResolvedValue({ cash: 140 });
    (weightedRandom as jest.Mock).mockReturnValue('win');

    await Gamble.execute(makeInteraction('40'), user);

    expect(spendDiscordUserCash).toHaveBeenCalledWith('42', 40);
    expect(incDiscordUser).toHaveBeenCalledWith('42', 'cash', 80);
    expect(replyContent()).toContain('`140`');
  });

  it('wagers the whole balance for "all"', async () => {
    (spendDiscordUserCash as jest.Mock).mockResolvedValue({ cash: 0 });
    (weightedRandom as jest.Mock).mockReturnValue('loss');

    await Gamble.execute(makeInteraction('all'), user);

    expect(spendDiscordUserCash).toHaveBeenCalledWith('42', 100);
  });
});
