jest.mock('@/discord/helpers', () => ({
  ...jest.requireActual('@/discord/helpers/logFooters'),
  log: jest.fn(),
}));
jest.mock('@parthenonlab/services', () => ({
  removeBannedDiscordUser: jest.fn(),
}));

import { GuildBan } from 'discord.js';

import { removeBannedDiscordUser } from '@parthenonlab/services';

import { onGuildBanAdd } from '@/discord/events/guildBanAdd';
import { log } from '@/discord/helpers';

import { fake } from '../../fixtures';

const ban = (reason: string | null = null) =>
  fake<GuildBan>({
    reason,
    user: fake<GuildBan['user']>({
      id: '42',
      username: 'troll',
      displayName: 'Troll',
      displayAvatarURL: () => 'avatar.png',
    }),
  });

const calls = () => (log as jest.Mock).mock.calls.map(([props]) => props);

const removed = (result: object | null) =>
  (removeBannedDiscordUser as jest.Mock).mockResolvedValue(result);

describe('onGuildBanAdd', () => {
  beforeEach(() => jest.clearAllMocks());

  it('logs the ban as Discord moderation with the reason', async () => {
    removed(null);

    await onGuildBanAdd(ban('spam'));

    expect(calls()[0]).toMatchObject({
      type: 'moderation',
      platform: 'discord',
      description: 'troll has been banned from the server.\nReason: spam',
    });
  });

  it('deletes all records for the user', async () => {
    removed(null);

    await onGuildBanAdd(ban());

    expect(removeBannedDiscordUser).toHaveBeenCalledWith('42');
  });

  it('logs one accounts embed listing only the removed records', async () => {
    removed({
      user: {},
      activity: {},
      stats: null,
      inventory: {},
      catches: 3,
    });

    await onGuildBanAdd(ban());

    expect(calls()).toHaveLength(2);
    expect(calls()[1]).toMatchObject({
      type: 'accounts',
      description:
        'Records for troll have been removed from: users, activities, inventories, catches (3).',
    });
  });

  it('skips the accounts embed when the user had no records', async () => {
    removed(null);

    await onGuildBanAdd(ban());

    expect(calls()).toHaveLength(1);
    expect(calls()[0].type).toBe('moderation');
  });
});
