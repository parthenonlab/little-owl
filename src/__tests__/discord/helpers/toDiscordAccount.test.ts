import { User } from 'discord.js';

import { toDiscordAccount } from '@/discord/helpers/toDiscordAccount';

import { fake, guildMember } from '../../fixtures';

const user = fake<User>({
  id: '42',
  username: 'owlfan',
  displayName: 'Owl Fan',
});

const cachedMember = (displayName: string) => guildMember({ displayName });

describe('toDiscordAccount', () => {
  it("uses the user's display name without a member", () => {
    expect(toDiscordAccount(user)).toEqual({
      id: '42',
      username: 'owlfan',
      name: 'Owl Fan',
    });
    expect(toDiscordAccount(user, null).name).toBe('Owl Fan');
  });

  it("uses a cached member's display name, which includes the server nickname", () => {
    expect(toDiscordAccount(user, cachedMember('Hoot')).name).toBe('Hoot');
  });

  it("uses an uncached member's nickname, falling back to the display name", () => {
    expect(toDiscordAccount(user, { nick: 'Hoot' }).name).toBe('Hoot');
    expect(toDiscordAccount(user, { nick: null }).name).toBe('Owl Fan');
  });
});
