import { GuildMember, PartialGuildMember } from 'discord.js';

import { CONFIG } from '@/constants';

/** Roles that make a member a subscriber. Discord roles are the only source of the `subscriber` field. */
const SUBSCRIBER_ROLE_IDS = [
  CONFIG.ROLES.SUBSCRIBER.DISCORD,
  CONFIG.ROLES.SUBSCRIBER.TWITCH,
];

/**
 * Check whether a member has a Discord or Twitch subscriber role.
 *
 * @param member - The guild member.
 * @returns `true` if they have either role.
 */
export const hasSubscriberRole = (member: GuildMember | PartialGuildMember) =>
  SUBSCRIBER_ROLE_IDS.some(roleId => member.roles.cache.has(roleId));
