import { GuildMember } from 'discord.js';

import { CONFIG } from '@/constants';
import { logger } from '@/lib/logger';

import { discordUserFooter, log } from '../helpers';

export const onGuildMemberAdd = async (member: GuildMember) => {
  // An empty role ID turns the welcome role off
  if (!CONFIG.ROLES.DEFAULT.ID) return;

  const welcomeRole = member.guild?.roles.cache.find(
    role => role.id === CONFIG.ROLES.DEFAULT.ID,
  );

  if (
    !welcomeRole ||
    member.roles.cache.some(roles => roles.id === CONFIG.ROLES.DEFAULT.ID)
  )
    return;

  try {
    await member.roles.add(welcomeRole.id || CONFIG.ROLES.DEFAULT.ID);

    log({
      type: 'members',
      description: `${member.user.username} aka ${member.displayName} has joined the server.`,
      footer: discordUserFooter(member.id),
    });
  } catch (error) {
    logger.error(
      { err: error, discordId: member.id },
      'Failed to add welcome role',
    );
  }
};
