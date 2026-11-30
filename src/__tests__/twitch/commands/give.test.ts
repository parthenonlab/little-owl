jest.mock('@parthenonlab/services', () => ({ transferCash: jest.fn() }));
jest.mock('@/twitch/helpers/say', () => ({ say: jest.fn() }));
jest.mock('@/services/settings', () => ({
  setFeature: jest.fn(() => Promise.resolve({})),
}));

import { transferCash } from '@parthenonlab/services';
import { User } from '@parthenonlab/types';

import { resetSettings, setFeatureEnabled } from '@/state/settings';
import { onGive } from '@/twitch/commands/give';
import { say } from '@/twitch/helpers/say';

import { fake } from '../../fixtures';

const sender = fake<User>({
  twitch: { id: '123', username: 'owlfan', cumulative_months: 0 },
  cash: 100,
});
const recipient = fake<User>({
  twitch: { id: '456', username: 'friend', cumulative_months: 0 },
});

describe('onGive', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    resetSettings();
    await setFeatureEnabled('give', true);
  });

  it('transfers from the sender to the recipient', async () => {
    (transferCash as jest.Mock).mockResolvedValue({ status: 'transferred' });

    await onGive(sender, recipient, 30);

    expect(transferCash).toHaveBeenCalledWith(
      { twitch_id: '123' },
      { twitch_id: '456' },
      30,
    );
    expect(say).toHaveBeenCalledWith('owlfan gave 30 silver coins to friend');
  });

  it('tells the sender when they no longer have enough', async () => {
    (transferCash as jest.Mock).mockResolvedValue({
      status: 'insufficient_cash',
    });

    await onGive(sender, recipient, 30);

    expect(say).toHaveBeenCalledWith(
      expect.stringContaining("don't have enough"),
    );
  });

  it('ignores users giving to themselves', async () => {
    await onGive(sender, sender, 30);

    expect(transferCash).not.toHaveBeenCalled();
    expect(say).not.toHaveBeenCalled();
  });

  it('says nothing when the recipient is gone', async () => {
    (transferCash as jest.Mock).mockResolvedValue({
      status: 'recipient_not_found',
    });

    await onGive(sender, recipient, 30);

    expect(say).not.toHaveBeenCalled();
  });
});
