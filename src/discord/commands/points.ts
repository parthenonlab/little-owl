import { ChatInputCommandInteraction, SlashCommandBuilder } from 'discord.js';

import { User } from '@parthenonlab/types';

import { COPY, EMOJIS } from '@/constants';
import { formatNumberToCode } from '@/lib/utils';

import { reply } from '../helpers';

const TEXT = {
  DESCRIPTION: `Display the amount of ${COPY.CURRENCY.PLURAL} you have`,
};

/** `/points`: show the user's silver balance. */
export const Points = {
  data: new SlashCommandBuilder()
    .setName(COPY.COMMAND_NAMES.POINTS)
    .setDescription(TEXT.DESCRIPTION),
  feature: 'points' as const,
  execute: async (interaction: ChatInputCommandInteraction, user: User) => {
    await reply({
      content: `Your current balance is: ${formatNumberToCode(user.cash)} ${EMOJIS.CURRENCY}`,
      interaction,
    });
  },
  getName: (): string => COPY.COMMAND_NAMES.POINTS,
};
