jest.mock('@/lib/logger', () => ({ logger: { error: jest.fn() } }));
jest.mock('@parthenonlab/services', () => ({
  syncDiscordSubscribers: jest.fn(),
}));

import { Guild } from 'discord.js';

import { syncDiscordSubscribers } from '@parthenonlab/services';

import { CONFIG } from '@/constants';
import { syncSubscribers } from '@/discord/helpers/syncSubscribers';
import { logger } from '@/lib/logger';

import { fake } from '../../fixtures';

const member = (id: string, roleIds: string[], bot = false) => ({
  id,
  user: { id, username: `user${id}`, displayName: `Name ${id}`, bot },
  roles: { cache: { has: (roleId: string) => roleIds.includes(roleId) } },
});

const guild = (fetch: jest.Mock) =>
  fake<Guild>({
    id: 'guild',
    members: fake<Guild['members']>({ fetch }),
  });

describe('syncSubscribers', () => {
  beforeEach(() => jest.clearAllMocks());

  it('saves each member as a subscriber if they have a Discord or Twitch subscriber role', async () => {
    const fetch = jest
      .fn()
      .mockResolvedValue([
        member('1', [CONFIG.ROLES.SUBSCRIBER.DISCORD]),
        member('2', [CONFIG.ROLES.SUBSCRIBER.TWITCH]),
        member('3', []),
      ]);

    (syncDiscordSubscribers as jest.Mock).mockResolvedValue(true);

    await expect(syncSubscribers(guild(fetch))).resolves.toBe(true);

    expect(syncDiscordSubscribers).toHaveBeenCalledWith([
      {
        account: { id: '1', username: 'user1', name: 'Name 1' },
        subscriber: true,
      },
      {
        account: { id: '2', username: 'user2', name: 'Name 2' },
        subscriber: true,
      },
      {
        account: { id: '3', username: 'user3', name: 'Name 3' },
        subscriber: false,
      },
    ]);
  });

  it('skips bots', async () => {
    const fetch = jest
      .fn()
      .mockResolvedValue([member('1', []), member('bot', [], true)]);

    await syncSubscribers(guild(fetch));

    expect(syncDiscordSubscribers).toHaveBeenCalledWith([
      {
        account: { id: '1', username: 'user1', name: 'Name 1' },
        subscriber: false,
      },
    ]);
  });

  it('logs and returns false when the members fetch fails', async () => {
    await expect(
      syncSubscribers(guild(jest.fn().mockRejectedValue(new Error('boom')))),
    ).resolves.toBe(false);

    expect(syncDiscordSubscribers).not.toHaveBeenCalled();
    expect(logger.error).toHaveBeenCalledWith(
      expect.objectContaining({ guildId: 'guild' }),
      'Failed to sync subscribers',
    );
  });

  it('logs and returns false when saving fails', async () => {
    (syncDiscordSubscribers as jest.Mock).mockRejectedValue(new Error('boom'));

    await expect(
      syncSubscribers(guild(jest.fn().mockResolvedValue([member('1', [])]))),
    ).resolves.toBe(false);

    expect(logger.error).toHaveBeenCalledWith(
      expect.objectContaining({ guildId: 'guild' }),
      'Failed to sync subscribers',
    );
  });
});
