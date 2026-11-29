jest.mock('@/discord/helpers', () => ({ log: jest.fn(), reply: jest.fn() }));
jest.mock('@/services/user', () => ({
  deleteUser: jest.fn(),
  getUser: jest.fn(),
  setDiscordUser: jest.fn(),
}));

import { ChatInputCommandInteraction, MessageFlags } from 'discord.js';

import { UserDocument } from '@parthenonlab/models';

import { COPY } from '@/constants';
import { AccountLink } from '@/discord/commands/link';
import { log } from '@/discord/helpers';
import { deleteUser, getUser, setDiscordUser } from '@/services/user';

import { fake } from '../../fixtures';

const makeInteraction = () =>
  fake<ChatInputCommandInteraction>({
    user: { id: '42' } as ChatInputCommandInteraction['user'],
    options: {
      get: () => ({ value: 'twitch-user-id' }),
    } as unknown as ChatInputCommandInteraction['options'],
    reply: jest.fn(),
  });

const discordUser = fake<UserDocument>({
  discord_id: '42',
  discord_username: 'athena',
  discord_name: 'Athena',
  twitch_id: null,
  cash: 100,
  sub_months: 0,
});

const twitchUser = fake<UserDocument>({
  user_id: 'twitch-user-id',
  discord_id: null,
  twitch_id: '143',
  twitch_username: 'athenaus',
  cash: 250,
  sub_months: 12,
});

describe('AccountLink', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (getUser as jest.Mock).mockResolvedValue(twitchUser);
  });

  it('merges silver and sub months, then deletes the Twitch record', async () => {
    (setDiscordUser as jest.Mock).mockResolvedValue({});
    const interaction = makeInteraction();

    await AccountLink.execute(interaction, discordUser);

    expect(setDiscordUser).toHaveBeenCalledWith('42', {
      twitch_id: '143',
      twitch_username: 'athenaus',
      cash: 350,
      sub_months: 12,
    });
    expect(deleteUser).toHaveBeenCalledWith('twitch-user-id');
    expect(log).toHaveBeenCalled();
  });

  it('keeps the Twitch record when the merge fails', async () => {
    (setDiscordUser as jest.Mock).mockResolvedValue(null);
    const interaction = makeInteraction();

    await AccountLink.execute(interaction, discordUser);

    expect(deleteUser).not.toHaveBeenCalled();
    expect(log).not.toHaveBeenCalled();
    expect(interaction.reply).toHaveBeenCalledWith({
      content: COPY.ERROR.GENERIC,
      flags: MessageFlags.Ephemeral,
    });
  });
});
