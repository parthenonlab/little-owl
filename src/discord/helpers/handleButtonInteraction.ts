import { ButtonInteraction } from 'discord.js';

import { POKEBALLS } from '@/constants/pokemon';
import { isFeatureEnabled } from '@/state/settings';

import * as dc from '../commands';

import { checkFeatureEnabled } from './checkFeatureEnabled';
import { findOrCreateMemberUser } from './findOrCreateMemberUser';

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

  if (command === dc.Explore.getName()) {
    // Turning explore off cancels every encounter
    if (!isFeatureEnabled(dc.Explore.feature)) {
      return dc.Explore.onInvalidClick(interaction);
    }

    if (option === 'run') return dc.Explore.onRunClick(interaction);

    const pokeball = POKEBALLS.find(ball => ball.type === option);
    if (!pokeball) return;

    return dc.Explore.onUseClick(interaction, pokeball);
  }

  if (command === dc.Shop.getName()) {
    if (!(await checkFeatureEnabled(dc.Shop.feature, interaction))) return;

    const pokeball = POKEBALLS.find(ball => ball.type === option);
    if (!pokeball) return;

    return dc.Shop.onBuyClick(interaction, pokeball);
  }

  if (command === dc.Inventory.getName()) {
    if (!(await checkFeatureEnabled(dc.Inventory.feature, interaction))) return;
    const user = await findOrCreateMemberUser(
      interaction.user,
      interaction.member,
    );

    return dc.Inventory.onUpgradeClick(interaction, user);
  }
};
