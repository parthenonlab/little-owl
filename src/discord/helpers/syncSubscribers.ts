import { Guild } from 'discord.js';

import { syncDiscordSubscribers } from '@parthenonlab/services';

import { logger } from '@/lib/logger';

import { hasSubscriberRole } from './hasSubscriberRole';
import { toDiscordAccount } from './toDiscordAccount';

/**
 * Save every server member's subscriber status from their roles, creating users for members
 * who don't have one. Bots are skipped, and users who left the server are no longer subscribers.
 * Failures are logged, not thrown, so startup carries on.
 *
 * @param guild - Guild object for the server.
 * @returns `true` if the sync was saved.
 */
export const syncSubscribers = async (guild: Guild): Promise<boolean> => {
  try {
    const members = await guild.members.fetch();

    return await syncDiscordSubscribers(
      members
        .filter(member => !member.user.bot)
        .map(member => ({
          account: toDiscordAccount(member.user, member),
          subscriber: hasSubscriberRole(member),
        })),
    );
  } catch (error) {
    logger.error(
      { err: error, guildId: guild.id },
      'Failed to sync subscribers',
    );
    return false;
  }
};
