jest.mock('@/lib/logger', () => ({ logger: { error: jest.fn() } }));
jest.mock('@/models/inventory', () => ({
  InventoryModel: { findOneAndUpdate: jest.fn() },
}));

import { logger } from '@/lib/logger';
import { InventoryModel } from '@/models/inventory';
import { incInventoryBalls, incInventoryCapacity } from '@/services/inventory';

const findOneAndUpdate = InventoryModel.findOneAndUpdate as jest.Mock;

describe('inventory service', () => {
  beforeEach(() => jest.clearAllMocks());

  describe('incInventoryBalls', () => {
    it('only removes balls when there are enough', async () => {
      findOneAndUpdate.mockResolvedValue({});

      await incInventoryBalls('42', 'greatball', -1);

      expect(findOneAndUpdate).toHaveBeenCalledWith(
        { discord_id: '42', 'balls.greatball': { $gte: 1 } },
        { $inc: { 'balls.greatball': -1 } },
        { returnDocument: 'after' },
      );
    });

    it('adds balls without a minimum', async () => {
      findOneAndUpdate.mockResolvedValue({});

      await incInventoryBalls('42', 'pokeball', 5);

      expect(findOneAndUpdate).toHaveBeenCalledWith(
        { discord_id: '42' },
        { $inc: { 'balls.pokeball': 5 } },
        { returnDocument: 'after' },
      );
    });

    it('returns null when there are not enough balls', async () => {
      findOneAndUpdate.mockResolvedValue(null);

      await expect(incInventoryBalls('42', 'ultraball', -1)).resolves.toBe(
        null,
      );
    });

    it('returns null and logs on error', async () => {
      findOneAndUpdate.mockRejectedValue(new Error('boom'));

      await expect(incInventoryBalls('42', 'pokeball', 1)).resolves.toBe(null);
      expect(logger.error).toHaveBeenCalled();
    });
  });

  describe('incInventoryCapacity', () => {
    it('only upgrades from the expected capacity', async () => {
      findOneAndUpdate.mockResolvedValue({});

      await incInventoryCapacity('42', 29);

      expect(findOneAndUpdate).toHaveBeenCalledWith(
        { discord_id: '42', capacity: 29 },
        { $inc: { capacity: 1 } },
        { returnDocument: 'after' },
      );
    });
  });
});
