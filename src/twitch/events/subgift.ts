import { EventSubChannelChatSubGiftNotificationEvent } from '@twurple/eventsub-base';

import {
  findOrCreateTwitchUser,
  setTwitchAccount,
} from '@parthenonlab/services';

import { COPY } from '@/constants';
import { log } from '@/discord/helpers';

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
  const recipient = await findOrCreateTwitchUser({
    id: recipientId,
    username: recipientName,
  });

  if ((recipient.twitch?.cumulative_months ?? 0) >= 1) return;

  await setTwitchAccount(recipientId, { cumulative_months: 1 });
};
