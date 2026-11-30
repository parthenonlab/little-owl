import { GuildMember, User } from 'discord.js';

import { DiscordAccount } from '@parthenonlab/types';

import { Member } from '@/interfaces/bot';

/**
 * Get the account fields stored on a user for a Discord user.
 *
 * @param user - Discord.js User object.
 * @param member - The user's server member, if available, for their server nickname.
 * @returns The Discord account: ID, username and name (server nickname if set, otherwise display name).
 */
export const toDiscordAccount = (
  user: User,
  member?: Member | null,
): DiscordAccount => ({
  id: user.id,
  username: user.username,
  name: getName(user, member),
});

/** The server nickname if the member has one, otherwise the user's display name. */
const getName = (user: User, member?: Member | null): string => {
  if (member instanceof GuildMember) return member.displayName;

  return member?.nick ?? user.displayName;
};
