import { ButtonInteraction } from 'discord.js';

import { POKEBALLS } from '@/constants/pokemon';
import { findOrCreateDiscordUser } from '@/services/user';

import * as dc from '../commands';

/**
 * Route a button interaction to the appropriate command handler.
 *
 * @param interaction - The button interaction to handle.
 */
export const handleButtonInteraction = async (
  interaction: ButtonInteraction,
) => {
  if (interaction.user.bot) return;

  const [originalUserId, command, option] = interaction.customId.split(':');

  if (originalUserId !== interaction.user.id) return;

  // command: explore
  if (command === dc.Explore.getName()) {
    if (option === 'run') return dc.Explore.onRunClick(interaction);

    const pokeball = POKEBALLS.find(ball => ball.type === option)!;
    return dc.Explore.onUseClick(interaction, pokeball);
  }

  // command: shop
  else if (command === dc.Shop.getName()) {
    const pokeball = POKEBALLS.find(ball => ball.type === option);
    return dc.Shop.onBuyClick(interaction, pokeball!);
  }

  // command: inventory
  else if (command === dc.Inventory.getName()) {
    const user = await findOrCreateDiscordUser(interaction.user);
    if (user) await dc.Inventory.onUpgradeClick(interaction, user);
  }
};
