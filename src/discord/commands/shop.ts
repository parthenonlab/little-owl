import {
  ActionRowBuilder,
  ButtonInteraction,
  ChatInputCommandInteraction,
  ColorResolvable,
  EmbedBuilder,
  ModalBuilder,
  ModalSubmitInteraction,
  SlashCommandBuilder,
  TextInputBuilder,
  TextInputStyle,
} from 'discord.js';

import {
  ASSET_URLS,
  formatNumberToString,
  getInventorySpace,
  POKEBALL_PRICES,
} from '@parthenonlab/core';

import {
  buyBalls,
  findOrCreateInventory,
  InventoryPurchaseResult,
} from '@parthenonlab/services';

import { User } from '@parthenonlab/types';

import { COLORS, COPY, IMAGES } from '@/constants';
import { POKEBALLS } from '@/constants/pokemon';
import { PokeballObject } from '@/interfaces/pokemon';
import { logger } from '@/lib/logger';
import { formatNumberToCode } from '@/lib/utils';
import { hasEncounter } from '@/state/encounters';

import {
  getShopStock,
  isShopOpen,
  releaseShopStock,
  reserveShopStock,
  updateShopStock,
} from '@/state/shop';

import { getShopActions, replyEphemeral, sendReply } from '../helpers';

const TEXT = {
  NAME: 'shop',
  DESCRIPTION: `Browse the shop and buy items with your ${COPY.CURRENCY.PLURAL}!`,
  CLOSED: 'The Poké Mart is closed right now. Please try again later.',
  INVALID_AMOUNT: 'Please enter a valid amount.',
  NOT_ENOUGH_CASH: (amount: number, label: string) =>
    `You don't have enough ${COPY.CURRENCY.PLURAL} to buy ${amount} ${label}.`,
  NOT_ENOUGH_SPACE: (amount: number, label: string) =>
    `You don't have enough inventory space to buy ${amount} ${label}.`,
  OUT_OF_STOCK: (stock: number, label: string) =>
    `Sorry, we only have ${stock} ${label} in stock.`,
};

const getNextDailyRestock = (): number => {
  const next = new Date();

  next.setDate(next.getDate() + 1);
  next.setHours(0, 0, 0, 0);

  return Math.floor(next.getTime() / 1000);
};

const getNextWeeklyRestock = (): number => {
  const next = new Date();
  const isSunday = next.getDay() === 0;
  const isBeforeNoon = next.getHours() < 12;

  const daysUntilSunday =
    isSunday && isBeforeNoon ? 0 : (7 - next.getDay()) % 7 || 7;

  next.setDate(next.getDate() + daysUntilSunday);
  next.setHours(12, 0, 0, 0);

  return Math.floor(next.getTime() / 1000);
};

const renderShop = async (
  user: User,
  availableSpace: number,
  discordId: string,
  avatarUrl: string,
) => {
  const shopIcon = `${ASSET_URLS.BASE}/inventory/pokemart.png`;
  const stock = getShopStock();

  const shopLines = POKEBALLS.map((ball: PokeballObject) => {
    const header = `${ball.emoji} ${ball.label.toUpperCase()}`;
    const description = `Stock: \`${stock[ball.type]}\` - Price: ${formatNumberToCode(POKEBALL_PRICES[ball.type])}`;
    return `${header}\n\u2003\u2002${description}`;
  }).join('\n\n');

  const nextDailyRestock = getNextDailyRestock();
  const nextWeeklyRestock = getNextWeeklyRestock();

  const restockLine = `Daily Restock: <t:${nextDailyRestock}:R> (Master Ball: <t:${nextWeeklyRestock}:R>)`;

  let row = null;

  if (availableSpace > 0) {
    row = getShopActions(stock, discordId, user.cash);
  }

  const botEmbed = new EmbedBuilder()
    .setColor(COLORS.POKEMON.RED as ColorResolvable)
    .setAuthor({
      name: 'Shopping...',
      iconURL: avatarUrl,
    })
    .setTitle('Welcome to the Poké Mart!')
    .setDescription(
      `Here are the items available for purchase:\n\n${shopLines}\n\n${restockLine}`,
    )
    .setThumbnail(shopIcon)
    .setFooter({
      text: `CASH BALANCE: ${formatNumberToString(user.cash)}  |  INVENTORY SPACE: ${availableSpace}`,
      iconURL: IMAGES.SILVER,
    });

  return { botEmbed, row };
};

