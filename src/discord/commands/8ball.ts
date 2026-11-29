import {
  ChatInputCommandInteraction,
  SlashCommandBuilder,
  SlashCommandStringOption,
} from 'discord.js';

import { COPY } from '@/constants';

import { reply } from '../helpers';

export const EightBall = {
  data: new SlashCommandBuilder()
    .setName(COPY.EIGHTBALL.NAME)
    .setDescription(COPY.EIGHTBALL.DESCRIPTION)
    .addStringOption((option: SlashCommandStringOption) =>
      option
        .setName(COPY.EIGHTBALL.OPTION_NAME)
        .setDescription(COPY.EIGHTBALL.OPTION_DESCRIPTION)
        .setRequired(true),
    ),
  feature: '8ball' as const,
  execute: async (interaction: ChatInputCommandInteraction) => {
    const randomNum = Math.floor(
      Math.random() * COPY.EIGHTBALL.RESPONSES.length,
    );

    const answer = COPY.EIGHTBALL.RESPONSES[randomNum];

    reply({
      content: `:8ball: says.. ${answer}`,

      interaction: interaction,
    });
  },
  getName: (): string => {
    return COPY.EIGHTBALL.NAME;
  },
};
