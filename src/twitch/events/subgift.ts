import { EventSubChannelChatSubGiftNotificationEvent } from '@twurple/eventsub-base';

import { COPY } from '@/constants';
import { log } from '@/discord/helpers';
import { findOrCreateTwitchUser, setTwitchUser } from '@/services/user';

/**
 * Log a gifted sub to the Twitch notifications channel and make sure the recipient's sub months are at least 1.
 *
 * @param event - The sub gift notification.
 */
export const onSubGift = async (
  event: EventSubChannelChatSubGiftNotificationEvent,
) => {
  const { recipientId, recipientName } = event;
  const gifter = event.chatterIsAnonymous
    ? COPY.ANONYMOUS_GIFTER
    : event.chatterName;

  log({
    type: 'twitchNotifications',
    description: `${gifter} gifted a subscription to ${recipientName}!`,
  });

  // EventSub doesn't include the recipient's cumulative months, so only ensure at least 1
  const recipient = await findOrCreateTwitchUser(recipientId, recipientName);

  if (!recipient || recipient.sub_months >= 1) return;

  await setTwitchUser(recipientId, { sub_months: 1 });
};
