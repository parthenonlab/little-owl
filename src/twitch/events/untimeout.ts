import { EventSubChannelUntimeoutModerationEvent } from '@twurple/eventsub-base';

import { log, twitchUserFooter } from '@/discord/helpers';

/**
 * Log a lifted Twitch timeout to the moderation channel.
 *
 * @param event - The untimeout moderation event.
 */
export const onUntimeout = (event: EventSubChannelUntimeoutModerationEvent) => {
  log({
    type: 'moderation',
    platform: 'twitch',
    description: `${event.userName}'s timeout has been removed.`,
    footer: twitchUserFooter(event.userName),
  });
};
