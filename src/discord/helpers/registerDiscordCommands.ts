import { REST, Routes } from 'discord.js';

import { getENV } from '@/lib/config';
import { logger } from '@/lib/logger';

import {
  Bonus,
  Claim,
  CoinFlip,
  EightBall,
  Explore,
  Gamble,
  Give,
  Help,
  Inventory,
  Leaderboard,
  Points,
  Pokedex,
  Profile,
  Settings,
  Shop,
  Sleep,
  Star,
} from '../commands';

/**
 * Register all Discord slash commands via the REST API, replacing what's registered.
 * Registers production commands to the main guild, stage commands to the admin guild,
 * and global commands application-wide. Each failure is logged.
 *
 * @returns `true` if every registration succeeded.
 */
export const registerDiscordCommands = async (): Promise<boolean> => {
  const { ADMIN_SERVER_ID, DISCORD_CLIENT_ID, DISCORD_TOKEN, SERVER_ID } =
    getENV();

  const commands = [];
  const commandsGlobal = [];
  const commandsStage = [];

  // Main server commands
  commands.push(Bonus.data.toJSON());
  commands.push(Claim.data.toJSON());
  commands.push(CoinFlip.data.toJSON());
  commands.push(EightBall.data.toJSON());
  commands.push(Explore.data.toJSON());
  commands.push(Gamble.data.toJSON());
  commands.push(Give.data.toJSON());
  commands.push(Inventory.data.toJSON());
  commands.push(Leaderboard.data.toJSON());
  commands.push(Points.data.toJSON());
  commands.push(Pokedex.data.toJSON());
  commands.push(Profile.data.toJSON());
  commands.push(Shop.data.toJSON());
  commands.push(Star.data.toJSON());

  // Admin server commands (admin-only or in development)
  commandsStage.push(Settings.data.toJSON());
  commandsStage.push(Sleep.data.toJSON());

  // Global commands
  commandsGlobal.push(Help.data.toJSON());

  const rest = new REST({ version: '10' }).setToken(DISCORD_TOKEN);

  // One fixed message per scope, so each line says where its commands went
  const register = async (
    scope: 'Main server' | 'Admin server' | 'Global',
    route: `/${string}`,
    body: unknown[],
  ): Promise<boolean> => {
    try {
      await rest.put(route, { body });
      logger.info({ count: body.length }, `${scope} commands registered`);
      return true;
    } catch (error) {
      logger.error({ err: error }, `${scope} command registration failed`);
      return false;
    }
  };

  const results = await Promise.all([
    register(
      'Main server',
      Routes.applicationGuildCommands(DISCORD_CLIENT_ID, SERVER_ID),
      commands,
    ),
    register(
      'Admin server',
      Routes.applicationGuildCommands(DISCORD_CLIENT_ID, ADMIN_SERVER_ID),
      commandsStage,
    ),
    register(
      'Global',
      Routes.applicationCommands(DISCORD_CLIENT_ID),
      commandsGlobal,
    ),
  ]);

  return results.every(Boolean);
};
