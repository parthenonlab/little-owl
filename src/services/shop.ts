import { DEFAULT_SHOP_STATE } from '@/constants/pokemon';
import { ShopState } from '@/interfaces/shop';
import { logger } from '@/lib/logger';
import { ShopModel } from '@/models/shop';

/**
 * Get the shop stock, creating it with the defaults if missing.
 *
 * @returns The stock, or null on error.
 */
export const findOrCreateShop = async (): Promise<ShopState | null> => {
  try {
    return await ShopModel.findOneAndUpdate(
      {},
      { $setOnInsert: DEFAULT_SHOP_STATE },
      { returnDocument: 'after', projection: { _id: 0 }, upsert: true },
    ).lean<ShopState>();
  } catch (error) {
    logger.error({ err: error }, 'Failed to find or create shop');
    return null;
  }
};

/**
 * Set the given stock fields in the database. Failures are logged, not thrown:
 * the stock in memory is correct, and the next save of that ball type corrects the database.
 *
 * @param stock - The stock fields to set.
 */
export const setShopStock = async (stock: Partial<ShopState>) => {
  try {
    await ShopModel.updateOne({}, { $set: stock });
  } catch (error) {
    logger.error({ err: error, stock }, 'Failed to set shop stock');
  }
};
