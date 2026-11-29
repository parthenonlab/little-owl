import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonInteraction,
  ButtonStyle,
  ChatInputCommandInteraction,
  ColorResolvable,
  EmbedBuilder,
  MessageFlags,
  SlashCommandBuilder,
} from 'discord.js';

import { UserDocument } from '@parthenonlab/models';

import { COLORS, COPY } from '@/constants';
import { POKEBALLS, POKEMON_IMAGE_URLS } from '@/constants/pokemon';
import { InventoryDocument } from '@/interfaces/inventory';
import { PokeballObject } from '@/interfaces/pokemon';
import { logger } from '@/lib/logger';
import { formatNumberToString } from '@/lib/utils';

import {
  findOrCreateInventory,
  incInventoryCapacity,
} from '@/services/inventory';

import { incDiscordUser, spendDiscordUserCash } from '@/services/user';

import { getTotalBalls, getUpgradePrice, reply } from '../helpers';

const TEXT = {
  NAME: 'inventory',
  DESCRIPTION: 'Check your inventory',
};

const renderInventory = async (
  user: UserDocument,
  inventory: InventoryDocument,
  avatarUrl: string,
) => {
  const inventoryIcon = `${POKEMON_IMAGE_URLS.base}/inventory/backpack.png`;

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

  const capacityLine = `Total Capacity: \`${inventory.capacity}\` • Available Slots: \`${inventory.capacity - getTotalBalls(inventory.balls)}\``;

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
      iconURL: POKEMON_IMAGE_URLS.base + '/currency/silver.png',
    });

  return botEmbed;
};

export const Inventory = {
  data: new SlashCommandBuilder()
    .setName(TEXT.NAME)
    .setDescription(TEXT.DESCRIPTION),
  feature: 'inventory' as const,
  execute: async (
    interaction: ChatInputCommandInteraction,
    user: UserDocument,
  ) => {
    const inventory = await findOrCreateInventory(interaction.user.id);

    if (!inventory) {
      reply({
        content: COPY.ERROR.GENERIC,
        ephemeral: true,
        interaction: interaction,
      });
      return;
    }

    const nextUpgrade = getUpgradePrice(inventory.capacity);

    let row = null;

    if (nextUpgrade > 0) {
      row = new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId(`${user.discord_id}:inventory`)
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

    try {
      await interaction.reply({
        embeds: [embed],
        components: row ? [row] : [],
      });
    } catch (error) {
      logger.error(
        {
          err: error,
          command: TEXT.NAME,
          discordId: interaction.user.id,
        },
        'Failed to reply to command',
      );
    }
  },
  getName: (): string => {
    return TEXT.NAME;
  },
  onUpgradeClick: async (
    interaction: ButtonInteraction,
    user: UserDocument,
  ) => {
    const inventory = await findOrCreateInventory(interaction.user.id);

    if (!inventory) {
      await interaction.reply({
        content: COPY.ERROR.GENERIC,
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const totalPrice = getUpgradePrice(inventory.capacity);

    // An older /inventory message can still show the button after the inventory reached max capacity
    if (!totalPrice) {
      await interaction.reply({
        content: 'Your inventory is already at max capacity.',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    if (user.cash < totalPrice) {
      await interaction.reply({
        content: `You don't have enough points to upgrade your inventory.`,
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const updatedUser = await spendDiscordUserCash(
      interaction.user.id,
      totalPrice,
    );

    if (!updatedUser) {
      await interaction.reply({
        content: `You don't have enough points to upgrade your inventory.`,
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Fails if another upgrade changed the capacity since it was priced
    const updatedInventory = await incInventoryCapacity(
      interaction.user.id,
      inventory.capacity,
    );

    if (!updatedInventory) {
      await incDiscordUser(interaction.user.id, 'cash', totalPrice);

      await interaction.reply({
        content: COPY.ERROR.GENERIC,
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    try {
      const embed = await renderInventory(
        updatedUser,
        updatedInventory,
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
