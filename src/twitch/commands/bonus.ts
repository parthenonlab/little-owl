import { UserDocument } from '@parthenonlab/models';

import { getCurrency } from '@/lib/utils';
import { incTwitchUser } from '@/services/user';
import { isFeatureEnabled } from '@/state/settings';

import { say } from '../helpers/say';

/**
 * Handle `!bonus`: give the recipient silver without taking it from anyone. Broadcaster only, checked by the caller.
 *
 * @param recipient - The user receiving the bonus.
 * @param value - The amount to give.
 */
export const onBonus = async (recipient: UserDocument, value: number) => {
  if (!isFeatureEnabled('bonus')) return;

  if (recipient.twitch_id) {
    await incTwitchUser(recipient.twitch_id, 'cash', value);

    await say(
      `${recipient.twitch_username} has received ${value} ${getCurrency(value)}`,
    );
  }

  return;
};
