jest.mock('@/services/shop', () => ({
  findOrCreateShop: jest.fn(),
  setShopStock: jest.fn(),
}));

import { DEFAULT_SHOP_STATE } from '@/constants/pokemon';
import { findOrCreateShop, setShopStock } from '@/services/shop';

import {
  getShopStock,
  isShopOpen,
  loadShopStock,
  releaseShopStock,
  reserveShopStock,
  resetShopStock,
  updateShopStock,
} from '@/state/shop';

const findShop = findOrCreateShop as jest.Mock;

describe('shop state', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    resetShopStock();
  });

  it('starts closed with the default stock', () => {
    expect(isShopOpen()).toBe(false);
    expect(getShopStock()).toEqual(DEFAULT_SHOP_STATE);
  });

  it('loads the stored stock and opens the shop', async () => {
    findShop.mockResolvedValue({
      pokeball: 10,
      greatball: 20,
      ultraball: 30,
      masterball: 0,
    });

    await loadShopStock();

    expect(isShopOpen()).toBe(true);
    expect(getShopStock()).toEqual({
      pokeball: 10,
      greatball: 20,
      ultraball: 30,
      masterball: 0,
    });
  });

  it('stays closed when the database read fails', async () => {
    findShop.mockResolvedValue(null);

    await loadShopStock();

    expect(isShopOpen()).toBe(false);
    expect(getShopStock()).toEqual(DEFAULT_SHOP_STATE);
  });

  it('updates memory and saves only the changed fields', async () => {
    await updateShopStock({ pokeball: 5 });

    expect(getShopStock()).toEqual({ ...DEFAULT_SHOP_STATE, pokeball: 5 });
    expect(setShopStock).toHaveBeenCalledWith({ pokeball: 5 });
  });

  it('reserves stock in memory without saving', () => {
    expect(reserveShopStock('masterball', 1)).toBe(true);

    expect(getShopStock().masterball).toBe(0);
    expect(setShopStock).not.toHaveBeenCalled();
  });

  it('refuses a reservation larger than the stock', () => {
    expect(reserveShopStock('masterball', 1)).toBe(true);
    expect(reserveShopStock('masterball', 1)).toBe(false);

    expect(getShopStock().masterball).toBe(0);
  });

  it('returns released stock', () => {
    reserveShopStock('pokeball', 10);
    releaseShopStock('pokeball', 10);

    expect(getShopStock().pokeball).toBe(DEFAULT_SHOP_STATE.pokeball);
  });
});
