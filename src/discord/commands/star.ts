import {
  ColorResolvable,
  ChatInputCommandInteraction,
  EmbedBuilder,
  SlashCommandBuilder,
  User,
} from 'discord.js';

import { COLORS, COPY, EMOJIS } from '@/constants';
import { logger } from '@/lib/logger';
import { getActivity, startCooldown } from '@/services/activity';
import { incDiscordUser } from '@/services/user';

import { reply } from '../helpers';

/** How long a user waits between stars. */
const COOLDOWN_MS = 24 * 60 * 60 * 1000;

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

    const now = new Date();

    // Checks and starts the cooldown in one update, so two stars at once can't both pass
    const started = await startCooldown(
      interaction.user.id,
      'star',
      COOLDOWN_MS,
      now,
      { 'star.total_given': 1 },
    );

    if (!started) {
      const lastUsed = (await getActivity(interaction.user.id, 'star'))
        ?.last_used;

      if (lastUsed && now.getTime() - lastUsed.getTime() < COOLDOWN_MS) {
        const nextStar = new Date(lastUsed.getTime() + COOLDOWN_MS);
        reply({
          content: `You already gave a star today. Next star available <t:${Math.floor(nextStar.getTime() / 1000)}:R>. ${EMOJIS.STAR.INVALID}`,
          ephemeral: true,
          interaction: interaction,
        });
        return;
      }

      reply({
        content: replies.error,
        ephemeral: true,
        interaction: interaction,
      });
      return;
    }

    await incDiscordUser(recipient.id, 'stars', 1);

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
