import { EventSubChannelChatCommunitySubGiftNotificationEvent } from '@twurple/eventsub-base';

import { COPY } from '@/constants';
import { log } from '@/discord/helpers';

/**
 * Log a community gift (subs gifted to random viewers) to the Twitch notifications channel.
 *
 * @param event - The community gift notification.
 */
export const onSubMysteryGift = (
  event: EventSubChannelChatCommunitySubGiftNotificationEvent,
) => {
  const gifter = event.chatterIsAnonymous
    ? COPY.ANONYMOUS_GIFTER
    : event.chatterName;

  log({
    type: 'twitchNotifications',
    description: `${gifter} is gifting ${event.amount} subscription${
      event.amount > 1 ? 's' : ''
    } in the channel!`,
  });
};
