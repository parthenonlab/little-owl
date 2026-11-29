import { GuildMember, PartialGuildMember } from 'discord.js';

import { discordUserFooter, log } from '../helpers';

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
