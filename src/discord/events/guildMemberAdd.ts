import { GuildMember } from 'discord.js';

import { CONFIG } from '@/constants';
import { logger } from '@/lib/logger';

import { discordUserFooter, log } from '../helpers';

/**
 * Give a new member the welcome role, then log the join. Nothing is logged when the role is off or can't be added.
 *
 * @param member - The member who joined.
 */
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
