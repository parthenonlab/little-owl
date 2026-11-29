jest.mock('@/services/settings', () => ({
  findOrCreateSettings: jest.fn(),
  setFeature: jest.fn(),
}));

import { FEATURES } from '@/constants/features';
import { findOrCreateSettings, setFeature } from '@/services/settings';

import {
  getFeatures,
  isFeatureEnabled,
  loadSettings,
  resetSettings,
  setFeatureEnabled,
} from '@/state/settings';

const findSettings = findOrCreateSettings as jest.Mock;
const saveFeature = setFeature as jest.Mock;

describe('settings state', () => {
  const env = process.env;

  beforeEach(() => {
    jest.clearAllMocks();
    resetSettings();
    process.env = { ...env };
  });

  afterAll(() => {
    process.env = env;
  });

  it('starts with every feature off', () => {
    expect(FEATURES.every(feature => !isFeatureEnabled(feature))).toBe(true);
  });

  it('loads stored features and treats missing ones as off', async () => {
    findSettings.mockResolvedValue({ features: { gamble: true, shop: false } });

    await loadSettings();

    expect(isFeatureEnabled('gamble')).toBe(true);
    expect(isFeatureEnabled('shop')).toBe(false);
    expect(isFeatureEnabled('claim')).toBe(false);
    expect(Object.keys(getFeatures()).sort()).toEqual([...FEATURES].sort());
  });

  it('keeps everything off when the database read fails', async () => {
    findSettings.mockResolvedValue(null);

    await loadSettings();

    expect(FEATURES.every(feature => !isFeatureEnabled(feature))).toBe(true);
  });

  it('seeds new settings from FEATURE_* vars, with former CONFIG toggles on', async () => {
    process.env.FEATURE_GAMBLE = 'true';
    process.env.FEATURE_8BALL = 'true';
    process.env.FEATURE_SHOP = 'false';
    findSettings.mockResolvedValue(null);

    await loadSettings();

    const seed = findSettings.mock.calls[0][0];
    expect(seed).toMatchObject({
      '8ball': true,
      gamble: true,
      live_alert: true,
      shop: false,
      star: false,
    });
  });

  it('updates memory after the change is saved', async () => {
    saveFeature.mockResolvedValue({});

    await expect(setFeatureEnabled('gamble', true)).resolves.toBe(true);

    expect(saveFeature).toHaveBeenCalledWith('gamble', true);
    expect(isFeatureEnabled('gamble')).toBe(true);
  });

  it('leaves memory unchanged when saving fails', async () => {
    saveFeature.mockResolvedValue(null);

    await expect(setFeatureEnabled('gamble', true)).resolves.toBe(false);

    expect(isFeatureEnabled('gamble')).toBe(false);
  });
});
