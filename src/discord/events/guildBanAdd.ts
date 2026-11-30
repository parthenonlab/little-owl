import { GuildBan } from 'discord.js';

import { removeBannedDiscordUser } from '@parthenonlab/services';

import { discordUserFooter, log } from '../helpers';

/**
 * Log a ban to the moderation channel, then delete the user's bot records and log what was removed.
 *
 * @param guildBan - The ban, with the banned user and reason.
 */
export const onGuildBanAdd = async (guildBan: GuildBan) => {
  const { user, reason } = guildBan;
  const reasonStr = reason ? `\nReason: ${reason}` : '';
  const thumbnail = user.displayAvatarURL() || undefined;

  log({
    type: 'moderation',
    platform: 'discord',
    description: `${user.username} has been banned from the server.${reasonStr}`,
    thumbnail,
    footer: discordUserFooter(user.id),
  });

  const result = await removeBannedDiscordUser(user.id);

  if (!result) return;

  const removed = [
    'users',
    result.activity && 'activities',
    result.stats && 'stats',
    result.inventory && 'inventories',
    result.catches && `catches (${result.catches})`,
  ].filter(Boolean);

  log({
    type: 'accounts',
    description: `Records for ${user.username} have been removed from: ${removed.join(', ')}.`,
    thumbnail,
    footer: `${discordUserFooter(user.id)} | Display Name: ${user.displayName}`,
  });
};
