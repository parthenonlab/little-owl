jest.mock('@/discord/helpers', () => ({
  ...jest.requireActual('@/discord/helpers/hasSubscriberRole'),
  ...jest.requireActual('@/discord/helpers/logFooters'),
  findOrCreateMemberUser: jest.fn(),
  log: jest.fn(),
}));
jest.mock('@parthenonlab/services', () => ({
  setDiscordAccount: jest.fn(),
  setSubscriber: jest.fn(),
}));

import { Collection, GuildMember, PartialGuildMember, Role } from 'discord.js';

import { setDiscordAccount, setSubscriber } from '@parthenonlab/services';

import { CONFIG } from '@/constants';
import { onGuildMemberUpdate } from '@/discord/events/guildMemberUpdate';
import { findOrCreateMemberUser, log } from '@/discord/helpers';

import { fake } from '../../fixtures';

const roles = (roleIds: string[]) =>
  fake<GuildMember['roles']>({
    cache: new Collection(roleIds.map(id => [id, fake<Role>({ id })])),
  });

const member = ({
  nickname = null,
  roleIds = [],
}: { nickname?: string | null; roleIds?: string[] } = {}) =>
  fake<GuildMember>({
    id: '42',
    partial: false,
    nickname,
    displayName: nickname ?? 'Owl Fan',
    user: {
      id: '42',
      username: 'owlfan',
      displayName: 'Owl Fan',
    } as GuildMember['user'],
    displayAvatarURL: () => 'avatar.png',
    roles: roles(roleIds),
  });

/** An old member that wasn't cached: no nickname or roles to compare. */
const partialMember = () =>
  fake<PartialGuildMember>({ id: '42', partial: true, roles: roles([]) });

const descriptions = () =>
  (log as jest.Mock).mock.calls.map(([props]) => props.description);

const SUB_ROLE = CONFIG.ROLES.SUBSCRIBER.DISCORD;

describe('onGuildMemberUpdate', () => {
  beforeEach(() => jest.clearAllMocks());

  it('logs nickname changes', async () => {
    await onGuildMemberUpdate(
      member({ nickname: 'Owl' }),
      member({ nickname: 'Hoot' }),
    );

    expect(descriptions()).toEqual([
      'owlfan changed their nickname from Owl to Hoot.',
    ]);
    expect(setDiscordAccount).toHaveBeenCalledWith('42', { name: 'Hoot' });
    expect(setSubscriber).not.toHaveBeenCalled();
  });

  it('shows (none) when a nickname is added or cleared', async () => {
    await onGuildMemberUpdate(member(), member({ nickname: 'Hoot' }));

    expect(descriptions()).toEqual([
      'owlfan changed their nickname from (none) to Hoot.',
    ]);
  });

  it('saves the display name when the nickname is cleared', async () => {
    await onGuildMemberUpdate(member({ nickname: 'Hoot' }), member());

    expect(setDiscordAccount).toHaveBeenCalledWith('42', { name: 'Owl Fan' });
  });

  it('logs a gained subscriber role and saves it, creating the user if needed', async () => {
    const newMember = member({ roleIds: [SUB_ROLE] });

    await onGuildMemberUpdate(member(), newMember);

    expect(descriptions()).toEqual(['owlfan has gained the subscriber role.']);
    expect(findOrCreateMemberUser).toHaveBeenCalledWith(
      newMember.user,
      newMember,
    );
    expect(setSubscriber).not.toHaveBeenCalled();
  });

  it('logs and saves a lost subscriber role without creating a user', async () => {
    await onGuildMemberUpdate(member({ roleIds: [SUB_ROLE] }), member());

    expect(descriptions()).toEqual(['owlfan has lost the subscriber role.']);
    expect(findOrCreateMemberUser).not.toHaveBeenCalled();
    expect(setSubscriber).toHaveBeenCalledWith({ discord_id: '42' }, false);
  });

  it('does not log when the old member was not cached, but still saves', async () => {
    await onGuildMemberUpdate(
      partialMember(),
      member({ nickname: 'Hoot', roleIds: [SUB_ROLE] }),
    );

    expect(log).not.toHaveBeenCalled();
    expect(findOrCreateMemberUser).toHaveBeenCalled();
  });

  it('does nothing when neither changed', async () => {
    await onGuildMemberUpdate(
      member({ nickname: 'Owl' }),
      member({ nickname: 'Owl' }),
    );

    expect(log).not.toHaveBeenCalled();
    expect(findOrCreateMemberUser).not.toHaveBeenCalled();
    expect(setSubscriber).not.toHaveBeenCalled();
  });
});
