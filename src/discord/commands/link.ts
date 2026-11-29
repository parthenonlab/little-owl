import {
  ChatInputCommandInteraction,
  MessageFlags,
  SlashCommandBuilder,
  SlashCommandStringOption,
} from 'discord.js';

import { UserDocument } from '@parthenonlab/models';

import { COPY, URLS } from '@/constants';
import { deleteUser, getUser, setDiscordUser } from '@/services/user';

import { log, reply } from '../helpers';

const TEXT = {
  NAME: 'link',
  DESCRIPTION: `Link your Twitch account to merge your ${COPY.CURRENCY.PLURAL}!`,
  OPTIONS: {
    CODE: { NAME: 'code', DESCRIPTION: 'Enter the account link code' },
  },
  RESPONSES: {
    INVALID: `Invalid code. Login at ${URLS.HOME} via Twitch to get the right code.`,
    LINKED_TWITCH:
      'This Twitch account is already linked with another Discord account.',
    LINKED_DISCORD:
      'Your account is already linked with another Twitch account.',
    SUCCESS: 'Success! Your accounts are now linked.',
  },
};

export const AccountLink = {
  data: new SlashCommandBuilder()
    .setName(TEXT.NAME)
    .setDescription(TEXT.DESCRIPTION)
    .addStringOption((option: SlashCommandStringOption) =>
      option
        .setName(TEXT.OPTIONS.CODE.NAME)
        .setDescription(TEXT.OPTIONS.CODE.DESCRIPTION)
        .setRequired(true),
    ),
  feature: 'link' as const,
  execute: async (
    interaction: ChatInputCommandInteraction,
    user: UserDocument,
  ) => {
    const code = interaction.options.get(TEXT.OPTIONS.CODE.NAME)?.value;

    if (user.twitch_id) {
      reply({
        content: TEXT.RESPONSES.LINKED_DISCORD,
        ephemeral: true,
        interaction: interaction,
      });
      return;
    }

    const userId = code?.toString();
    const twitchUser = userId ? await getUser(userId) : null;

    if (!twitchUser) {
      await interaction.reply({
        content: TEXT.RESPONSES.INVALID,
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    if (twitchUser && twitchUser.discord_id) {
      await interaction.reply({
        content: TEXT.RESPONSES.LINKED_TWITCH,
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const merged = await setDiscordUser(interaction.user.id, {
      twitch_id: twitchUser.twitch_id,
      twitch_username: twitchUser.twitch_username,
      cash: user.cash + twitchUser.cash,
      sub_months: Math.max(user.sub_months, twitchUser.sub_months),
    });

    // Keep the Twitch record if the merge failed, so nothing is lost
    if (!merged) {
      await interaction.reply({
        content: COPY.ERROR.GENERIC,
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    await deleteUser(twitchUser.user_id);

    await interaction.reply({
      content: TEXT.RESPONSES.SUCCESS,
      flags: MessageFlags.Ephemeral,
    });

    log({
      type: 'accounts',
      description: `${user.discord_username} aka ${user.discord_name} has linked their Twitch account: ${twitchUser.twitch_username}`,
    });
  },
  getName: (): string => {
    return TEXT.NAME;
  },
};
