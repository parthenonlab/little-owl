import {
  ChatInputCommandInteraction,
  SlashCommandBuilder,
  User,
} from 'discord.js';

import { UserDocument } from '@parthenonlab/models';

import { COPY, EMOJIS } from '@/constants';
import { formatNumberToCode, getCurrency } from '@/lib/utils';
import { incDiscordUser, spendDiscordUserCash } from '@/services/user';

import { reply } from '../helpers';

const TEXT = {
  DESCRIPTION: `Give ${COPY.CURRENCY.PLURAL} to another user`,
  OPTIONS: {
    USER: { NAME: 'user', DESCRIPTION: 'Enter recipient username' },
    AMOUNT: { NAME: 'amount', DESCRIPTION: 'Enter a specific amount to give' },
  },
};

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
    user: UserDocument,
    recipient: User,
  ) => {
    const amount =
      Number(interaction.options.get(TEXT.OPTIONS.AMOUNT.NAME)?.value) || 0;

    const replies = {
      invalidNegative: `You should give at least 1 ${COPY.CURRENCY.SINGLE}.`,
      invalidRecipient: `You can't give yourself ${COPY.CURRENCY.PLURAL}. ${EMOJIS.GIVE.INVALID}`,
      noPoints: `Sorry, you have no ${COPY.CURRENCY.SINGLE} to give. ${EMOJIS.GIVE.INVALID}`,
      notEnough: `Sorry, you don't have enough ${COPY.CURRENCY.PLURAL} to give. ${EMOJIS.GIVE.INVALID}`,
      success: `You gave ${recipient.displayName} ${formatNumberToCode(amount)} ${getCurrency(
        amount,
      )}.`,
    };

    if (user.cash < 1) {
      reply({
        content: replies.noPoints,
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

    if (user.cash < amount) {
      reply({
        content: replies.notEnough,
        ephemeral: true,
        interaction: interaction,
      });
      return;
    }

    if (user.discord_id === recipient.id) {
      reply({
        content: replies.invalidRecipient,
        ephemeral: true,
        interaction: interaction,
      });
      return;
    }

    // Take the silver first, so two gives at once can't spend the same silver
    const sender = await spendDiscordUserCash(interaction.user.id, amount);

    if (!sender) {
      reply({
        content: replies.notEnough,
        ephemeral: true,
        interaction: interaction,
      });
      return;
    }

    if (!(await incDiscordUser(recipient.id, 'cash', amount))) {
      await incDiscordUser(interaction.user.id, 'cash', amount);

      reply({
        content: COPY.ERROR.GENERIC,
        ephemeral: true,
        interaction: interaction,
      });
      return;
    }

    reply({
      content: `${replies.success} Your new balance: ${formatNumberToCode(sender.cash)} ${EMOJIS.CURRENCY}`,

      interaction: interaction,
    });
  },
  getName: (): string => {
    return COPY.COMMAND_NAMES.GIVE;
  },
};
