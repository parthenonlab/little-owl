import { ChatInputCommandInteraction, SlashCommandBuilder } from 'discord.js';

import { UserDocument } from '@parthenonlab/models';

import { COPY, EMOJIS } from '@/constants';
import { formatNumberToCode } from '@/lib/utils';

import { reply } from '../helpers';

const TEXT = {
  DESCRIPTION: `Display the amount of ${COPY.CURRENCY.PLURAL} you have`,
};

export const Points = {
  data: new SlashCommandBuilder()
    .setName(COPY.COMMAND_NAMES.POINTS)
    .setDescription(TEXT.DESCRIPTION),
  feature: 'points' as const,
  execute: async (
    interaction: ChatInputCommandInteraction,
    user: UserDocument,
  ) => {
    reply({
      content: `Your current balance is: ${formatNumberToCode(user.cash)} ${EMOJIS.CURRENCY}`,

      interaction: interaction,
    });
  },
  getName: (): string => {
    return COPY.COMMAND_NAMES.POINTS;
  },
};
