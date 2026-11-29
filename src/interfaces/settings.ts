import { HydratedDocument } from 'mongoose';

import { FEATURES } from '@/constants/features';

export type Feature = (typeof FEATURES)[number];

export type Features = Record<Feature, boolean>;

export interface Settings {
  features: Partial<Features>;
}

export type SettingsDocument = HydratedDocument<Settings>;
