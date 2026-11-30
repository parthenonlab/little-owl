import { PartialUser, User } from 'discord.js';

import { setDiscordAccount } from '@parthenonlab/services';
import { DiscordAccount } from '@parthenonlab/types';

import { discord } from '@/lib/clients';
import { getENV } from '@/lib/config';

import { discordUserFooter, log } from '../helpers';

/**
 * Save and log a user's global username and display name changes.
 * The display name is only saved when the user has no server nickname, since `guildMemberUpdate` keeps that one current.
 * A partial old user (not cached) has nothing to compare, so it's skipped.
 *
 * @param oldUser - The user before the update (partial if it wasn't cached).
 * @param newUser - The user after the update.
 */
export const onUserUpdate = async (
  oldUser: User | PartialUser,
  newUser: User,
) => {
  if (oldUser.partial) return;
  if (newUser.bot) return;

  const fields: Partial<Omit<DiscordAccount, 'id'>> = {};
  const changes: string[] = [];

  if (oldUser.username !== newUser.username) {
    fields.username = newUser.username;
    changes.push(
      `${oldUser.username} changed their username to ${newUser.username}.`,
    );
  }

  if (oldUser.displayName !== newUser.displayName) {
    changes.push(
      `${newUser.username} changed their display name from ${oldUser.displayName} to ${newUser.displayName}.`,
    );

    // Not a member of the main server, e.g. only in the admin server
    const member = await discord.guilds.cache
      .get(getENV().SERVER_ID)
      ?.members.fetch(newUser.id)
      .catch(() => null);

    if (member && !member.nickname) fields.name = newUser.displayName;
  }

  if (!changes.length) return;

  log({
    type: 'members',
    description: changes.join('\n'),
    thumbnail: newUser.displayAvatarURL() || undefined,
    footer: discordUserFooter(newUser.id),
  });

  if (Object.keys(fields).length) {
    await setDiscordAccount(newUser.id, fields);
  }
};
