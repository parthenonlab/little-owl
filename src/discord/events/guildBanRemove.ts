import { GuildBan } from 'discord.js';

import { discordUserFooter, log } from '../helpers';

/**
 * Log an unban to the moderation channel.
 *
 * @param guildBan - The lifted ban.
 */
export const onGuildBanRemove = async ({ user }: GuildBan) => {
  log({
    type: 'moderation',
    platform: 'discord',
    description: `${user.username} has been unbanned from the server.`,
    thumbnail: user.displayAvatarURL() || undefined,
    footer: discordUserFooter(user.id),
  });
};
