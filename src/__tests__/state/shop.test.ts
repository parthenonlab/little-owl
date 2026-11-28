jest.mock('@/services/shop', () => ({
  findOrCreateShop: jest.fn(),
  setShopStock: jest.fn(),
}));

import { DEFAULT_SHOP_STATE } from '@/constants/pokemon';
import { findOrCreateShop, setShopStock } from '@/services/shop';

import {
  getShopStock,
  loadShopStock,
  resetShopStock,
  updateShopStock,
} from '@/state/shop';

const findShop = findOrCreateShop as jest.Mock;

describe('shop state', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    resetShopStock();
  });

  it('starts with the default stock', () => {
    expect(getShopStock()).toEqual(DEFAULT_SHOP_STATE);
  });

  it('loads only the stock fields from the database', async () => {
    findShop.mockResolvedValue({
      _id: 'shop',
      pokeball: 10,
      greatball: 20,
      ultraball: 30,
      masterball: 0,
    });

    await loadShopStock();

    expect(getShopStock()).toEqual({
      pokeball: 10,
      greatball: 20,
      ultraball: 30,
      masterball: 0,
    });
  });

  it('keeps the defaults when the database read fails', async () => {
    findShop.mockResolvedValue(null);

    await loadShopStock();

    expect(getShopStock()).toEqual(DEFAULT_SHOP_STATE);
  });

  it('updates memory and saves only the changed fields', async () => {
    await updateShopStock({ pokeball: 5 });

    expect(getShopStock()).toEqual({ ...DEFAULT_SHOP_STATE, pokeball: 5 });
    expect(setShopStock).toHaveBeenCalledWith({ pokeball: 5 });
  });
});
