import { INVENTORY } from '@/constants/pokemon';

/**
 * Get the inventory upgrade price for the next capacity tier.
 *
 * @param capacity - Current inventory capacity.
 * @returns Upgrade price in in-game currency, or 0 at max capacity.
 */
export const getUpgradePrice = (capacity: number): number => {
  if (capacity >= INVENTORY.MAX_CAPACITY) return 0;

  const tier = INVENTORY.UPGRADE_PRICES.find(
    ({ minCapacity }) => capacity >= minCapacity,
  );

  return tier?.price ?? 0;
};
