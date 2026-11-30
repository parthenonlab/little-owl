import { RepliableInteraction } from 'discord.js';

import { Feature } from '@/interfaces/settings';
import { isFeatureEnabled } from '@/state/settings';

import { replyEphemeral } from './reply';

const DISABLED = 'This command is not enabled in the server.';

/**
 * Check whether a feature is on, replying with the disabled message if it isn't.
 *
 * @param feature - The feature the command, button, or modal belongs to.
 * @param interaction - The interaction to reply to.
 * @returns `true` if the interaction can be handled.
 */
export const checkFeatureEnabled = async (
  feature: Feature,
  interaction: RepliableInteraction,
): Promise<boolean> => {
  if (!isFeatureEnabled(feature)) {
    await replyEphemeral(interaction, DISABLED);
    return false;
  }

  return true;
};
