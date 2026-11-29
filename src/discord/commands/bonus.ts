import {
  ChatInputCommandInteraction,
  SlashCommandBuilder,
  User,
} from 'discord.js';

import { COPY, EMOJIS } from '@/constants';
import { formatNumberToCode } from '@/lib/utils';
import { incDiscordUser } from '@/services/user';

import { reply } from '../helpers';

const TEXT = {
  DESCRIPTION: `[Admin] Bonus reward ${COPY.CURRENCY.PLURAL} to a user`,
  OPTIONS: {
    USER: { NAME: 'user', DESCRIPTION: '[Admin] Enter recipient username' },
    AMOUNT: {
      NAME: 'amount',
      DESCRIPTION: '[Admin] Enter a specific amount to give',
    },
  },
};

export const Bonus = {
  data: new SlashCommandBuilder()
    .setName(COPY.COMMAND_NAMES.BONUS)
    .setDescription(TEXT.DESCRIPTION)
    .addUserOption(option =>
      option
        .setName(TEXT.OPTIONS.USER.NAME)
        .setDescription(TEXT.OPTIONS.USER.DESCRIPTION)
        .setRequired(true),
    )
    .addIntegerOption(option =>
      option
        .setName(TEXT.OPTIONS.AMOUNT.NAME)
        .setDescription(TEXT.OPTIONS.AMOUNT.DESCRIPTION)
        .setMinValue(1)
        .setRequired(true),
    ),
  feature: 'bonus' as const,
  execute: async (
    interaction: ChatInputCommandInteraction,
    recipient: User,
  ) => {
    const amount =
      Number(interaction.options.get(TEXT.OPTIONS.AMOUNT.NAME)?.value) || 0;

    const replies = {
      invalidAdmin: 'This is an admin-only command.',
      invalidNegative: `You should reward at least 1 ${COPY.CURRENCY.SINGLE}.`,
      success: `${recipient.displayName} has received ${formatNumberToCode(amount)} ${EMOJIS.CURRENCY}`,
    };

    if (interaction.user.id !== interaction.guild?.ownerId) {
      reply({
        content: replies.invalidAdmin,
        ephemeral: true,
        interaction: interaction,
      });
      return;
    }

    if (amount < 1) {
      reply({
        content: replies.invalidNegative,
        ephemeral: true,
        interaction: interaction,
      });
      return;
    }

    await incDiscordUser(recipient.id, 'cash', amount);

    reply({
      content: replies.success,

      interaction: interaction,
    });
  },
  getName: (): string => {
    return COPY.COMMAND_NAMES.BONUS;
  },
};
