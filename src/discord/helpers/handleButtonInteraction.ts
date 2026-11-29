import { ButtonInteraction } from 'discord.js';

import { POKEBALLS } from '@/constants/pokemon';
import { findOrCreateDiscordUser } from '@/services/user';
import { isFeatureEnabled } from '@/state/settings';

import * as dc from '../commands';

import { checkFeatureEnabled } from './checkFeatureEnabled';

/**
 * Route a button interaction to the appropriate command handler.
 * Buttons stay on messages sent before a feature was turned off, so each route checks its feature again.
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
    // Turning explore off cancels every encounter, so remove the buttons instead of replying
    if (!isFeatureEnabled(dc.Explore.feature)) {
      return interaction.update({ components: [] });
    }

    if (option === 'run') return dc.Explore.onRunClick(interaction);

    const pokeball = POKEBALLS.find(ball => ball.type === option)!;
    return dc.Explore.onUseClick(interaction, pokeball);
  }

  // command: shop
  else if (command === dc.Shop.getName()) {
    if (!(await checkFeatureEnabled(dc.Shop.feature, interaction))) return;
    const pokeball = POKEBALLS.find(ball => ball.type === option);
    return dc.Shop.onBuyClick(interaction, pokeball!);
  }

  // command: inventory
  else if (command === dc.Inventory.getName()) {
    if (!(await checkFeatureEnabled(dc.Inventory.feature, interaction))) return;
    const user = await findOrCreateDiscordUser(interaction.user);
    if (user) await dc.Inventory.onUpgradeClick(interaction, user);
  }
};
