import { EventSubChannelChatSubNotificationEvent } from '@twurple/eventsub-base';

import {
  findOrCreateTwitchUser,
  setTwitchAccount,
} from '@parthenonlab/services';

import { log } from '@/discord/helpers';

/**
 * Log a new sub to the Twitch notifications channel and make sure the subscriber's sub months are at least 1.
 *
 * @param event - The sub notification.
 */
export const onSubscription = async (
  event: EventSubChannelChatSubNotificationEvent,
) => {
  log({
    type: 'twitchNotifications',
    description: `${event.chatterName} has subscribed to the channel!\n\nMessage: ${event.messageText}`,
  });

  // EventSub doesn't include cumulative months for new subs, so only ensure at least 1
  const user = await findOrCreateTwitchUser({
    id: event.chatterId,
    username: event.chatterName,
  });

  if ((user.twitch?.cumulative_months ?? 0) >= 1) return;

  await setTwitchAccount(event.chatterId, { cumulative_months: 1 });
};
