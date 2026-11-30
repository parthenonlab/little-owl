jest.mock('@/lib/utils/weightedRandom', () => ({ weightedRandom: jest.fn() }));

import { ECONOMY } from '@/constants';
import { rollGamble } from '@/lib/utils/rollGamble';
import { weightedRandom } from '@/lib/utils/weightedRandom';

describe('rollGamble', () => {
  it('rolls at the configured win percent', () => {
    (weightedRandom as jest.Mock).mockReturnValue('win');

    expect(rollGamble()).toBe(true);
    expect(weightedRandom).toHaveBeenCalledWith({
      win: ECONOMY.GAMBLE.WIN_PERCENT / 100,
      loss: 1 - ECONOMY.GAMBLE.WIN_PERCENT / 100,
    });
  });

  it('is lost on a loss roll', () => {
    (weightedRandom as jest.Mock).mockReturnValue('loss');

    expect(rollGamble()).toBe(false);
  });
});
