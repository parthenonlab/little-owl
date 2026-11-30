jest.mock('@/discord/commands', () => {
  const cmd = (name: string, feature?: string) => ({
    getName: () => name,
    execute: jest.fn(),
    ...(feature && { feature }),
  });

  return {
    Bonus: cmd('bonus', 'bonus'),
    Claim: cmd('claim', 'claim'),
    CoinFlip: cmd('coinflip', 'coinflip'),
    EightBall: cmd('8ball', '8ball'),
    Explore: cmd('explore', 'explore'),
    Gamble: cmd('gamble', 'gamble'),
    Give: cmd('give', 'give'),
    Help: cmd('help', 'help'),
    Inventory: cmd('inventory', 'inventory'),
    Leaderboard: cmd('leaderboard', 'leaderboard'),
    Points: cmd('points', 'points'),
    Pokedex: cmd('pokedex', 'pokedex'),
    Profile: cmd('profile', 'profile'),
    Settings: cmd('settings'),
    Shop: cmd('shop', 'shop'),
    Sleep: cmd('sleep'),
    Star: cmd('star', 'star'),
  };
});
jest.mock('@/discord/helpers/checkFeatureEnabled', () => ({
  checkFeatureEnabled: jest.fn(),
}));
jest.mock('@/discord/helpers/reply', () =>
  jest.requireActual('../../fixtures').replyMocks(),
);
jest.mock('@parthenonlab/services', () => ({
  findOrCreateDiscordUser: jest.fn(),
}));

import {
  APIInteractionDataResolvedGuildMember,
  ChatInputCommandInteraction,
  User,
} from 'discord.js';

import { findOrCreateDiscordUser } from '@parthenonlab/services';

import { CONFIG } from '@/constants';
import { Points, Sleep, Star } from '@/discord/commands';
import { checkFeatureEnabled } from '@/discord/helpers/checkFeatureEnabled';
import { handleCommandInteraction } from '@/discord/helpers/handleCommandInteraction';
import { reply } from '@/discord/helpers/reply';

import { fake } from '../../fixtures';

const isEnabled = checkFeatureEnabled as jest.Mock;

const command = (commandName: string) =>
  fake<ChatInputCommandInteraction>({
    commandName,
    channelId: CONFIG.CHANNELS.MAIN.OWL,
    user: { id: '42', bot: false } as ChatInputCommandInteraction['user'],
  });

const recipient = fake<User>({
  id: '43',
  bot: false,
  username: 'friend',
  displayName: 'Friend',
});

/** `/star` for `recipient`, with the server member `getMember` returns for them. */
const star = (member: APIInteractionDataResolvedGuildMember | null) =>
  fake<ChatInputCommandInteraction>({
    ...command('star'),
    options: fake<ChatInputCommandInteraction['options']>({
      getUser: () => recipient,
      getMember: () => member,
    }),
  });

describe('handleCommandInteraction', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (findOrCreateDiscordUser as jest.Mock).mockResolvedValue({ cash: 0 });
  });

  it("checks the command's feature, then runs it", async () => {
    isEnabled.mockResolvedValue(true);
    const interaction = command('points');

    await handleCommandInteraction(interaction);

    expect(isEnabled).toHaveBeenCalledWith('points', interaction);
    expect(Points.execute).toHaveBeenCalled();
  });

  it('asks for a bot channel instead of running the command elsewhere', async () => {
    isEnabled.mockResolvedValue(true);
    const interaction = fake<ChatInputCommandInteraction>({
      commandName: 'points',
      channelId: 'elsewhere',
      user: { id: '42', bot: false } as ChatInputCommandInteraction['user'],
    });

    await handleCommandInteraction(interaction);

    expect(Points.execute).not.toHaveBeenCalled();
    expect(reply).toHaveBeenCalledWith({
      content: 'Please use this command in one of the bot channels.',
      ephemeral: true,
      interaction,
    });
  });

  it('stops before looking up the user when the feature is off', async () => {
    isEnabled.mockResolvedValue(false);

    await handleCommandInteraction(command('points'));

    expect(findOrCreateDiscordUser).not.toHaveBeenCalled();
    expect(Points.execute).not.toHaveBeenCalled();
  });

  it('creates the /star recipient before giving the star', async () => {
    isEnabled.mockResolvedValue(true);
    const interaction = star(null);

    await handleCommandInteraction(interaction);

    expect(findOrCreateDiscordUser).toHaveBeenCalledWith(
      { id: '43', username: 'friend', name: 'Friend' },
      {},
    );
    expect(Star.execute).toHaveBeenCalledWith(interaction, recipient);
  });

  it("saves the /star recipient's server nickname when they have one", async () => {
    isEnabled.mockResolvedValue(true);

    await handleCommandInteraction(
      star(fake<APIInteractionDataResolvedGuildMember>({ nick: 'Bestie' })),
    );

    expect(findOrCreateDiscordUser).toHaveBeenCalledWith(
      { id: '43', username: 'friend', name: 'Bestie' },
      {},
    );
  });

  it('runs commands without a feature without checking', async () => {
    const interaction = command('sleep');

    await handleCommandInteraction(interaction);

    expect(isEnabled).not.toHaveBeenCalled();
    expect(Sleep.execute).toHaveBeenCalledWith(interaction);
  });
});
