import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';

import { BallInventory } from '@parthenonlab/types';

import { POKEBALLS } from '@/constants/pokemon';
import { PokeballObject } from '@/interfaces/pokemon';

/**
 * Build an action row of pokeball buttons for an active Pokemon encounter.
 *
 * @param userId - Discord user ID used to scope button custom IDs.
 * @param balls - The user's balls, from their current inventory.
 * @returns An action row containing use buttons for available balls and a run button.
 */
export const getExploreActions = (userId: string, balls: BallInventory) => {
  const row = new ActionRowBuilder<ButtonBuilder>();

  POKEBALLS.forEach((ball: PokeballObject) => {
    const amount = balls[ball.type];
    if (amount > 0) {
      row.addComponents(
        new ButtonBuilder()
          .setCustomId(`${userId}:explore:${ball.type}`)
          .setEmoji(ball.emoji)
          .setLabel(`Use (${amount})`)
          .setStyle(ButtonStyle.Secondary),
      );
    }
  });

  row.addComponents(
    new ButtonBuilder()
      .setCustomId(`${userId}:explore:run`)
      .setLabel('Run')
      .setStyle(ButtonStyle.Secondary),
  );

  return row;
};
