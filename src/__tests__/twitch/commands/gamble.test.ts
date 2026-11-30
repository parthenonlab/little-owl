jest.mock('@/lib/utils', () => ({
  ...jest.requireActual('@/lib/utils'),
  rollGamble: jest.fn(),
}));
jest.mock('@parthenonlab/services', () => ({
  incCash: jest.fn(),
  recordGamble: jest.fn(),
  setLastUsed: jest.fn(),
}));
jest.mock('@/twitch/helpers/say', () => ({ say: jest.fn() }));
jest.mock('@/services/settings', () => ({
  setFeature: jest.fn(() => Promise.resolve({})),
}));

import { incCash, recordGamble, setLastUsed } from '@parthenonlab/services';
import { User } from '@parthenonlab/types';

import { rollGamble } from '@/lib/utils';
import { resetSettings, setFeatureEnabled } from '@/state/settings';
import { onGamble } from '@/twitch/commands/gamble';
import { say } from '@/twitch/helpers/say';

import { fake } from '../../fixtures';

const twitch = { id: '123', username: 'owlfan', cumulative_months: 0 };

const user = fake<User>({ twitch, cash: 100 });

describe('onGamble', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    resetSettings();
    await setFeatureEnabled('gamble', true);
  });

  it('takes the wager before rolling', async () => {
    (incCash as jest.Mock).mockResolvedValue({ cash: 60 });
    (rollGamble as jest.Mock).mockReturnValue(false);

    await onGamble(user, ['40']);

    expect(incCash).toHaveBeenCalledTimes(1);
    expect(incCash).toHaveBeenCalledWith({ twitch_id: '123' }, -40);
    expect(say).toHaveBeenCalledWith(expect.stringContaining('balance: 60'));
  });

  it('pays back twice the wager on a win', async () => {
    (incCash as jest.Mock)
      .mockResolvedValueOnce({ cash: 60 })
      .mockResolvedValueOnce({ cash: 140 });
    (rollGamble as jest.Mock).mockReturnValue(true);

    await onGamble(user, ['40']);

    expect(incCash).toHaveBeenLastCalledWith({ twitch_id: '123' }, 80);
    expect(say).toHaveBeenCalledWith(expect.stringContaining('balance: 140'));
  });

  it('does not roll when the wager can no longer be covered', async () => {
    (incCash as jest.Mock).mockResolvedValue(null);

    await onGamble(user, ['40']);

    expect(rollGamble).not.toHaveBeenCalled();
    expect(say).toHaveBeenCalledWith(
      expect.stringContaining("don't have enough"),
    );
  });

  it('records stats and activity only for users with Discord linked', async () => {
    (incCash as jest.Mock).mockResolvedValue({ cash: 60 });
    (rollGamble as jest.Mock).mockReturnValue(false);

    await onGamble(user, ['40']);

    expect(recordGamble).not.toHaveBeenCalled();

    await onGamble(
      fake<User>({
        twitch,
        discord: { id: '42', username: 'owlfan', name: 'Owl Fan' },
        cash: 100,
      }),
      ['40'],
    );

    expect(recordGamble).toHaveBeenCalledWith('42', {
      won: false,
      wager: 40,
    });
    expect(setLastUsed).toHaveBeenCalledWith('42', 'gamble');
  });
});
