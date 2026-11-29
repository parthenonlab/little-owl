import { ModalSubmitInteraction } from 'discord.js';

import { POKEBALLS } from '@/constants/pokemon';
import { findOrCreateDiscordUser } from '@/services/user';

import * as dc from '../commands';

import { checkFeatureEnabled } from './checkFeatureEnabled';

/**
 * Route a modal submit interaction to the appropriate command handler.
 * A modal can be submitted after its feature was turned off, so each route checks its feature again.
 *
 * @param interaction - The modal submit interaction to handle.
 */
export const handleModalInteraction = async (
  interaction: ModalSubmitInteraction,
) => {
  if (interaction.user.bot) return;

  const [originalUserId, command, option] = interaction.customId.split(':');

  if (originalUserId !== interaction.user.id) return;

  // command: shop
  if (command === dc.Shop.getName()) {
    if (!(await checkFeatureEnabled(dc.Shop.feature, interaction))) return;

    const user = await findOrCreateDiscordUser(interaction.user);
    if (!user) return;

    const pokeball = POKEBALLS.find(ball => ball.type === option);

    return dc.Shop.onModalSubmit(interaction, user, pokeball ?? POKEBALLS[0]);
  }
};
