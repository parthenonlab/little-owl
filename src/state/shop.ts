import { DEFAULT_SHOP_STATE } from '@/constants/pokemon';
import { ShopState } from '@/interfaces/shop';
import { findOrCreateShop, setShopStock } from '@/services/shop';

let stock: ShopState = { ...DEFAULT_SHOP_STATE };

/** Only a successful load opens the shop, so it never sells from stock it hasn't read. */
let isOpen = false;

/**
 * Return the shop's current stock.
 *
 * @returns The in-memory stock, kept in sync with the database.
 */
export const getShopStock = (): Readonly<ShopState> => stock;

/**
 * Check whether the shop is open.
 *
 * @returns `true` once the stock has been loaded from the database.
 */
export const isShopOpen = () => isOpen;

/**
 * Load the stored stock into memory, creating it with defaults if missing, and open the shop.
 * Keeps the shop closed if the database read fails.
 */
export const loadShopStock = async () => {
  const shop = await findOrCreateShop();
  if (!shop) return;

  stock = shop;
  isOpen = true;
};

/**
 * Update the stock in memory and save the changed fields to the database.
 *
 * @param changes - The stock fields to set.
 */
export const updateShopStock = async (changes: Partial<ShopState>) => {
  stock = { ...stock, ...changes };
  await setShopStock(changes);
};

/**
 * Take stock for a purchase in memory. Checks and takes it synchronously, so two
 * purchases can't both take the last items; save it with `updateShopStock()` once the purchase succeeds.
 *
 * @param ball - The ball type to take.
 * @param amount - How many to take.
 * @returns True if the stock was taken, false if there isn't enough.
 */
export const reserveShopStock = (
  ball: keyof ShopState,
  amount: number,
): boolean => {
  if (stock[ball] < amount) return false;

  stock = { ...stock, [ball]: stock[ball] - amount };
  return true;
};

/**
 * Return stock taken by `reserveShopStock()` when the purchase fails.
 *
 * @param ball - The ball type to return.
 * @param amount - How many to return.
 */
export const releaseShopStock = (ball: keyof ShopState, amount: number) => {
  stock = { ...stock, [ball]: stock[ball] + amount };
};

/** Reset the stock to its defaults and close the shop. For tests. */
export const resetShopStock = () => {
  stock = { ...DEFAULT_SHOP_STATE };
  isOpen = false;
};
