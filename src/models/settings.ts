import { model, Schema, SchemaDefinition } from 'mongoose';

import { FEATURES } from '@/constants/features';
import { Features, Settings } from '@/interfaces/settings';

/** No defaults: a missing feature is treated as off by the settings store. */
const featuresSchema = new Schema<Features>(
  Object.fromEntries(
    FEATURES.map(feature => [feature, { type: Boolean }]),
  ) as SchemaDefinition<Features>,
  { _id: false },
);

const settingsSchema = new Schema<Settings>(
  { features: { type: featuresSchema } },
  { collection: 'settings', versionKey: false },
);

export const SettingsModel = model<Settings>('Settings', settingsSchema);
