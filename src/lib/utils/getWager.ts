/**
 * Resolve a gamble wager from the user's input.
 *
 * @param input - The raw input: `'all'`, `'half'`, or anything else for a specific amount.
 * @param amount - The input parsed as a number.
 * @param cash - The user's current balance.
 * @returns The amount to wager; check it against 1 and `cash` before using it.
 */
export const getWager = (
  input: unknown,
  amount: number,
  cash: number,
): number => {
  if (input === 'all') return cash;
  if (input === 'half') return Math.round(cash / 2);

  return amount;
};
