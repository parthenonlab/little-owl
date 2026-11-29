import { Feature, Features, SettingsDocument } from '@/interfaces/settings';
import { logger } from '@/lib/logger';
import { SettingsModel } from '@/models/settings';

/**
 * Get the settings document, creating it with the given features if missing.
 *
 * @param seed - Feature values to store when the document is first created.
 * @returns The settings document, or null on error.
 */
export const findOrCreateSettings = async (
  seed: Features,
): Promise<SettingsDocument | null> => {
  try {
    return await SettingsModel.findOneAndUpdate(
      {},
      { $setOnInsert: { features: seed } },
      { returnDocument: 'after', upsert: true },
    );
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
 * @returns The updated settings document, or null on error.
 */
export const setFeature = async (
  feature: Feature,
  enabled: boolean,
): Promise<SettingsDocument | null> => {
  try {
    return await SettingsModel.findOneAndUpdate(
      {},
      { $set: { [`features.${feature}`]: enabled } },
      { returnDocument: 'after', upsert: true },
    );
  } catch (error) {
    logger.error({ err: error, feature, enabled }, 'Failed to set feature');
    return null;
  }
};
