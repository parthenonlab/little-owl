import { EventSubChannelChatRaidNotificationEvent } from '@twurple/eventsub-base';

import { log } from '@/discord/helpers';

/**
 * Log an incoming raid to the Twitch notifications channel.
 *
 * @param event - The raid notification.
 */
export const onRaided = (event: EventSubChannelChatRaidNotificationEvent) => {
  log({
    type: 'twitchNotifications',
    description: `${event.raiderName} has raided the chat with ${event.viewerCount} viewers!`,
  });
};
