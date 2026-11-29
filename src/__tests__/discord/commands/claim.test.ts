jest.mock('@/discord/helpers', () => ({ reply: jest.fn() }));
jest.mock('@/services/activity', () => ({
  getActivity: jest.fn(),
  startCooldown: jest.fn(),
}));
jest.mock('@/services/user', () => ({ incDiscordUser: jest.fn() }));

import { ChatInputCommandInteraction, GuildMember } from 'discord.js';

import { ECONOMY } from '@/constants';
import { Claim } from '@/discord/commands/claim';
import { reply } from '@/discord/helpers';
import { getActivity, startCooldown } from '@/services/activity';
import { incDiscordUser } from '@/services/user';

import { fake } from '../../fixtures';

const makeInteraction = () =>
  fake<ChatInputCommandInteraction>({
    user: {
      id: '42',
      displayName: 'Athena',
    } as ChatInputCommandInteraction['user'],
    reply: jest.fn(),
  });

const member = fake<GuildMember>({
  premiumSince: null,
  roles: { cache: new Map() } as unknown as GuildMember['roles'],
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
    expect(incDiscordUser).toHaveBeenCalledWith(
      '42',
      'cash',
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
    expect(incDiscordUser).not.toHaveBeenCalled();
  });
});
