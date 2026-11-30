import { GuildMember, PartialGuildMember } from 'discord.js';

import { setSubscriber } from '@parthenonlab/services';

import { getENV } from '@/lib/config';

import { discordUserFooter, log } from '../helpers';

/**
 * Log a member leaving or being kicked to the members channel. Leaving the main server
 * removes their roles, so they're no longer a subscriber.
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

  if (member.guild.id !== getENV().SERVER_ID) return;

  await setSubscriber({ discord_id: member.id }, false);
};
