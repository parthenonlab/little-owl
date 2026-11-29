import { ChatInputCommandInteraction, SlashCommandBuilder } from 'discord.js';

import { UserDocument } from '@parthenonlab/models';

import { COPY, ECONOMY, EMOJIS } from '@/constants';

import {
  formatNumberToCode,
  getCurrency,
  getWager,
  isNumber,
  weightedRandom,
} from '@/lib/utils';

import { updateActivity } from '@/services/activity';
import { updateGambleStats } from '@/services/stats';
import { incDiscordUser, spendDiscordUserCash } from '@/services/user';

import { reply } from '../helpers';

const TEXT = {
  DESCRIPTION: `Play your ${COPY.CURRENCY.PLURAL} for a chance to double it`,
  OPTIONS: {
    AMOUNT: {
      NAME: 'amount',
      DESCRIPTION: 'Enter a specific amount, "all" or "half"',
    },
  },
};

export const Gamble = {
  data: new SlashCommandBuilder()
    .setName(COPY.COMMAND_NAMES.GAMBLE)
    .setDescription(TEXT.DESCRIPTION)
    .addStringOption(option =>
      option
        .setName(TEXT.OPTIONS.AMOUNT.NAME)
        .setDescription(TEXT.OPTIONS.AMOUNT.DESCRIPTION)
        .setRequired(true),
    ),
  feature: 'gamble' as const,
  execute: async (
    interaction: ChatInputCommandInteraction,
    user: UserDocument,
  ) => {
    const replies = {
      invalidInput: 'Enter a specific amount, "all", or "half".',
      invalidNegative: `You should gamble at least 1 ${COPY.CURRENCY.SINGLE}.`,
      lostAll: `You lost all of your ${COPY.CURRENCY.PLURAL}. ${EMOJIS.GAMBLE.LOST}`,
      noPoints: `You have no ${COPY.CURRENCY.SINGLE} to gamble. ${EMOJIS.GAMBLE.INVALID}`,
      notEnough: `You don't have enough ${COPY.CURRENCY.PLURAL} to gamble. ${EMOJIS.GAMBLE.INVALID}`,
    };

    if (user.cash < 1) {
      reply({
        content: replies.noPoints,
        ephemeral: true,
        interaction: interaction,
      });
      return;
    }

    const arg = interaction.options.get(TEXT.OPTIONS.AMOUNT.NAME)?.value;
    const input = typeof arg === 'string' ? arg : '';

    if (!isNumber(input) && input !== 'all' && input !== 'half') {
      reply({
        content: replies.invalidInput,
        ephemeral: true,
        interaction: interaction,
      });
      return;
    }

    const wager = getWager(input, parseInt(input, 10), user.cash);

    if (wager < 1) {
      reply({
        content: replies.invalidNegative,
        ephemeral: true,
        interaction: interaction,
      });
      return;
    }

    // Take the wager first, so two gambles at once can't spend the same silver
    const staked = await spendDiscordUserCash(interaction.user.id, wager);

    if (!staked) {
      reply({
        content: replies.notEnough,
        ephemeral: true,
        interaction: interaction,
      });
      return;
    }

    const probability = {
      win: ECONOMY.GAMBLE.WIN_PERCENT / 100,
      loss: 1 - ECONOMY.GAMBLE.WIN_PERCENT / 100,
    };

    const won = weightedRandom(probability) === 'win';
    const updated = won
      ? await incDiscordUser(interaction.user.id, 'cash', wager * 2)
      : staked;

    if (!updated) {
      reply({
        content: COPY.ERROR.GENERIC,
        ephemeral: true,
        interaction: interaction,
      });
      return;
    }

    const newBalance = updated.cash;

    if (won) {
      reply({
        content: `You won ${formatNumberToCode(wager)} ${getCurrency(wager)}! ${
          EMOJIS.GAMBLE.WIN
        } Current balance: ${formatNumberToCode(newBalance)} ${EMOJIS.CURRENCY}`,

        interaction: interaction,
      });
    } else if (newBalance === 0) {
      reply({
        content: replies.lostAll,

        interaction: interaction,
      });
    } else {
      reply({
        content: `You lost ${formatNumberToCode(wager)} ${getCurrency(wager)}. ${
          EMOJIS.GAMBLE.LOST
        } Current balance: ${formatNumberToCode(newBalance)} ${EMOJIS.CURRENCY}`,

        interaction: interaction,
      });
    }

    await updateGambleStats(interaction.user.id, { won, wager });
    await updateActivity(interaction.user.id, {
      $set: { 'gamble.last_used': new Date() },
    });
  },
  getName: (): string => {
    return COPY.COMMAND_NAMES.GAMBLE;
  },
};
