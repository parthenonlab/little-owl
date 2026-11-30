import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonInteraction,
  ButtonStyle,
  ChatInputCommandInteraction,
  ColorResolvable,
  EmbedBuilder,
  SlashCommandBuilder,
} from 'discord.js';

import {
  ASSET_URLS,
  formatNumberToString,
  getInventorySpace,
  getInventoryUpgradePrice,
} from '@parthenonlab/core';

import {
  buyInventoryUpgrade,
  findOrCreateInventory,
} from '@parthenonlab/services';

import { BallInventory, User } from '@parthenonlab/types';

import { COLORS, COPY, IMAGES } from '@/constants';
import { POKEBALLS } from '@/constants/pokemon';
import { PokeballObject } from '@/interfaces/pokemon';
import { logger } from '@/lib/logger';

import { replyEphemeral, sendReply } from '../helpers';

const TEXT = {
  NAME: 'inventory',
  DESCRIPTION: 'Check your inventory',
  MAX_CAPACITY: 'Your inventory is already at max capacity.',
  NOT_ENOUGH: `You don't have enough ${COPY.CURRENCY.PLURAL} to upgrade your inventory.`,
};

const renderInventory = async (
  user: User,
  /** Not `Inventory` from types: the name is taken by the command below. */
  inventory: { capacity: number; balls: BallInventory },
  avatarUrl: string,
) => {
  const inventoryIcon = `${ASSET_URLS.BASE}/inventory/backpack.png`;

  const balls = inventory.balls;
  const ballLines =
    POKEBALLS.map((ball: PokeballObject) => {
      return {
        ...ball,
        count: balls[ball.type],
      };
    })
      .filter(ball => ball.count > 0)
      .map(ball => `${ball.emoji} ${ball.label}: \`${ball.count}\``)
      .join('\n\n') || 'You currently have no items.';

  const capacityLine = `Total Capacity: \`${inventory.capacity}\` • Available Slots: \`${getInventorySpace(inventory)}\``;

  const botEmbed = new EmbedBuilder()
    .setColor(COLORS.POKEMON.RED as ColorResolvable)
    .setAuthor({
      name: 'Inventory',
      iconURL: avatarUrl,
    })
    .setDescription(
      `Here are the items in your inventory:\n\n${ballLines}\n\n${capacityLine}`,
    )
    .setThumbnail(inventoryIcon)
    .setFooter({
      text: `CASH BALANCE: ${formatNumberToString(user.cash)}`,
      iconURL: IMAGES.SILVER,
    });

  return botEmbed;
};

/** `/inventory`: show the user's balls and capacity, with a button to buy one more slot. */
export const Inventory = {
  data: new SlashCommandBuilder()
    .setName(TEXT.NAME)
    .setDescription(TEXT.DESCRIPTION),
  feature: 'inventory' as const,
  execute: async (interaction: ChatInputCommandInteraction, user: User) => {
    const inventory = await findOrCreateInventory(interaction.user.id);

    const nextUpgrade = getInventoryUpgradePrice(inventory.capacity);

    let row = null;

    if (nextUpgrade > 0) {
      row = new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId(`${interaction.user.id}:inventory`)
          .setLabel(
            `Upgrade (+1 Slot) - Cost: ${formatNumberToString(nextUpgrade)}`,
          )
          .setStyle(ButtonStyle.Success),
      );
    }

    const embed = await renderInventory(
      user,
      inventory,
      interaction.user.displayAvatarURL(),
    );

    await sendReply(interaction, {
      embeds: [embed],
      components: row ? [row] : [],
    });
  },
  getName: (): string => TEXT.NAME,
  onUpgradeClick: async (interaction: ButtonInteraction, user: User) => {
    const inventory = await findOrCreateInventory(interaction.user.id);

    const totalPrice = getInventoryUpgradePrice(inventory.capacity);

    // An older /inventory message can still show the button after the inventory reached max capacity
    if (!totalPrice) {
      await replyEphemeral(interaction, TEXT.MAX_CAPACITY);
      return;
    }

    if (user.cash < totalPrice) {
      await replyEphemeral(interaction, TEXT.NOT_ENOUGH);
      return;
    }

    // Fails if another upgrade changed the capacity since it was priced
    const result = await buyInventoryUpgrade(
      interaction.user.id,
      inventory.capacity,
    );

    if (result.status === 'insufficient_cash') {
      await replyEphemeral(interaction, TEXT.NOT_ENOUGH);
      return;
    }

    if (result.status !== 'purchased') {
      await replyEphemeral(interaction, COPY.ERROR.GENERIC);
      return;
    }

    try {
      const embed = await renderInventory(
        result.user,
        result.inventory,
        interaction.user.displayAvatarURL(),
      );

      await interaction.deferUpdate();

      await interaction.editReply({
        embeds: [embed],
        components: [],
      });
    } catch (error) {
      logger.error(
        {
          err: error,
          command: TEXT.NAME,
          discordId: interaction.user.id,
        },
        'Failed to update interaction',
      );
    }
  },
};
