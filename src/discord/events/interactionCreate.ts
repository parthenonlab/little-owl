import { Interaction } from 'discord.js';

import { COPY } from '@/constants';
import { logger } from '@/lib/logger';

import {
  handleButtonInteraction,
  handleCommandInteraction,
  handleModalInteraction,
  replyEphemeral,
} from '../helpers';

const routeInteraction = async (interaction: Interaction) => {
  if (interaction.isChatInputCommand()) {
    return handleCommandInteraction(interaction);
  }

  if (interaction.isButton()) {
    return handleButtonInteraction(interaction);
  }

  if (interaction.isModalSubmit()) {
    return handleModalInteraction(interaction);
  }
};

/**
 * Tell the user their interaction failed, so they aren't left with Discord's "This interaction failed".
 * The reply helper follows up or edits the reply if the interaction was already answered or deferred.
 *
 * @param interaction - The interaction that threw.
 */
const replyWithError = async (interaction: Interaction) => {
  if (!interaction.isRepliable()) return;

  await replyEphemeral(interaction, COPY.ERROR.GENERIC);
};

/**
 * Route an interaction to its handler. Errors are logged with the command or
 * component ID and the user, since most commands don't catch their own (database
 * errors from `@parthenonlab/services` are thrown), and the user gets a generic error reply.
 *
 * @param interaction - The incoming interaction.
 */
export const onInteractionCreate = async (interaction: Interaction) => {
  try {
    await routeInteraction(interaction);
  } catch (error) {
    logger.error(
      {
        err: error,
        command: interaction.isCommand() ? interaction.commandName : undefined,
        customId:
          interaction.isMessageComponent() || interaction.isModalSubmit()
            ? interaction.customId
            : undefined,
        discordId: interaction.user.id,
      },
      'Interaction failed',
    );

    await replyWithError(interaction);
  }
};
