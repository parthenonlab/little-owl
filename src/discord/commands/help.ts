import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChatInputCommandInteraction,
  SlashCommandBuilder,
} from 'discord.js';

import { URLS } from '@/constants';

import { sendReply } from '../helpers';

const TEXT = {
  NAME: 'help',
  DESCRIPTION: 'Display official links for commands and FAQ',
};

/** `/help`: link to the commands list and FAQ on Parthenon. */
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

    await sendReply(interaction, { components: [row] });
  },
  getName: (): string => TEXT.NAME,
};
