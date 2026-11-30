import {
  ChatInputCommandInteraction,
  SlashCommandBuilder,
  User,
} from 'discord.js';

import { incCash } from '@parthenonlab/services';

import { COPY, EMOJIS } from '@/constants';
import { formatNumberToCode } from '@/lib/utils';

import { reply, replyEphemeral } from '../helpers';

const TEXT = {
  DESCRIPTION: `[Admin] Bonus reward ${COPY.CURRENCY.PLURAL} to a user`,
  OPTIONS: {
    USER: { NAME: 'user', DESCRIPTION: '[Admin] Enter recipient username' },
    AMOUNT: {
      NAME: 'amount',
      DESCRIPTION: '[Admin] Enter a specific amount to give',
    },
  },
  ADMIN_ONLY: 'This is an admin-only command.',
  TOO_LOW: `You should reward at least 1 ${COPY.CURRENCY.SINGLE}.`,
  SUCCESS: (name: string, amount: number) =>
    `${name} has received ${formatNumberToCode(amount)} ${EMOJIS.CURRENCY}`,
};

/** `/bonus`: award silver to a member without taking it from anyone. Server owner only. */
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

    if (interaction.user.id !== interaction.guild?.ownerId) {
      await replyEphemeral(interaction, TEXT.ADMIN_ONLY);
      return;
    }

    if (amount < 1) {
      await replyEphemeral(interaction, TEXT.TOO_LOW);
      return;
    }

    await incCash({ discord_id: recipient.id }, amount);

    await reply({
      content: TEXT.SUCCESS(recipient.displayName, amount),
      interaction,
    });
  },
  getName: (): string => COPY.COMMAND_NAMES.BONUS,
};