/** `/shop`: the Poké Mart, where users buy balls from the shared stock with silver. */
export const Shop = {
  data: new SlashCommandBuilder()
    .setName(TEXT.NAME)
    .setDescription(TEXT.DESCRIPTION),
  feature: 'shop' as const,
  execute: async (interaction: ChatInputCommandInteraction, user: User) => {
    if (!isShopOpen()) {
      await replyEphemeral(interaction, TEXT.CLOSED);
      return;
    }

    if (hasEncounter(interaction.user.id)) {
      await replyEphemeral(interaction, COPY.ENCOUNTER_ACTIVE);
      return;
    }

    const inventory = await findOrCreateInventory(interaction.user.id);
    const availableSpace = getInventorySpace(inventory);

    const { botEmbed, row } = await renderShop(
      user,
      availableSpace,
      interaction.user.id,
      interaction.user.displayAvatarURL(),
    );

    await sendReply(interaction, {
      embeds: [botEmbed],
      components: row ? [row] : [],
    });
  },
  getName: (): string => TEXT.NAME,
  onBuyClick: async (
    interaction: ButtonInteraction,
    pokeball: PokeballObject,
  ) => {
    if (!isShopOpen()) {
      await replyEphemeral(interaction, TEXT.CLOSED);
      return;
    }

    const modal = new ModalBuilder({
      custom_id: `${interaction.user.id}:shop:${pokeball.type}:`,
      title: `Buy ${pokeball.label}`,
      components: [
        new ActionRowBuilder<TextInputBuilder>({
          components: [
            new TextInputBuilder({
              custom_id: 'amount',
              label: 'How many would you like to buy?',
              style: TextInputStyle.Short,
              placeholder: `Enter Amount (Stock: ${getShopStock()[pokeball.type]})`,
              min_length: 1,
              max_length: 7,
              required: true,
            }),
          ],
        }),
      ],
    });

    await interaction.showModal(modal);
  },
  onModalSubmit: async (
    interaction: ModalSubmitInteraction,
    user: User,
    pokeball: PokeballObject,
  ) => {
    if (!isShopOpen()) {
      await replyEphemeral(interaction, TEXT.CLOSED);
      return;
    }

    const raw = interaction.fields.getTextInputValue('amount');
    const amount = parseInt(raw);

    if (isNaN(amount) || amount <= 0) {
      await replyEphemeral(interaction, TEXT.INVALID_AMOUNT);
      return;
    }

    const inStock = getShopStock()[pokeball.type];

    if (amount > inStock) {
      await replyEphemeral(
        interaction,
        TEXT.OUT_OF_STOCK(inStock, pokeball.label),
      );
      return;
    }

    const totalPrice = amount * POKEBALL_PRICES[pokeball.type];

    if (totalPrice > user.cash) {
      await replyEphemeral(
        interaction,
        TEXT.NOT_ENOUGH_CASH(amount, pokeball.label),
      );
      return;
    }

    const inventory = await findOrCreateInventory(interaction.user.id);

    if (amount > getInventorySpace(inventory)) {
      await replyEphemeral(
        interaction,
        TEXT.NOT_ENOUGH_SPACE(amount, pokeball.label),
      );
      return;
    }

    // Another purchase may have taken the stock during the awaits above
    if (!reserveShopStock(pokeball.type, amount)) {
      await replyEphemeral(
        interaction,
        TEXT.OUT_OF_STOCK(getShopStock()[pokeball.type], pokeball.label),
      );
      return;
    }

    let result: InventoryPurchaseResult;

    try {
      result = await buyBalls(interaction.user.id, pokeball.type, amount);
    } catch (error) {
      releaseShopStock(pokeball.type, amount);
      throw error;
    }

    if (result.status !== 'purchased') {
      releaseShopStock(pokeball.type, amount);

      const replies: Partial<
        Record<InventoryPurchaseResult['status'], string>
      > = {
        insufficient_cash: TEXT.NOT_ENOUGH_CASH(amount, pokeball.label),
        inventory_full: TEXT.NOT_ENOUGH_SPACE(amount, pokeball.label),
      };

      await replyEphemeral(
        interaction,
        replies[result.status] ?? COPY.ERROR.GENERIC,
      );
      return;
    }

    // Save the reserved stock; read it again in case a restock ran during the awaits
    await updateShopStock({
      [pokeball.type]: getShopStock()[pokeball.type],
    });

    const availableSpace = getInventorySpace(result.inventory);

    try {
      const { botEmbed, row } = await renderShop(
        result.user,
        availableSpace,
        interaction.user.id,
        interaction.user.displayAvatarURL(),
      );

      if (!interaction.message) {
        await interaction.reply({
          embeds: [botEmbed],
          components: row ? [row] : [],
        });
        return;
      }

      await interaction.deferUpdate();

      await interaction.message.edit({
        embeds: [botEmbed],
        components: row ? [row] : [],
      });
    } catch (error) {
      logger.error(
        { err: error, command: TEXT.NAME, discordId: interaction.user.id },
        'Failed to update interaction',
      );
    }
  },
};
