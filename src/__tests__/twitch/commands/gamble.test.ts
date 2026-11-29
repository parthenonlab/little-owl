jest.mock('@/lib/utils', () => ({
  ...jest.requireActual('@/lib/utils'),
  weightedRandom: jest.fn(),
}));
jest.mock('@/services/activity', () => ({ updateActivity: jest.fn() }));
jest.mock('@/services/stats', () => ({ updateGambleStats: jest.fn() }));
jest.mock('@/services/user', () => ({
  incTwitchUser: jest.fn(),
  spendTwitchUserCash: jest.fn(),
}));
jest.mock('@/twitch/helpers/say', () => ({ say: jest.fn() }));
jest.mock('@/services/settings', () => ({
  setFeature: jest.fn(() => Promise.resolve({})),
}));

import { UserDocument } from '@parthenonlab/models';

import { weightedRandom } from '@/lib/utils';
import { incTwitchUser, spendTwitchUserCash } from '@/services/user';
import { resetSettings, setFeatureEnabled } from '@/state/settings';
import { onGamble } from '@/twitch/commands/gamble';
import { say } from '@/twitch/helpers/say';

import { fake } from '../../fixtures';

const user = fake<UserDocument>({
  twitch_id: '123',
  twitch_username: 'owlfan',
  discord_id: null,
  cash: 100,
});

describe('onGamble', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    resetSettings();
    await setFeatureEnabled('gamble', true);
  });

  it('takes the wager before rolling', async () => {
    (spendTwitchUserCash as jest.Mock).mockResolvedValue({ cash: 60 });
    (weightedRandom as jest.Mock).mockReturnValue('loss');

    await onGamble(user, ['40']);

    expect(spendTwitchUserCash).toHaveBeenCalledWith('123', 40);
    expect(incTwitchUser).not.toHaveBeenCalled();
    expect(say).toHaveBeenCalledWith(expect.stringContaining('balance: 60'));
  });

  it('pays back twice the wager on a win', async () => {
    (spendTwitchUserCash as jest.Mock).mockResolvedValue({ cash: 60 });
    (incTwitchUser as jest.Mock).mockResolvedValue({ cash: 140 });
    (weightedRandom as jest.Mock).mockReturnValue('win');

    await onGamble(user, ['40']);

    expect(incTwitchUser).toHaveBeenCalledWith('123', 'cash', 80);
    expect(say).toHaveBeenCalledWith(expect.stringContaining('balance: 140'));
  });

  it('does not roll when the wager can no longer be covered', async () => {
    (spendTwitchUserCash as jest.Mock).mockResolvedValue(null);

    await onGamble(user, ['40']);

    expect(weightedRandom).not.toHaveBeenCalled();
    expect(say).toHaveBeenCalledWith(
      expect.stringContaining("don't have enough"),
    );
  });
});
