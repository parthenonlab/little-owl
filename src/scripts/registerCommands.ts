/**
 * Register every Discord slash command, then exit: `yarn discord:register`.
 * Replaces the registered commands in the main server, the admin server and globally,
 * so removed commands disappear too. Run after adding, changing or removing a command.
 *
 * The bot doesn't log in, so this is safe to run while it's online. Commands are the same
 * for staging and production (only the database differs), so one run covers both.
 */
process.loadEnvFile();

import { registerDiscordCommands } from '@/discord/helpers/registerDiscordCommands';

registerDiscordCommands().then(ok => {
  // Exit explicitly; importing the commands creates clients that would keep the process open
  process.exit(ok ? 0 : 1);
});
