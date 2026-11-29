import { InventoryDocument, BallInventory } from '@/interfaces/inventory';
import { logger } from '@/lib/logger';
import { InventoryModel } from '@/models/inventory';

/**
 * Get or create inventory for a Discord user.
 *
 * @param discordId - Discord user id to look up inventory for.
 * @returns Inventory document, creates default on missing, or null on error.
 */
export const findOrCreateInventory = async (
  discordId: string,
): Promise<InventoryDocument | null> => {
  try {
    let inventory = await InventoryModel.findOne({
      discord_id: discordId,
    });

    if (!inventory) {
      inventory = new InventoryModel({
        discord_id: discordId,
      });

      await inventory.save();
    }

    return inventory;
  } catch (error) {
    logger.error(
      { err: error, discordId },
      'Failed to find or create inventory',
    );
    return null;
  }
};

/**
 * Add or remove balls in a user's inventory in one atomic update.
 * Removing never takes the count below 0: the update is skipped if there aren't enough.
 *
 * @param discordId - Discord user id that owns the inventory.
 * @param ball - The ball type to change.
 * @param amount - How many to add (negative to remove).
 * @returns Updated inventory document, or null if there weren't enough balls, the inventory is missing, or on error.
 */
export const incInventoryBalls = async (
  discordId: string,
  ball: keyof BallInventory,
  amount: number,
): Promise<InventoryDocument | null> => {
  const field = `balls.${ball}`;

  try {
    return await InventoryModel.findOneAndUpdate(
      {
        discord_id: discordId,
        ...(amount < 0 && { [field]: { $gte: -amount } }),
      },
      { $inc: { [field]: amount } },
      { returnDocument: 'after' },
    );
  } catch (error) {
    logger.error(
      { err: error, discordId, ball, amount },
      'Failed to update inventory balls',
    );
    return null;
  }
};

/**
 * Increment a user's inventory capacity by 1, only if it's still the expected value.
 *
 * @param discordId - Discord user ID that owns the inventory.
 * @param capacity - The capacity the upgrade was priced for; another upgrade may have changed it since.
 * @returns Updated inventory document, or null if the capacity changed, the inventory is missing, or on error.
 */
export const incInventoryCapacity = async (
  discordId: string,
  capacity: number,
): Promise<InventoryDocument | null> => {
  try {
    const inventory = await InventoryModel.findOneAndUpdate(
      { discord_id: discordId, capacity },
      { $inc: { capacity: 1 } },
      { returnDocument: 'after' },
    );

    return inventory;
  } catch (error) {
    logger.error(
      { err: error, discordId },
      'Failed to increment inventory capacity',
    );
    return null;
  }
};
