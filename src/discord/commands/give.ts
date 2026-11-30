import {
  ChatInputCommandInteraction,
  SlashCommandBuilder,
  User as DiscordUser,
} from 'discord.js';

import { transferCash } from '@parthenonlab/services';
import { User } from '@parthenonlab/types';

import { COPY, EMOJIS } from '@/constants';
import { formatNumberToCode, getCurrency } from '@/lib/utils';

import { reply, replyEphemeral } from '../helpers';

const TEXT = {
  DESCRIPTION: `Give ${COPY.CURRENCY.PLURAL} to another user`,
  OPTIONS: {
    USER: { NAME: 'user', DESCRIPTION: 'Enter recipient username' },
    AMOUNT: { NAME: 'amount', DESCRIPTION: 'Enter a specific amount to give' },
  },
  TOO_LOW: `You should give at least 1 ${COPY.CURRENCY.SINGLE}.`,
  SELF: `You can't give yourself ${COPY.CURRENCY.PLURAL}. ${EMOJIS.GIVE.INVALID}`,
  NO_CASH: `Sorry, you have no ${COPY.CURRENCY.SINGLE} to give. ${EMOJIS.GIVE.INVALID}`,
  NOT_ENOUGH: `Sorry, you don't have enough ${COPY.CURRENCY.PLURAL} to give. ${EMOJIS.GIVE.INVALID}`,
  SUCCESS: (name: string, amount: number, balance: number) =>
    `You gave ${name} ${formatNumberToCode(amount)} ${getCurrency(amount)}. Your new balance: ${formatNumberToCode(balance)} ${EMOJIS.CURRENCY}`,
};

/** `/give`: transfer silver from the user to another member. */
export const Give = {
  data: new SlashCommandBuilder()
    .setName(COPY.COMMAND_NAMES.GIVE)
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
  feature: 'give' as const,
  execute: async (
    interaction: ChatInputCommandInteraction,
    user: User,
    recipient: DiscordUser,
  ) => {
    const amount =
      Number(interaction.options.get(TEXT.OPTIONS.AMOUNT.NAME)?.value) || 0;

    if (user.cash < 1) {
      await replyEphemeral(interaction, TEXT.NO_CASH);
      return;
    }

    if (amount < 1) {
      await replyEphemeral(interaction, TEXT.TOO_LOW);
      return;
    }

    if (user.cash < amount) {
      await replyEphemeral(interaction, TEXT.NOT_ENOUGH);
      return;
    }

    if (interaction.user.id === recipient.id) {
      await replyEphemeral(interaction, TEXT.SELF);
      return;
    }

    // One transaction, so two gives at once can't spend the same silver
    const result = await transferCash(
      { discord_id: interaction.user.id },
      { discord_id: recipient.id },
      amount,
    );

    if (result.status === 'insufficient_cash') {
      await replyEphemeral(interaction, TEXT.NOT_ENOUGH);
      return;
    }

    if (result.status === 'recipient_not_found') {
      await replyEphemeral(interaction, COPY.ERROR.GENERIC);
      return;
    }

    await reply({
      content: TEXT.SUCCESS(recipient.displayName, amount, result.from.cash),
      interaction,
    });
  },
  getName: (): string => COPY.COMMAND_NAMES.GIVE,
};
