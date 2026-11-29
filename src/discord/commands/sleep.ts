import { ChatInputCommandInteraction, SlashCommandBuilder } from 'discord.js';

import { sleepTime } from '@/lib/config';

import { reply } from '../helpers';

const TEXT = {
  NAME: 'sleep',
  DESCRIPTION: 'Sleep time for Little Owl',
};

export const Sleep = {
  data: new SlashCommandBuilder()
    .setName(TEXT.NAME)
    .setDescription(TEXT.DESCRIPTION),
  execute: async (interaction: ChatInputCommandInteraction) => {
    reply({
      content: '🦉 Little Owl: Good night!',

      interaction: interaction,
    });

    sleepTime();
  },
  getName: (): string => {
    return TEXT.NAME;
  },
};
