jest.mock('@/lib/clients', () => ({
  discord: { guilds: { cache: { get: jest.fn(() => undefined) } } },
}));
jest.mock('@/lib/config', () => ({
  getENV: jest.fn(() => ({ SERVER_ID: '' })),
}));
jest.mock('@/services/shop', () => ({ setShopStock: jest.fn() }));

import {
  restockShopDaily,
  restockShopWeekly,
} from '@/discord/helpers/restockShop';

import { setShopStock } from '@/services/shop';
import { getShopStock, resetShopStock, updateShopStock } from '@/state/shop';

const EMPTY = { pokeball: 0, greatball: 0, ultraball: 0, masterball: 0 };

describe('restockShop', () => {
  beforeEach(async () => {
    resetShopStock();
    await updateShopStock(EMPTY);
    jest.clearAllMocks();
  });

  describe('restockShopDaily', () => {
    it('resets pokeball, greatball, and ultraball to default quantities', async () => {
      await restockShopDaily();

      expect(getShopStock()).toMatchObject({
        pokeball: 250,
        greatball: 100,
        ultraball: 50,
      });
      expect(setShopStock).toHaveBeenCalledWith({
        pokeball: 250,
        greatball: 100,
        ultraball: 50,
      });
    });

    it('does not touch masterball stock', async () => {
      await updateShopStock({ masterball: 5 });

      await restockShopDaily();

      expect(getShopStock().masterball).toBe(5);
    });

    it('skips the restock when already full', async () => {
      await updateShopStock({ pokeball: 250, greatball: 100, ultraball: 50 });
      jest.clearAllMocks();

      await restockShopDaily();

      expect(setShopStock).not.toHaveBeenCalled();
    });
  });

  describe('restockShopWeekly', () => {
    it('resets masterball to 1', async () => {
      await restockShopWeekly();

      expect(getShopStock().masterball).toBe(1);
      expect(setShopStock).toHaveBeenCalledWith({ masterball: 1 });
    });

    it('does not touch other ball stocks', async () => {
      await updateShopStock({ pokeball: 100, greatball: 50, ultraball: 25 });

      await restockShopWeekly();

      expect(getShopStock()).toMatchObject({
        pokeball: 100,
        greatball: 50,
        ultraball: 25,
      });
    });

    it('skips the restock when a master ball is in stock', async () => {
      await updateShopStock({ masterball: 1 });
      jest.clearAllMocks();

      await restockShopWeekly();

      expect(setShopStock).not.toHaveBeenCalled();
    });

    it('restocks when the stock went negative', async () => {
      await updateShopStock({ masterball: -1 });

      await restockShopWeekly();

      expect(getShopStock().masterball).toBe(1);
    });
  });
});
