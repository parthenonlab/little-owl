jest.mock('@/services/user', () => ({
  incTwitchUser: jest.fn(),
  spendTwitchUserCash: jest.fn(),
}));
jest.mock('@/twitch/helpers/say', () => ({ say: jest.fn() }));
jest.mock('@/services/settings', () => ({
  setFeature: jest.fn(() => Promise.resolve({})),
}));

import { UserDocument } from '@parthenonlab/models';

import { incTwitchUser, spendTwitchUserCash } from '@/services/user';
import { resetSettings, setFeatureEnabled } from '@/state/settings';
import { onGive } from '@/twitch/commands/give';
import { say } from '@/twitch/helpers/say';

import { fake } from '../../fixtures';

const sender = fake<UserDocument>({
  twitch_id: '123',
  twitch_username: 'owlfan',
  cash: 100,
});
const recipient = fake<UserDocument>({
  twitch_id: '456',
  twitch_username: 'friend',
});

describe('onGive', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    resetSettings();
    await setFeatureEnabled('give', true);
  });

  it('takes from the sender before crediting the recipient', async () => {
    (spendTwitchUserCash as jest.Mock).mockResolvedValue({ cash: 70 });
    (incTwitchUser as jest.Mock).mockResolvedValue({});

    await onGive(sender, recipient, 30);

    expect(spendTwitchUserCash).toHaveBeenCalledWith('123', 30);
    expect(incTwitchUser).toHaveBeenCalledWith('456', 'cash', 30);
    expect(say).toHaveBeenCalledWith('owlfan gave 30 silver coins to friend');
  });

  it('does not credit anyone when the sender no longer has enough', async () => {
    (spendTwitchUserCash as jest.Mock).mockResolvedValue(null);

    await onGive(sender, recipient, 30);

    expect(incTwitchUser).not.toHaveBeenCalled();
    expect(say).toHaveBeenCalledWith(
      expect.stringContaining("don't have enough"),
    );
  });

  it('ignores users giving to themselves', async () => {
    await onGive(sender, sender, 30);

    expect(spendTwitchUserCash).not.toHaveBeenCalled();
    expect(say).not.toHaveBeenCalled();
  });

  it('refunds the sender when the credit fails', async () => {
    (spendTwitchUserCash as jest.Mock).mockResolvedValue({ cash: 70 });
    (incTwitchUser as jest.Mock).mockResolvedValueOnce(null);

    await onGive(sender, recipient, 30);

    expect(incTwitchUser).toHaveBeenLastCalledWith('123', 'cash', 30);
    expect(say).not.toHaveBeenCalled();
  });
});
