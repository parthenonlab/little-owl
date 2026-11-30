jest.mock('@/discord/helpers', () =>
  jest.requireActual('../../fixtures').replyMocks(),
);
jest.mock('@/lib/logger', () => ({ logger: { error: jest.fn() } }));
jest.mock('@/lib/utils', () => ({
  ...jest.requireActual('@/lib/utils'),
  rollGamble: jest.fn(),
}));
jest.mock('@parthenonlab/services', () => ({
  incCash: jest.fn(),
  recordGamble: jest.fn(),
  setLastUsed: jest.fn(),
}));

import {
  ChatInputCommandInteraction,
  CommandInteractionOption,
} from 'discord.js';

import { incCash, recordGamble } from '@parthenonlab/services';
import { User } from '@parthenonlab/types';

import { Gamble } from '@/discord/commands/gamble';
import { reply } from '@/discord/helpers';
import { logger } from '@/lib/logger';
import { rollGamble } from '@/lib/utils';

import { fake } from '../../fixtures';

const makeInteraction = (amount: string) =>
  fake<ChatInputCommandInteraction>({
    user: { id: '42' } as ChatInputCommandInteraction['user'],
    options: fake<ChatInputCommandInteraction['options']>({
      get: () => fake<CommandInteractionOption>({ value: amount }),
    }),
  });

const user = fake<User>({
  discord: { id: '42', username: 'athena', name: 'Athena' },
  cash: 100,
});
const replyContent = () => (reply as jest.Mock).mock.calls[0][0].content;

describe('Gamble', () => {
  beforeEach(() => jest.clearAllMocks());

  it.each(['10abc', '1.5', 'lots'])('rejects %s', async amount => {
    await Gamble.execute(makeInteraction(amount), user);

    expect(replyContent()).toBe('Enter a specific amount, "all", or "half".');
    expect(incCash).not.toHaveBeenCalled();
  });

  it('takes the wager, then pays back twice the wager on a win', async () => {
    (incCash as jest.Mock)
      .mockResolvedValueOnce({ cash: 60 })
      .mockResolvedValueOnce({ cash: 140 });
    (rollGamble as jest.Mock).mockReturnValue(true);

    await Gamble.execute(makeInteraction('40'), user);

    expect(incCash).toHaveBeenNthCalledWith(1, { discord_id: '42' }, -40);
    expect(incCash).toHaveBeenNthCalledWith(2, { discord_id: '42' }, 80);
    expect(replyContent()).toContain('`140`');
  });

  it('logs a failed stats save without an error reply', async () => {
    (incCash as jest.Mock).mockResolvedValue({ cash: 60 });
    (rollGamble as jest.Mock).mockReturnValue(false);
    (recordGamble as jest.Mock).mockRejectedValueOnce(new Error('boom'));

    await expect(
      Gamble.execute(makeInteraction('40'), user),
    ).resolves.toBeUndefined();

    expect(reply).toHaveBeenCalledTimes(1);
    expect(replyContent()).toContain('You lost');
    expect(logger.error).toHaveBeenCalledWith(
      expect.objectContaining({ discordId: '42' }),
      'Failed to save gamble stats',
    );
  });

  it('wagers the whole balance for "all"', async () => {
    (incCash as jest.Mock).mockResolvedValue({ cash: 0 });
    (rollGamble as jest.Mock).mockReturnValue(false);

    await Gamble.execute(makeInteraction('all'), user);

    expect(incCash).toHaveBeenCalledWith({ discord_id: '42' }, -100);
  });
});
