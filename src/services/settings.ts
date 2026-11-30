import { Feature, Settings } from '@/interfaces/settings';
import { logger } from '@/lib/logger';
import { SettingsModel } from '@/models/settings';

/**
 * Get the settings, creating them with no features stored (all off) if missing.
 *
 * @returns The settings, or null on error.
 */
export const findOrCreateSettings = async (): Promise<Settings | null> => {
  try {
    return await SettingsModel.findOneAndUpdate(
      {},
      { $setOnInsert: { features: {} } },
      { returnDocument: 'after', projection: { _id: 0 }, upsert: true },
    ).lean<Settings>();
  } catch (error) {
    logger.error({ err: error }, 'Failed to find or create settings');
    return null;
  }
};

/**
 * Turn a feature on or off.
 *
 * @param feature - The feature to change.
 * @param enabled - Whether the feature should be on.
 * @returns True if the change was saved, false on error.
 */
export const setFeature = async (
  feature: Feature,
  enabled: boolean,
): Promise<boolean> => {
  try {
    await SettingsModel.updateOne(
      {},
      { $set: { [`features.${feature}`]: enabled } },
      { upsert: true },
    );
    return true;
  } catch (error) {
    logger.error({ err: error, feature, enabled }, 'Failed to set feature');
    return false;
  }
};
