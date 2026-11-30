jest.mock('@parthenonlab/services', () => ({
  findOrCreateDiscordUser: jest.fn(),
}));

import { User } from 'discord.js';

import { findOrCreateDiscordUser } from '@parthenonlab/services';

import { CONFIG } from '@/constants';
import { findOrCreateMemberUser } from '@/discord/helpers/findOrCreateMemberUser';

import { fake, guildMember } from '../../fixtures';

const user = fake<User>({
  id: '42',
  username: 'owlfan',
  displayName: 'Owl Fan',
});

const ACCOUNT = { id: '42', username: 'owlfan', name: 'Owl Fan' };
const SUB_ROLE = CONFIG.ROLES.SUBSCRIBER.DISCORD;

describe('findOrCreateMemberUser', () => {
  beforeEach(() => jest.clearAllMocks());

  it('saves a subscriber from their roles', async () => {
    await findOrCreateMemberUser(user, guildMember({ roleIds: [SUB_ROLE] }));

    expect(findOrCreateDiscordUser).toHaveBeenCalledWith(ACCOUNT, {
      subscriber: true,
    });
  });

  it('saves a non-subscriber from their roles', async () => {
    await findOrCreateMemberUser(user, guildMember());

    expect(findOrCreateDiscordUser).toHaveBeenCalledWith(ACCOUNT, {
      subscriber: false,
    });
  });

  it('keeps the stored subscriber value without a cached member to check', async () => {
    await findOrCreateMemberUser(user, { nick: 'Hoot' });
    await findOrCreateMemberUser(user);

    expect(findOrCreateDiscordUser).toHaveBeenNthCalledWith(
      1,
      { ...ACCOUNT, name: 'Hoot' },
      {},
    );
    expect(findOrCreateDiscordUser).toHaveBeenNthCalledWith(2, ACCOUNT, {});
  });
});
