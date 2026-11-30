import { ChatInputCommandInteraction, SlashCommandBuilder } from 'discord.js';

import { incCash, recordGamble, setLastUsed } from '@parthenonlab/services';
import { User } from '@parthenonlab/types';

import { COPY, EMOJIS } from '@/constants';
import { logger } from '@/lib/logger';

import {
  formatNumberToCode,
  getCurrency,
  parseWager,
  rollGamble,
} from '@/lib/utils';

import { reply, replyEphemeral } from '../helpers';

const TEXT = {
  DESCRIPTION: `Play your ${COPY.CURRENCY.PLURAL} for a chance to double it`,
  OPTIONS: {
    AMOUNT: {
      NAME: 'amount',
      DESCRIPTION: 'Enter a specific amount, "all" or "half"',
    },
  },
  INVALID_INPUT: 'Enter a specific amount, "all", or "half".',
  TOO_LOW: `You should gamble at least 1 ${COPY.CURRENCY.SINGLE}.`,
  NO_CASH: `You have no ${COPY.CURRENCY.SINGLE} to gamble. ${EMOJIS.GAMBLE.INVALID}`,
  NOT_ENOUGH: `You don't have enough ${COPY.CURRENCY.PLURAL} to gamble. ${EMOJIS.GAMBLE.INVALID}`,
  LOST_ALL: `You lost all of your ${COPY.CURRENCY.PLURAL}. ${EMOJIS.GAMBLE.LOST}`,
  WON: (wager: number, balance: number) =>
    `You won ${formatNumberToCode(wager)} ${getCurrency(wager)}! ${EMOJIS.GAMBLE.WIN} Current balance: ${formatNumberToCode(balance)} ${EMOJIS.CURRENCY}`,
  LOST: (wager: number, balance: number) =>
    `You lost ${formatNumberToCode(wager)} ${getCurrency(wager)}. ${EMOJIS.GAMBLE.LOST} Current balance: ${formatNumberToCode(balance)} ${EMOJIS.CURRENCY}`,
};

/** `/gamble`: wager silver (an amount, "all" or "half") for a chance to double it. */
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
  execute: async (interaction: ChatInputCommandInteraction, user: User) => {
    if (user.cash < 1) {
      await replyEphemeral(interaction, TEXT.NO_CASH);
      return;
    }

    const arg = interaction.options.get(TEXT.OPTIONS.AMOUNT.NAME)?.value;
    const wager = parseWager(typeof arg === 'string' ? arg : '', user.cash);

    if (wager === null) {
      await replyEphemeral(interaction, TEXT.INVALID_INPUT);
      return;
    }

    if (wager < 1) {
      await replyEphemeral(interaction, TEXT.TOO_LOW);
      return;
    }

    // Take the wager first, so two gambles at once can't spend the same silver
    const staked = await incCash({ discord_id: interaction.user.id }, -wager);

    if (!staked) {
      await replyEphemeral(interaction, TEXT.NOT_ENOUGH);
      return;
    }

    const won = rollGamble();
    const updated = won
      ? await incCash({ discord_id: interaction.user.id }, wager * 2)
      : staked;

    if (!updated) {
      await replyEphemeral(interaction, COPY.ERROR.GENERIC);
      return;
    }

    const newBalance = updated.cash;

    const content = won
      ? TEXT.WON(wager, newBalance)
      : newBalance === 0
        ? TEXT.LOST_ALL
        : TEXT.LOST(wager, newBalance);

    await reply({ content, interaction });

    // The result is already shown; an error reply would look like the gamble failed
    try {
      await recordGamble(interaction.user.id, { won, wager });
      await setLastUsed(interaction.user.id, 'gamble');
    } catch (error) {
      logger.error(
        {
          err: error,
          command: COPY.COMMAND_NAMES.GAMBLE,
          discordId: interaction.user.id,
        },
        'Failed to save gamble stats',
      );
    }
  },
  getName: (): string => COPY.COMMAND_NAMES.GAMBLE,
};
