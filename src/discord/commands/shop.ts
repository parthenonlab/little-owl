import {
  ActionRowBuilder,
  ButtonInteraction,
  ChatInputCommandInteraction,
  ColorResolvable,
  EmbedBuilder,
  MessageFlags,
  ModalBuilder,
  ModalSubmitInteraction,
  SlashCommandBuilder,
  TextInputBuilder,
  TextInputStyle,
} from 'discord.js';

import { UserDocument } from '@parthenonlab/models';

import { COLORS, COPY } from '@/constants';
import { POKEBALLS, POKEMON_IMAGE_URLS } from '@/constants/pokemon';
import { PokeballObject } from '@/interfaces/pokemon';
import { logger } from '@/lib/logger';
import { formatNumberToCode, formatNumberToString } from '@/lib/utils';

import { findOrCreateInventory, incInventoryBalls } from '@/services/inventory';
import { incDiscordUser, spendDiscordUserCash } from '@/services/user';
import { hasEncounter } from '@/state/encounters';

import {
  getShopStock,
  releaseShopStock,
  reserveShopStock,
  updateShopStock,
} from '@/state/shop';

import { getInventorySpace, getShopActions, reply } from '../helpers';

const TEXT = {
  NAME: 'shop',
  DESCRIPTION: `Browse the shop and buy items with your ${COPY.CURRENCY.PLURAL}!`,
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
  user: UserDocument,
  availableSpace: number,
  avatarUrl: string,
) => {
  const shopIcon = `${POKEMON_IMAGE_URLS.base}/inventory/pokemart.png`;
  const stock = getShopStock();

  const shopLines = POKEBALLS.map((ball: PokeballObject) => {
    const header = `${ball.emoji} ${ball.label.toUpperCase()}`;
    const description = `Stock: \`${stock[ball.type]}\` - Price: ${formatNumberToCode(ball.price)}`;
    return `${header}\n\u2003\u2002${description}`;
  }).join('\n\n');

  const nextDailyRestock = getNextDailyRestock();
  const nextWeeklyRestock = getNextWeeklyRestock();

  const restockLine = `Daily Restock: <t:${nextDailyRestock}:R> (Master Ball: <t:${nextWeeklyRestock}:R>)`;

  let row = null;

  if (availableSpace > 0) {
    row = getShopActions(stock, user.discord_id!, user.cash);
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
      iconURL: POKEMON_IMAGE_URLS.base + '/currency/silver.png',
    });

  return { botEmbed, row };
};

export const Shop = {
  data: new SlashCommandBuilder()
    .setName(TEXT.NAME)
    .setDescription(TEXT.DESCRIPTION),
  feature: 'shop' as const,
  execute: async (
    interaction: ChatInputCommandInteraction,
    user: UserDocument,
  ) => {
    if (hasEncounter(interaction.user.id)) {
      reply({
        content: COPY.ENCOUNTER_ACTIVE,
        ephemeral: true,
        interaction: interaction,
      });
      return;
    }

    const inventory = await findOrCreateInventory(interaction.user.id);

    if (!inventory) {
      reply({
        content: COPY.ERROR.GENERIC,
        ephemeral: true,
        interaction: interaction,
      });
      return;
    }

    const availableSpace = getInventorySpace(inventory);

    const { botEmbed, row } = await renderShop(
      user,
      availableSpace,
      interaction.user.displayAvatarURL(),
    );

    try {
      await interaction.reply({
        embeds: [botEmbed],
        components: row ? [row] : [],
      });
    } catch (error) {
      logger.error(
        { err: error, command: TEXT.NAME, discordId: interaction.user.id },
        'Failed to reply to command',
      );
    }
  },
  getName: (): string => {
    return TEXT.NAME;
  },
  onBuyClick: async (
    interaction: ButtonInteraction,
    pokeball: PokeballObject,
  ) => {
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
    user: UserDocument,
    pokeball: PokeballObject,
  ) => {
    const raw = interaction.fields.getTextInputValue('amount');
    const amount = parseInt(raw);

    if (isNaN(amount) || amount <= 0) {
      await interaction.reply({
        content: 'Please enter a valid amount.',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const inStock = getShopStock()[pokeball.type];

    if (amount > inStock) {
      await interaction.reply({
        content: `Sorry, we only have ${inStock} ${pokeball.label} in stock.`,
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const totalPrice = amount * pokeball.price;

    if (totalPrice > user.cash) {
      await interaction.reply({
        content: `You don't have enough ${COPY.CURRENCY.PLURAL} to buy ${amount} ${pokeball.label}.`,
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const inventory = await findOrCreateInventory(interaction.user.id);

    if (!inventory) {
      await interaction.reply({
        content: COPY.ERROR.GENERIC,
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    if (amount > getInventorySpace(inventory)) {
      await interaction.reply({
        content: `You don't have enough inventory space to buy ${amount} ${pokeball.label}.`,
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Another purchase may have taken the stock during the awaits above
    if (!reserveShopStock(pokeball.type, amount)) {
      await interaction.reply({
        content: `Sorry, we only have ${getShopStock()[pokeball.type]} ${pokeball.label} in stock.`,
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const updatedUser = await spendDiscordUserCash(
      interaction.user.id,
      totalPrice,
    );

    if (!updatedUser) {
      releaseShopStock(pokeball.type, amount);

      await interaction.reply({
        content: `You don't have enough ${COPY.CURRENCY.PLURAL} to buy ${amount} ${pokeball.label}.`,
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const updatedInventory = await incInventoryBalls(
      interaction.user.id,
      pokeball.type,
      amount,
    );

    if (!updatedInventory) {
      releaseShopStock(pokeball.type, amount);
      await incDiscordUser(interaction.user.id, 'cash', totalPrice);

      await interaction.reply({
        content: COPY.ERROR.GENERIC,
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Save the reserved stock; read it again in case a restock ran during the awaits
    await updateShopStock({
      [pokeball.type]: getShopStock()[pokeball.type],
    });

    const availableSpace = getInventorySpace(updatedInventory);

    try {
      const { botEmbed, row } = await renderShop(
        updatedUser,
        availableSpace,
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
