const fetchMember = jest.fn();

jest.mock('@/discord/helpers', () => ({
  ...jest.requireActual('@/discord/helpers/logFooters'),
  log: jest.fn(),
}));
jest.mock('@/lib/clients', () => ({
  discord: {
    guilds: {
      cache: { get: () => ({ members: { fetch: fetchMember } }) },
    },
  },
}));
jest.mock('@/lib/config', () => ({
  getENV: () => ({ SERVER_ID: 'main' }),
}));
jest.mock('@parthenonlab/services', () => ({ setDiscordAccount: jest.fn() }));

import { PartialUser, User } from 'discord.js';

import { setDiscordAccount } from '@parthenonlab/services';

import { onUserUpdate } from '@/discord/events/userUpdate';
import { log } from '@/discord/helpers';

import { fake } from '../../fixtures';

const user = ({
  username = 'owlfan',
  displayName = 'Owl Fan',
  bot = false,
} = {}) =>
  fake<User>({
    id: '42',
    username,
    displayName,
    bot,
    partial: false,
    displayAvatarURL: () => 'avatar.png',
  });

const descriptions = () =>
  (log as jest.Mock).mock.calls.map(([props]) => props.description);

describe('onUserUpdate', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    fetchMember.mockResolvedValue({ nickname: null });
  });

  it('saves and logs a username change', async () => {
    await onUserUpdate(user(), user({ username: 'owlfan99' }));

    expect(descriptions()).toEqual([
      'owlfan changed their username to owlfan99.',
    ]);
    expect(setDiscordAccount).toHaveBeenCalledWith('42', {
      username: 'owlfan99',
    });
  });

  it('saves a display name change when there is no server nickname', async () => {
    await onUserUpdate(user(), user({ displayName: 'Hoot Hoot' }));

    expect(descriptions()).toEqual([
      'owlfan changed their display name from Owl Fan to Hoot Hoot.',
    ]);
    expect(setDiscordAccount).toHaveBeenCalledWith('42', { name: 'Hoot Hoot' });
  });

  it('keeps the server nickname as the name, but still logs', async () => {
    fetchMember.mockResolvedValue({ nickname: 'Bestie' });

    await onUserUpdate(user(), user({ displayName: 'Hoot Hoot' }));

    expect(log).toHaveBeenCalled();
    expect(setDiscordAccount).not.toHaveBeenCalled();
  });

  it('does not save the display name for a user outside the main server', async () => {
    fetchMember.mockRejectedValue(new Error('Unknown Member'));

    await onUserUpdate(user(), user({ displayName: 'Hoot Hoot' }));

    expect(setDiscordAccount).not.toHaveBeenCalled();
  });

  it('saves both changes in one update', async () => {
    await onUserUpdate(
      user(),
      user({ username: 'owlfan99', displayName: 'Hoot Hoot' }),
    );

    expect(setDiscordAccount).toHaveBeenCalledTimes(1);
    expect(setDiscordAccount).toHaveBeenCalledWith('42', {
      username: 'owlfan99',
      name: 'Hoot Hoot',
    });
  });

  it('ignores avatar-only changes, bots and uncached users', async () => {
    await onUserUpdate(user(), user());
    await onUserUpdate(user(), user({ username: 'x', bot: true }));
    await onUserUpdate(
      fake<PartialUser>({ id: '42', partial: true }),
      user({ username: 'x' }),
    );

    expect(log).not.toHaveBeenCalled();
    expect(setDiscordAccount).not.toHaveBeenCalled();
  });
});
