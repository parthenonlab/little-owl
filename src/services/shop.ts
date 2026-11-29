import { DEFAULT_SHOP_STATE } from '@/constants/pokemon';
import { ShopDocument, ShopState } from '@/interfaces/shop';
import { logger } from '@/lib/logger';
import { ShopModel } from '@/models/shop';

/**
 * Get the shop document, creating it with the default stock if missing.
 *
 * @returns The shop document, or null on error.
 */
export const findOrCreateShop = async (): Promise<ShopDocument | null> => {
  try {
    return await ShopModel.findOneAndUpdate(
      {},
      { $setOnInsert: DEFAULT_SHOP_STATE },
      { returnDocument: 'after', upsert: true },
    );
  } catch (error) {
    logger.error({ err: error }, 'Failed to find or create shop');
    return null;
  }
};

/**
 * Set the given stock fields on the shop document.
 *
 * @param stock - The stock fields to set.
 * @returns The updated shop document, or null on error.
 */
export const setShopStock = async (
  stock: Partial<ShopState>,
): Promise<ShopDocument | null> => {
  try {
    return await ShopModel.findOneAndUpdate(
      {},
      { $set: stock },
      { returnDocument: 'after' },
    );
  } catch (error) {
    logger.error({ err: error, stock }, 'Failed to set shop stock');
    return null;
  }
};
