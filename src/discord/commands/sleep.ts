import { ChatInputCommandInteraction, SlashCommandBuilder } from 'discord.js';

import { COPY } from '@/constants';
import { sleepTime } from '@/lib/config';

import { checkFeatureEnabled, reply } from '../helpers';

export const Sleep = {
  data: new SlashCommandBuilder()
    .setName(COPY.SLEEP.NAME)
    .setDescription(COPY.SLEEP.DESCRIPTION),
  execute: async (interaction: ChatInputCommandInteraction) => {
    if (!(await checkFeatureEnabled('SLEEP', interaction))) return;

    reply({
      content: '🦉 Little Owl: Good night!',

      interaction: interaction,
    });

    sleepTime();
  },
  getName: (): string => {
    return COPY.SLEEP.NAME;
  },
};
