import { incCash, recordGamble, setLastUsed } from '@parthenonlab/services';
import { User } from '@parthenonlab/types';

import { COPY, EMOTES } from '@/constants';
import { getCurrency, parseWager, rollGamble } from '@/lib/utils';
import { isFeatureEnabled } from '@/state/settings';

import { say } from '../helpers/say';

const TEXT = {
  NO_CASH: (username: string) =>
    `${username} you have no ${COPY.CURRENCY.SINGLE} to gamble. ${EMOTES.GAMBLE.LOST}`,
  NOT_ENOUGH: (username: string) =>
    `${username} you don't have enough ${COPY.CURRENCY.PLURAL} to gamble. ${EMOTES.GAMBLE.INVALID}`,
  LOST_ALL: (username: string) =>
    `${username} lost all of their ${COPY.CURRENCY.PLURAL}. ${EMOTES.GAMBLE.LOST}`,
  WON: (username: string, wager: number, balance: number) =>
    `${username} won ${wager} ${getCurrency(wager)}! ${EMOTES.GAMBLE.WIN} Current balance: ${balance} ${getCurrency(balance)}`,
  LOST: (username: string, wager: number, balance: number) =>
    `${username} lost ${wager} ${getCurrency(wager)}. ${EMOTES.GAMBLE.LOST} Current balance: ${balance} ${getCurrency(balance)}`,
};

/**
 * Handle `!gamble`: wager an amount, `all`, or `half` of the user's silver and announce the result.
 *
 * @param user - The chatter.
 * @param args - The command arguments; the first is the wager.
 */
export const onGamble = async (user: User, args: string[]) => {
  if (!isFeatureEnabled('gamble')) return;
  if (!user.twitch) return;

  const { id, username } = user.twitch;

  if (user.cash < 1) {
    await say(TEXT.NO_CASH(username));
    return;
  }

  const wager = parseWager(args[0] ?? '', user.cash);

  if (wager === null || wager < 1) return;

  // Take the wager first, so two gambles at once can't spend the same silver
  const staked = await incCash({ twitch_id: id }, -wager);

  if (!staked) {
    await say(TEXT.NOT_ENOUGH(username));
    return;
  }

  const won = rollGamble();
  const updated = won ? await incCash({ twitch_id: id }, wager * 2) : staked;

  if (!updated) return;

  const newBalance = updated.cash;

  await say(
    won
      ? TEXT.WON(username, wager, newBalance)
      : newBalance === 0
        ? TEXT.LOST_ALL(username)
        : TEXT.LOST(username, wager, newBalance),
  );

  // Stats and activity are kept per Discord account
  if (user.discord) {
    await recordGamble(user.discord.id, { won, wager });
    await setLastUsed(user.discord.id, 'gamble');
  }
};
