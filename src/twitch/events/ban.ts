import { EventSubChannelBanModerationEvent } from '@twurple/eventsub-base';

import { log, twitchUserFooter } from '@/discord/helpers';
import { deleteTwitchUser } from '@/services/user';

/**
 * Log a Twitch ban to the moderation channel, then delete the user's record and log the removal.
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

  const deleted = await deleteTwitchUser(userId);

  if (!deleted) return;

  log({
    type: 'accounts',
    description: `Record for ${userName} has been removed from the users collection.`,
    footer: twitchUserFooter(userName),
  });
};
