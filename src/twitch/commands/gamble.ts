import { UserDocument } from '@parthenonlab/models';

import { COPY, ECONOMY, EMOTES } from '@/constants';
import { getCurrency, getWager, isNumber, weightedRandom } from '@/lib/utils';
import { updateActivity } from '@/services/activity';
import { updateGambleStats } from '@/services/stats';
import { incTwitchUser, spendTwitchUserCash } from '@/services/user';
import { isFeatureEnabled } from '@/state/settings';

import { say } from '../helpers/say';

/**
 * Handle `!gamble`: wager an amount, `all`, or `half` of the user's silver and announce the result.
 *
 * @param user - The chatter.
 * @param args - The command arguments; the first is the wager.
 */
export const onGamble = async (user: UserDocument, args: string[]) => {
  if (!isFeatureEnabled('gamble')) return;

  const replies = {
    lostAll: `${user.twitch_username} lost all of their ${COPY.CURRENCY.PLURAL}. ${EMOTES.GAMBLE.LOST}`,
    noPoints: `${user.twitch_username} you have no ${COPY.CURRENCY.SINGLE} to gamble. ${EMOTES.GAMBLE.LOST}`,
    notEnough: `${user.twitch_username} you don't have enough ${COPY.CURRENCY.PLURAL} to gamble. ${EMOTES.GAMBLE.INVALID}`,
  };

  if (user.cash < 1) {
    await say(replies.noPoints);
    return;
  }

  const value = args[0];

  if (!isNumber(value) && value !== 'all' && value !== 'half') return;

  const amount = parseInt(value, 10);

  if (amount < 1) return;

  const wager = getWager(value, amount, user.cash);

  // Take the wager first, so two gambles at once can't spend the same silver
  const staked = await spendTwitchUserCash(user.twitch_id!, wager);

  if (!staked) {
    await say(replies.notEnough);
    return;
  }

  const probability = {
    win: ECONOMY.GAMBLE.WIN_PERCENT / 100,
    loss: 1 - ECONOMY.GAMBLE.WIN_PERCENT / 100,
  };

  const won = weightedRandom(probability) === 'win';
  const updated = won
    ? await incTwitchUser(user.twitch_id!, 'cash', wager * 2)
    : staked;

  if (!updated) return;

  const newBalance = updated.cash;

  if (won) {
    await say(
      `${user.twitch_username} won ${wager} ${getCurrency(wager)}! ${
        EMOTES.GAMBLE.WIN
      } Current balance: ${newBalance} ${getCurrency(newBalance)}`,
    );
  } else if (newBalance === 0) {
    await say(replies.lostAll);
  } else {
    await say(
      `${user.twitch_username} lost ${wager} ${getCurrency(wager)}. ${
        EMOTES.GAMBLE.LOST
      } Current balance: ${newBalance} ${getCurrency(newBalance)}`,
    );
  }

  if (user.discord_id) {
    await updateGambleStats(user.discord_id, { won, wager });
    await updateActivity(user.discord_id, {
      $set: { 'gamble.last_used': new Date() },
    });
  }
};
