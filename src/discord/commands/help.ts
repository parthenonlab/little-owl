import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChatInputCommandInteraction,
  SlashCommandBuilder,
} from 'discord.js';

import { URLS } from '@/constants';
import { logger } from '@/lib/logger';

const TEXT = {
  NAME: 'help',
  DESCRIPTION: 'Display official links for commands and FAQ',
};

export const Help = {
  data: new SlashCommandBuilder()
    .setName(TEXT.NAME)
    .setDescription(TEXT.DESCRIPTION),
  feature: 'help' as const,
  execute: async (interaction: ChatInputCommandInteraction) => {
    const row = new ActionRowBuilder<ButtonBuilder>()
      .addComponents(
        new ButtonBuilder()
          .setEmoji('📚')
          .setLabel('Commands')
          .setStyle(ButtonStyle.Link)
          .setURL(URLS.COMMANDS),
      )
      .addComponents(
        new ButtonBuilder()
          .setEmoji('📜')
          .setLabel('FAQ')
          .setStyle(ButtonStyle.Link)
          .setURL(URLS.FAQ),
      );

    try {
      await interaction.reply({ components: [row] });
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
