jest.mock('@/lib/logger', () => ({ logger: { error: jest.fn() } }));
jest.mock('@parthenonlab/models', () => ({
  ActivityModel: { updateOne: jest.fn(), findOneAndUpdate: jest.fn() },
}));

import { ActivityModel } from '@parthenonlab/models';

import { logger } from '@/lib/logger';
import { startCooldown } from '@/services/activity';

const updateOne = ActivityModel.updateOne as jest.Mock;
const findOneAndUpdate = ActivityModel.findOneAndUpdate as jest.Mock;

const NOW = new Date('2026-11-29T12:00:00Z');
const DAY = 24 * 60 * 60 * 1000;

describe('activity service', () => {
  beforeEach(() => jest.clearAllMocks());

  describe('startCooldown', () => {
    it('creates the document without a condition, then starts the cooldown only if it expired', async () => {
      findOneAndUpdate.mockResolvedValue({});

      await expect(startCooldown('42', 'claim', DAY, NOW)).resolves.toEqual({});

      expect(updateOne).toHaveBeenCalledWith(
        { discord_id: '42' },
        { $setOnInsert: { discord_id: '42' } },
        { upsert: true },
      );
      expect(findOneAndUpdate).toHaveBeenCalledWith(
        {
          discord_id: '42',
          $or: [
            { 'claim.last_used': null },
            { 'claim.last_used': { $lte: new Date('2026-11-28T12:00:00Z') } },
          ],
        },
        { $set: { 'claim.last_used': NOW } },
        { returnDocument: 'after' },
      );
    });

    it('applies extra increments in the same update', async () => {
      findOneAndUpdate.mockResolvedValue({});

      await startCooldown('42', 'star', DAY, NOW, { 'star.total_given': 1 });

      expect(findOneAndUpdate.mock.calls[0][1]).toEqual({
        $set: { 'star.last_used': NOW },
        $inc: { 'star.total_given': 1 },
      });
    });

    it('returns null while on cooldown', async () => {
      findOneAndUpdate.mockResolvedValue(null);

      await expect(startCooldown('42', 'claim', DAY, NOW)).resolves.toBeNull();
    });

    it('returns null and logs on error', async () => {
      updateOne.mockRejectedValue(new Error('boom'));

      await expect(startCooldown('42', 'claim', DAY, NOW)).resolves.toBeNull();
      expect(logger.error).toHaveBeenCalled();
    });
  });
});
