import { Interaction } from 'discord.js';

import { logger } from '@/lib/logger';

import {
  handleButtonInteraction,
  handleCommandInteraction,
  handleModalInteraction,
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
 * Route an interaction to its handler. Errors are logged with the command or
 * component ID and the user, since most commands don't catch their own.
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
  }
};
