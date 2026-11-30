import { incCash } from '@parthenonlab/services';
import { User } from '@parthenonlab/types';

import { getCurrency } from '@/lib/utils';
import { isFeatureEnabled } from '@/state/settings';

import { say } from '../helpers/say';

/**
 * Handle `!bonus`: give the recipient silver without taking it from anyone. Broadcaster only, checked by the caller.
 *
 * @param recipient - The user receiving the bonus.
 * @param value - The amount to give.
 */
export const onBonus = async (recipient: User, value: number) => {
  if (!isFeatureEnabled('bonus')) return;
  if (!recipient.twitch) return;

  await incCash({ twitch_id: recipient.twitch.id }, value);

  await say(
    `${recipient.twitch.username} has received ${value} ${getCurrency(value)}`,
  );
};
