import { GuildMember, User } from 'discord.js';

import { findOrCreateDiscordUser } from '@parthenonlab/services';

import { Member } from '@/interfaces/bot';

import { hasSubscriberRole } from './hasSubscriberRole';
import { toDiscordAccount } from './toDiscordAccount';

/**
 * Find or create the user for a Discord user, saving their `subscriber` field from the member's roles
 * in the same update. This creates new users with the right status and fixes role changes made while
 * the bot was offline. Only a cached member has roles to check; otherwise the stored value is kept.
 *
 * @param user - Discord.js User object.
 * @param member - The user's server member, if available.
 * @returns The user, with `subscriber` matching their roles when the member was cached.
 */
export const findOrCreateMemberUser = (user: User, member?: Member | null) =>
  findOrCreateDiscordUser(
    toDiscordAccount(user, member),
    member instanceof GuildMember
      ? { subscriber: hasSubscriberRole(member) }
      : {},
  );
