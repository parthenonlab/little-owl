import {
  ColorResolvable,
  ChatInputCommandInteraction,
  EmbedBuilder,
  SlashCommandBuilder,
  User,
} from 'discord.js';

import { COLORS, COPY, EMOJIS } from '@/constants';
import { logger } from '@/lib/logger';
import { getActivity, updateActivity } from '@/services/activity';
import { incDiscordUser } from '@/services/user';

import { reply } from '../helpers';

const TEXT = {
  NAME: 'star',
  DESCRIPTION: 'Give a star as a form of endorsement',
  OPTIONS: { USER: { NAME: 'user', DESCRIPTION: 'Enter recipient username' } },
};

export const Star = {
  data: new SlashCommandBuilder()
    .setName(TEXT.NAME)
    .setDescription(TEXT.DESCRIPTION)
    .addUserOption(option =>
      option
        .setName(TEXT.OPTIONS.USER.NAME)
        .setDescription(TEXT.OPTIONS.USER.DESCRIPTION)
        .setRequired(true),
    ),
  feature: 'star' as const,
  execute: async (
    interaction: ChatInputCommandInteraction,
    recipient: User,
  ) => {
    const replies = {
      error: COPY.ERROR.GENERIC,
      invalidMax: `You can only give one star per day. ${EMOJIS.STAR.INVALID}`,
      invalidSelf: `You can't give yourself a star. ${EMOJIS.STAR.INVALID}`,
    };

    if (interaction.user.id === recipient.id) {
      reply({
        content: replies.invalidSelf,
        ephemeral: true,
        interaction: interaction,
      });
      return;
    }

    const starActivity = await getActivity(interaction.user.id, 'star');

    const now = new Date();
    const lastUsed = starActivity?.last_used;

    const usedToday =
      lastUsed !== null &&
      lastUsed !== undefined &&
      lastUsed.getFullYear() === now.getFullYear() &&
      lastUsed.getMonth() === now.getMonth() &&
      lastUsed.getDate() === now.getDate();

    if (usedToday) {
      reply({
        content: replies.invalidMax,
        ephemeral: true,
        interaction: interaction,
      });
      return;
    }

    const [updatedActivity] = await Promise.all([
      updateActivity(interaction.user.id, {
        $inc: { 'star.total_given': 1 },
        $set: { 'star.last_used': now },
      }),
      incDiscordUser(recipient.id, 'stars', 1),
    ]);

    if (!updatedActivity) {
      reply({
        content: replies.error,
        ephemeral: true,
        interaction: interaction,
      });
      return;
    }

    const botEmbed = new EmbedBuilder()
      .setColor(COLORS.YELLOW as ColorResolvable)
      .setTitle(
        `${recipient.displayName} got a star from ${interaction.user.displayName}!`,
      )
      .setDescription(
        `Endorse a community member by giving them a star! ${EMOJIS.STAR.EMBED}`,
      );

    try {
      await interaction.reply({ embeds: [botEmbed] });
    } catch (error) {
      logger.error(
        { err: error, command: TEXT.NAME, discordId: interaction.user.id },
        'Failed to reply to command',
      );
    }
  },
  getName: (): string => {
    return TEXT.NAME;
  },
};
