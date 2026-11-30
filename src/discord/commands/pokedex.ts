import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChatInputCommandInteraction,
  SlashCommandBuilder,
} from 'discord.js';

import { EMOJIS, URLS } from '@/constants';

import { sendReply } from '../helpers';

const TEXT = {
  NAME: 'pokedex',
  DESCRIPTION: 'View your Pokédex on Parthenon!',
};

/** `/pokedex`: link to the user's Pokédex and PC Box on Parthenon. */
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

    await sendReply(interaction, { components: [row] });
  },
  getName: (): string => TEXT.NAME,
};
