import { EventSubChannelUnbanModerationEvent } from '@twurple/eventsub-base';

import { log, twitchUserFooter } from '@/discord/helpers';

/**
 * Log a Twitch unban to the moderation channel.
 *
 * @param event - The unban moderation event.
 */
export const onUnban = (event: EventSubChannelUnbanModerationEvent) => {
  log({
    type: 'moderation',
    platform: 'twitch',
    description: `${event.userName} has been unbanned from ${event.broadcasterName}.`,
    footer: twitchUserFooter(event.userName),
  });
};
