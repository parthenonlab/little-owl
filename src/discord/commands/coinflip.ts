import { ChatInputCommandInteraction, SlashCommandBuilder } from 'discord.js';

import { EMOJIS } from '@/constants';
import { weightedRandom } from '@/lib/utils';

import { reply } from '../helpers';

const TEXT = {
  NAME: 'coinflip',
  DESCRIPTION: 'Flip a coin!',
};

/** `/coinflip`: flip a coin, heads or tails. */
export const CoinFlip = {
  data: new SlashCommandBuilder()
    .setName(TEXT.NAME)
    .setDescription(TEXT.DESCRIPTION),
  feature: 'coinflip' as const,
  execute: async (interaction: ChatInputCommandInteraction) => {
    const probability = { Heads: 0.5, Tails: 0.5 };
    const result = weightedRandom(probability);

    let currencyEmoji = EMOJIS.CURRENCY_TAILS;
    if (result === 'Heads') currencyEmoji = EMOJIS.CURRENCY;

    await reply({
      content: `You got... ${result}! ${currencyEmoji}`,
      interaction,
    });
  },
  getName: (): string => TEXT.NAME,
};
