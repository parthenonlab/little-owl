import { DEFAULT_SHOP_STATE } from '@/constants/pokemon';
import { ShopState } from '@/interfaces/shop';
import { findOrCreateShop, setShopStock } from '@/services/shop';

let stock: ShopState = { ...DEFAULT_SHOP_STATE };

/**
 * Return the shop's current stock.
 *
 * @returns The in-memory stock, kept in sync with the database.
 */
export const getShopStock = (): Readonly<ShopState> => stock;

/**
 * Load the stored stock into memory, creating it with defaults if missing.
 * Keeps the defaults if the database read fails.
 */
export const loadShopStock = async () => {
  const shop = await findOrCreateShop();
  if (!shop) return;

  const { pokeball, greatball, ultraball, masterball } = shop;
  stock = { pokeball, greatball, ultraball, masterball };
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

/** Reset the stock to its defaults. For tests. */
export const resetShopStock = () => {
  stock = { ...DEFAULT_SHOP_STATE };
};
