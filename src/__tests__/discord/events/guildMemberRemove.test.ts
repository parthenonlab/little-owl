jest.mock('@/discord/helpers', () => ({
  ...jest.requireActual('@/discord/helpers/logFooters'),
  log: jest.fn(),
}));
jest.mock('@/lib/config', () => ({
  getENV: () => ({ SERVER_ID: 'main' }),
}));
jest.mock('@parthenonlab/services', () => ({ setSubscriber: jest.fn() }));

import { GuildMember } from 'discord.js';

import { setSubscriber } from '@parthenonlab/services';

import { onGuildMemberRemove } from '@/discord/events/guildMemberRemove';
import { log } from '@/discord/helpers';

import { fake } from '../../fixtures';

const member = (guildId: string, available = true) =>
  fake<GuildMember>({
    id: '42',
    displayName: 'Owl Fan',
    user: { username: 'owlfan' } as GuildMember['user'],
    guild: { id: guildId, available } as GuildMember['guild'],
    displayAvatarURL: () => 'avatar.png',
  });

describe('onGuildMemberRemove', () => {
  beforeEach(() => jest.clearAllMocks());

  it('logs the leave and removes subscriber status in the main server', async () => {
    await onGuildMemberRemove(member('main'));

    expect((log as jest.Mock).mock.calls[0][0].description).toBe(
      'owlfan aka Owl Fan has left or has been kicked from the server.',
    );
    expect(setSubscriber).toHaveBeenCalledWith({ discord_id: '42' }, false);
  });

  it('keeps subscriber status when leaving another server', async () => {
    await onGuildMemberRemove(member('admin'));

    expect(log).toHaveBeenCalled();
    expect(setSubscriber).not.toHaveBeenCalled();
  });

  it('does nothing when the guild is unavailable', async () => {
    await onGuildMemberRemove(member('main', false));

    expect(log).not.toHaveBeenCalled();
    expect(setSubscriber).not.toHaveBeenCalled();
  });
});
