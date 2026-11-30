import { transferCash } from '@parthenonlab/services';
import { User } from '@parthenonlab/types';

import { COPY } from '@/constants';
import { getCurrency } from '@/lib/utils';
import { isFeatureEnabled } from '@/state/settings';

import { say } from '../helpers/say';

const TEXT = {
  NO_CASH: (username: string) =>
    `${username} you have no ${COPY.CURRENCY.SINGLE} to give.`,
  NOT_ENOUGH: (username: string) =>
    `${username} you don't have enough ${COPY.CURRENCY.PLURAL} to give.`,
  SUCCESS: (username: string, value: number, recipient: string) =>
    `${username} gave ${value} ${getCurrency(value)} to ${recipient}`,
};

/**
 * Handle `!give`: move silver from the chatter to the recipient.
 *
 * @param user - The chatter giving silver.
 * @param recipient - The user receiving it.
 * @param value - The amount to give.
 */
export const onGive = async (user: User, recipient: User, value: number) => {
  if (!isFeatureEnabled('give')) return;
  if (!user.twitch || !recipient.twitch) return;

  const { username } = user.twitch;

  if (user.twitch.id === recipient.twitch.id) return;
  if (user.cash < 1) return say(TEXT.NO_CASH(username));
  if (user.cash < value) return say(TEXT.NOT_ENOUGH(username));

  // One transaction, so two gives at once can't spend the same silver
  const result = await transferCash(
    { twitch_id: user.twitch.id },
    { twitch_id: recipient.twitch.id },
    value,
  );

  if (result.status === 'insufficient_cash') {
    return say(TEXT.NOT_ENOUGH(username));
  }
  if (result.status === 'recipient_not_found') return;

  await say(TEXT.SUCCESS(username, value, recipient.twitch.username));
};
