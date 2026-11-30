jest.mock('@/discord/helpers', () =>
  jest.requireActual('../../fixtures').replyMocks(),
);
jest.mock('@parthenonlab/services', () => ({
  getActivity: jest.fn(),
  incCash: jest.fn(),
  startCooldown: jest.fn(),
}));

import {
  ChatInputCommandInteraction,
  Collection,
  GuildMember,
} from 'discord.js';

import { getActivity, incCash, startCooldown } from '@parthenonlab/services';

import { ECONOMY } from '@/constants';
import { Claim } from '@/discord/commands/claim';
import { reply } from '@/discord/helpers';

import { fake } from '../../fixtures';

const makeInteraction = () =>
  fake<ChatInputCommandInteraction>({
    user: {
      id: '42',
      displayName: 'Athena',
    } as ChatInputCommandInteraction['user'],
  });

const member = fake<GuildMember>({
  premiumSince: null,
  roles: fake<GuildMember['roles']>({ cache: new Collection() }),
});

describe('Claim', () => {
  beforeEach(() => jest.clearAllMocks());

  it('starts the cooldown, then pays the base reward', async () => {
    (startCooldown as jest.Mock).mockResolvedValue({});

    await Claim.execute(makeInteraction(), member);

    expect(startCooldown).toHaveBeenCalledWith(
      '42',
      'claim',
      ECONOMY.CLAIM.COOLDOWN_MS,
      expect.any(Date),
    );
    expect(incCash).toHaveBeenCalledWith(
      { discord_id: '42' },
      ECONOMY.CLAIM.BASE,
    );
  });

  it('does not pay while on cooldown', async () => {
    (startCooldown as jest.Mock).mockResolvedValue(null);
    (getActivity as jest.Mock).mockResolvedValue({ last_used: new Date() });

    await Claim.execute(makeInteraction(), member);

    expect((reply as jest.Mock).mock.calls[0][0].content).toContain(
      'Next claim available <t:',
    );
    expect(incCash).not.toHaveBeenCalled();
  });
});
