jest.mock('@/lib/logger', () => ({ logger: { error: jest.fn() } }));
jest.mock('@parthenonlab/models', () => ({
  UserModel: { findOneAndUpdate: jest.fn() },
}));

import { UserModel } from '@parthenonlab/models';

import { logger } from '@/lib/logger';
import { spendDiscordUserCash, spendTwitchUserCash } from '@/services/user';

const findOneAndUpdate = UserModel.findOneAndUpdate as jest.Mock;

describe('user service', () => {
  beforeEach(() => jest.clearAllMocks());

  describe('spendDiscordUserCash', () => {
    it('only deducts when the user has enough', async () => {
      findOneAndUpdate.mockResolvedValue({ cash: 50 });

      await expect(spendDiscordUserCash('42', 100)).resolves.toEqual({
        cash: 50,
      });
      expect(findOneAndUpdate).toHaveBeenCalledWith(
        { discord_id: '42', cash: { $gte: 100 } },
        { $inc: { cash: -100 } },
        { returnDocument: 'after' },
      );
    });

    it('returns null when the user does not have enough', async () => {
      findOneAndUpdate.mockResolvedValue(null);

      await expect(spendDiscordUserCash('42', 100)).resolves.toBeNull();
    });

    it('returns null and logs on error', async () => {
      findOneAndUpdate.mockRejectedValue(new Error('boom'));

      await expect(spendDiscordUserCash('42', 100)).resolves.toBeNull();
      expect(logger.error).toHaveBeenCalled();
    });
  });

  describe('spendTwitchUserCash', () => {
    it('targets the Twitch ID', async () => {
      findOneAndUpdate.mockResolvedValue({ cash: 0 });

      await spendTwitchUserCash('143', 10);

      expect(findOneAndUpdate).toHaveBeenCalledWith(
        { twitch_id: '143', cash: { $gte: 10 } },
        { $inc: { cash: -10 } },
        { returnDocument: 'after' },
      );
    });
  });
});
