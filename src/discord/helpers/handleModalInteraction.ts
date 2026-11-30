import { ModalSubmitInteraction } from 'discord.js';

import { POKEBALLS } from '@/constants/pokemon';

import * as dc from '../commands';

import { checkFeatureEnabled } from './checkFeatureEnabled';
import { findOrCreateMemberUser } from './findOrCreateMemberUser';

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

  if (command === dc.Shop.getName()) {
    if (!(await checkFeatureEnabled(dc.Shop.feature, interaction))) return;

    const pokeball = POKEBALLS.find(ball => ball.type === option);
    if (!pokeball) return;

    const user = await findOrCreateMemberUser(
      interaction.user,
      interaction.member,
    );

    return dc.Shop.onModalSubmit(interaction, user, pokeball);
  }
};
