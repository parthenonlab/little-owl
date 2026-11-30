import { EventSubChannelChatMessageEvent } from '@twurple/eventsub-base';

import { log } from '@/discord/helpers';

/**
 * Log a cheer to the Twitch notifications channel.
 *
 * @param event - The chat message carrying the bits.
 */
export const onCheer = (event: EventSubChannelChatMessageEvent) => {
  log({
    type: 'twitchNotifications',
    description: `${event.chatterName} cheered ${event.bits} in the chat!\n\nMessage: ${event.messageText}`,
  });
};
