import { ChatInputCommandInteraction, SlashCommandBuilder } from 'discord.js';

import { sleepTime } from '@/lib/config';

import { reply } from '../helpers';

const TEXT = {
  NAME: 'sleep',
  DESCRIPTION: 'Sleep time for Little Owl',
};

/** `/sleep`: shut the bot down gracefully. Admin server only, always on. */
export const Sleep = {
  data: new SlashCommandBuilder()
    .setName(TEXT.NAME)
    .setDescription(TEXT.DESCRIPTION),
  execute: async (interaction: ChatInputCommandInteraction) => {
    await reply({ content: '🦉 Little Owl: Good night!', interaction });

    sleepTime();
  },
  getName: (): string => TEXT.NAME,
};
