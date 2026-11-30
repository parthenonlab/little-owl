import { ECONOMY } from '@/constants';

import { weightedRandom } from './weightedRandom';

/**
 * Roll a gamble at the `ECONOMY.GAMBLE.WIN_PERCENT` odds.
 *
 * @returns `true` if the gamble is won.
 */
export const rollGamble = (): boolean => {
  const winChance = ECONOMY.GAMBLE.WIN_PERCENT / 100;

  return weightedRandom({ win: winChance, loss: 1 - winChance }) === 'win';
};
