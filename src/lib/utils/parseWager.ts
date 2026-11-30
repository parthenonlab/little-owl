import { isInteger } from './isInteger';

/**
 * Parse a gamble wager from the user's input.
 *
 * @param input - The raw input: a whole number, `'all'` or `'half'` (any case).
 * @param cash - The user's current balance.
 * @returns The amount to wager, or null if the input isn't valid; check it against 1 before using it.
 */
export const parseWager = (input: string, cash: number): number | null => {
  const value = input.trim().toLowerCase();

  if (value === 'all') return cash;
  if (value === 'half') return Math.round(cash / 2);
  if (!isInteger(value)) return null;

  return parseInt(value, 10);
};
