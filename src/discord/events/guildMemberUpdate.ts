import { GuildMember, PartialGuildMember } from 'discord.js';

import { setDiscordAccount, setSubscriber } from '@parthenonlab/services';

import {
  discordUserFooter,
  findOrCreateMemberUser,
  hasSubscriberRole,
  log,
} from '../helpers';

const logMemberChange = (member: GuildMember, description: string) =>
  log({
    type: 'members',
    description,
    thumbnail: member.displayAvatarURL() || undefined,
    footer: discordUserFooter(member.id),
  });

/**
 * Log nickname and subscriber role changes, and keep the user's `discord.name` and `subscriber` fields in sync.
 * A partial old member (not cached) has no previous nickname or roles, so nothing is logged for it.
 *
 * @param oldMember - The member before the update (partial if it wasn't cached).
 * @param newMember - The member after the update.
 */
export const onGuildMemberUpdate = async (
  oldMember: GuildMember | PartialGuildMember,
  newMember: GuildMember,
) => {
  const { username } = newMember.user;

  if (!oldMember.partial && oldMember.nickname !== newMember.nickname) {
    logMemberChange(
      newMember,
      `${username} changed their nickname from ${oldMember.nickname ?? '(none)'} to ${
        newMember.nickname ?? '(none)'
      }.`,
    );

    // A cleared nickname falls back to the display name
    await setDiscordAccount(newMember.id, { name: newMember.displayName });
  }

  const hadSubRole = hasSubscriberRole(oldMember);
  const hasSubRole = hasSubscriberRole(newMember);

  if (hadSubRole === hasSubRole) return;

  if (!oldMember.partial) {
    logMemberChange(
      newMember,
      `${username} has ${hasSubRole ? 'gained' : 'lost'} the subscriber role.`,
    );
  }

  // A new subscriber may not have a user yet, so create one with the role saved
  if (hasSubRole) {
    await findOrCreateMemberUser(newMember.user, newMember);
    return;
  }

  await setSubscriber({ discord_id: newMember.id }, false);
};
