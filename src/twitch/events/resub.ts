import { EventSubChannelChatResubNotificationEvent } from '@twurple/eventsub-base';

import {
  findOrCreateTwitchUser,
  setTwitchAccount,
} from '@parthenonlab/services';

import { log } from '@/discord/helpers';

/**
 * Log a resub to the Twitch notifications channel and set the subscriber's sub months to the cumulative total.
 *
 * @param event - The resub notification.
 */
export const onResub = async (
  event: EventSubChannelChatResubNotificationEvent,
) => {
  const { chatterId, chatterName, cumulativeMonths, streakMonths } = event;

  log({
    type: 'twitchNotifications',
    description: `${chatterName} has resubbed to the channel!\n\nTotal: ${cumulativeMonths}\nStreak: ${
      streakMonths ?? 'not shared'
    }\nMessage: ${event.messageText}`,
  });

  if (!cumulativeMonths) return;

  await findOrCreateTwitchUser({ id: chatterId, username: chatterName });
  await setTwitchAccount(chatterId, { cumulative_months: cumulativeMonths });
};
