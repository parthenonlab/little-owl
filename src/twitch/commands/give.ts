import { UserDocument } from '@parthenonlab/models';

import { COPY } from '@/constants';
import { getCurrency } from '@/lib/utils';
import { incTwitchUser, spendTwitchUserCash } from '@/services/user';
import { isFeatureEnabled } from '@/state/settings';

import { say } from '../helpers/say';

/**
 * Handle `!give`: move silver from the chatter to the recipient.
 *
 * @param user - The chatter giving silver.
 * @param recipient - The user receiving it.
 * @param value - The amount to give.
 */
export const onGive = async (
  user: UserDocument,
  recipient: UserDocument,
  value: number,
) => {
  if (!isFeatureEnabled('give')) return;

  const replies = {
    noPoints: `${user.twitch_username} you have no ${COPY.CURRENCY.SINGLE} to give.`,
    notEnough: `${user.twitch_username} you don't have enough ${COPY.CURRENCY.PLURAL} to give.`,
    success: `${user.twitch_username} gave ${value} ${getCurrency(value)} to ${
      recipient.twitch_username
    }`,
  };

  if (user.twitch_id === recipient.twitch_id) return;
  if (user.cash < 1) return say(replies.noPoints);
  if (user.cash < value) return say(replies.notEnough);

  if (!user.twitch_id || !recipient.twitch_id) return;

  // Take the silver first, so two gives at once can't spend the same silver
  if (!(await spendTwitchUserCash(user.twitch_id, value))) {
    return say(replies.notEnough);
  }

  if (!(await incTwitchUser(recipient.twitch_id, 'cash', value))) {
    await incTwitchUser(user.twitch_id, 'cash', value);
    return;
  }

  await say(replies.success);
};
