import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChatInputCommandInteraction,
  SlashCommandBuilder,
} from 'discord.js';

import { EMOJIS, URLS } from '@/constants';
import { logger } from '@/lib/logger';

const TEXT = {
  NAME: 'pokedex',
  DESCRIPTION: 'View your Pokédex on Parthenon!',
};

export const Pokedex = {
  data: new SlashCommandBuilder()
    .setName(TEXT.NAME)
    .setDescription(TEXT.DESCRIPTION),
  feature: 'pokedex' as const,
  execute: async (interaction: ChatInputCommandInteraction) => {
    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setEmoji(EMOJIS.POKEMON.POKEBALL)
        .setLabel('Pokédex')
        .setStyle(ButtonStyle.Link)
        .setURL(URLS.POKEDEX),
      new ButtonBuilder()
        .setEmoji(EMOJIS.POKEMON.POKEBALL)
        .setLabel('PC Box')
        .setStyle(ButtonStyle.Link)
        .setURL(URLS.PCBOX),
    );

    try {
      await interaction.reply({ components: [row] });
    } catch (error) {
      logger.error(
        {
          err: error,
          command: TEXT.NAME,
          discordId: interaction.user.id,
        },
        'Failed to reply to command',
      );
    }
  },
  getName: (): string => {
    return TEXT.NAME;
  },
};
