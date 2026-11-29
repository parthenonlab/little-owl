import { EventSubChannelUnbanModerationEvent } from '@twurple/eventsub-base';

import { log, twitchUserFooter } from '@/discord/helpers';

export const onUnban = (event: EventSubChannelUnbanModerationEvent) => {
  log({
    type: 'moderation',
    platform: 'twitch',
    description: `${event.userName} has been unbanned from ${event.broadcasterName}.`,
    footer: twitchUserFooter(event.userName),
  });
};
