jest.mock('@/discord/commands', () => {
  const cmd = (name: string, feature?: string) => ({
    getName: () => name,
    execute: jest.fn(),
    ...(feature && { feature }),
  });

  return {
    AccountLink: cmd('link', 'link'),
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
jest.mock('@/discord/helpers/reply', () => ({ reply: jest.fn() }));
jest.mock('@/services/user', () => ({ findOrCreateDiscordUser: jest.fn() }));

import { ChatInputCommandInteraction } from 'discord.js';

import { CONFIG } from '@/constants';
import { AccountLink, Points, Sleep, Star } from '@/discord/commands';
import { checkFeatureEnabled } from '@/discord/helpers/checkFeatureEnabled';
import { handleCommandInteraction } from '@/discord/helpers/handleCommandInteraction';
import { reply } from '@/discord/helpers/reply';
import { findOrCreateDiscordUser } from '@/services/user';

import { fake } from '../../fixtures';

const isEnabled = checkFeatureEnabled as jest.Mock;

const command = (commandName: string) =>
  fake<ChatInputCommandInteraction>({
    commandName,
    channelId: CONFIG.CHANNELS.MAIN.OWL,
    user: { id: '42', bot: false } as ChatInputCommandInteraction['user'],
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

  it('stops before looking up the user when the feature is off', async () => {
    isEnabled.mockResolvedValue(false);

    await handleCommandInteraction(command('points'));

    expect(findOrCreateDiscordUser).not.toHaveBeenCalled();
    expect(Points.execute).not.toHaveBeenCalled();
  });

  it('creates the /star recipient before giving the star', async () => {
    isEnabled.mockResolvedValue(true);
    const recipient = { id: '43', bot: false };
    const interaction = fake<ChatInputCommandInteraction>({
      ...command('star'),
      options: {
        getUser: () => recipient,
      } as unknown as ChatInputCommandInteraction['options'],
    });

    await handleCommandInteraction(interaction);

    expect(findOrCreateDiscordUser).toHaveBeenCalledWith(recipient);
    expect(Star.execute).toHaveBeenCalledWith(interaction, recipient);
  });

  it('runs /link anywhere without the bot channel reply', async () => {
    isEnabled.mockResolvedValue(true);
    const interaction = fake<ChatInputCommandInteraction>({
      commandName: 'link',
      channelId: 'elsewhere',
      user: { id: '42', bot: false } as ChatInputCommandInteraction['user'],
    });

    await handleCommandInteraction(interaction);

    expect(AccountLink.execute).toHaveBeenCalled();
    expect(reply).not.toHaveBeenCalled();
  });

  it('runs commands without a feature without checking', async () => {
    const interaction = command('sleep');

    await handleCommandInteraction(interaction);

    expect(isEnabled).not.toHaveBeenCalled();
    expect(Sleep.execute).toHaveBeenCalledWith(interaction);
  });
});
