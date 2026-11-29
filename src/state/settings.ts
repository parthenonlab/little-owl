import { FEATURES } from '@/constants/features';
import { Feature, Features } from '@/interfaces/settings';
import { findOrCreateSettings, setFeature } from '@/services/settings';

/** Features that were always-on `CONFIG` toggles before settings moved to the database. */
const CONFIG_TOGGLES: Feature[] = ['live_alert'];

const allOff = (): Features =>
  Object.fromEntries(FEATURES.map(feature => [feature, false])) as Features;

let features: Features = allOff();

/**
 * Build the values stored when the settings document is first created,
 * so the first deploy keeps the current setup.
 * TODO: remove once the settings document exists in production and staging.
 *
 * @returns Each feature from its `FEATURE_*` environment variable; former `CONFIG` toggles start on.
 */
const getSeed = (): Features =>
  Object.fromEntries(
    FEATURES.map(feature => [
      feature,
      CONFIG_TOGGLES.includes(feature) ||
        process.env[`FEATURE_${feature.toUpperCase()}`] === 'true',
    ]),
  ) as Features;

/**
 * Check whether a feature is on.
 *
 * @param feature - The feature to check.
 * @returns `true` if the feature is on.
 */
export const isFeatureEnabled = (feature: Feature) => features[feature];

/**
 * Return every feature's current value.
 *
 * @returns The in-memory features, kept in sync with the database.
 */
export const getFeatures = (): Readonly<Features> => features;

/**
 * Load the stored settings into memory, creating them on first run.
 * Features missing from the database are off. Keeps everything off if the read fails.
 */
export const loadSettings = async () => {
  const settings = await findOrCreateSettings(getSeed());
  if (!settings) return;

  const stored = settings.features ?? {};

  features = Object.fromEntries(
    FEATURES.map(feature => [feature, stored[feature] ?? false]),
  ) as Features;
};

/**
 * Turn a feature on or off. Saves to the database first and only updates memory if that succeeds.
 *
 * @param feature - The feature to change.
 * @param enabled - Whether the feature should be on.
 * @returns `true` if the change was saved.
 */
export const setFeatureEnabled = async (
  feature: Feature,
  enabled: boolean,
): Promise<boolean> => {
  const saved = await setFeature(feature, enabled);
  if (!saved) return false;

  features = { ...features, [feature]: enabled };

  return true;
};

/** Turn every feature off. For tests. */
export const resetSettings = () => {
  features = allOff();
};
