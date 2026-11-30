import { EventSubChannelBanModerationEvent } from '@twurple/eventsub-base';

import { removeBannedTwitchUser } from '@parthenonlab/services';

import { log, twitchUserFooter } from '@/discord/helpers';

/**
 * Log a Twitch ban to the moderation channel, then remove the user's Twitch data and log it.
 * A Twitch-only user is deleted; a user who also has Discord keeps their account with Twitch unlinked.
 *
 * @param event - The ban moderation event.
 */
export const onBan = async (event: EventSubChannelBanModerationEvent) => {
  const { broadcasterName, userId, userName } = event;

  log({
    type: 'moderation',
    platform: 'twitch',
    description: `${userName} has been banned from ${broadcasterName}!`,
  });

  const result = await removeBannedTwitchUser(userId);

  if (result.status === 'not_found') return;

  log({
    type: 'accounts',
    description:
      result.status === 'deleted'
        ? `Record for ${userName} has been removed from the users collection.`
        : `Twitch account ${userName} has been unlinked from its Discord user.`,
    footer: twitchUserFooter(userName),
  });
};
