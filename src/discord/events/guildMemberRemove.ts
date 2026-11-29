import { GuildMember, PartialGuildMember } from 'discord.js';

import { discordUserFooter, log } from '../helpers';

/**
 * Log a member leaving or being kicked to the members channel.
 *
 * @param member - The member who left.
 */
export const onGuildMemberRemove = async (
  member: GuildMember | PartialGuildMember,
) => {
  if (!member.guild?.available) return;

  log({
    type: 'members',
    description: `${member.user.username} aka ${member.displayName} has left or has been kicked from the server.`,
    thumbnail: member.displayAvatarURL() || undefined,
    footer: discordUserFooter(member.id),
  });
};
