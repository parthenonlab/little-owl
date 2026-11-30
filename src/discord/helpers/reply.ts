import {
  ColorResolvable,
  EmbedBuilder,
  MessageFlags,
  RepliableInteraction,
} from 'discord.js';

import { COLORS } from '@/constants';
import { ReplyProps, SendReplyOptions } from '@/interfaces/bot';
import { logger } from '@/lib/logger';

/**
 * Send a reply with embeds, components or files, logging a failure instead of throwing.
 * A deferred command's "thinking" reply is edited; an interaction that was already answered,
 * or a button deferred to update its message, gets a follow-up instead.
 *
 * @param interaction - The command, button, or modal interaction to reply to.
 * @param options - What to send, and whether only the invoking user can see it. `ephemeral` is ignored when editing a deferred reply.
 */
export const sendReply = async (
  interaction: RepliableInteraction,
  { ephemeral = false, ...message }: SendReplyOptions,
) => {
  const payload = {
    ...message,
    ...(ephemeral && { flags: MessageFlags.Ephemeral as const }),
  };

  try {
    if (
      interaction.isChatInputCommand() &&
      interaction.deferred &&
      !interaction.replied
    ) {
      await interaction.editReply(message);
    } else if (interaction.replied || interaction.deferred) {
      await interaction.followUp(payload);
    } else {
      await interaction.reply(payload);
    }
  } catch (error) {
    logger.error(
      {
        err: error,
        command: interaction.isCommand() ? interaction.commandName : undefined,
        customId: interaction.isCommand() ? undefined : interaction.customId,
        discordId: interaction.user.id,
      },
      'Failed to send reply',
    );
  }
};

/**
 * Build the embed every text reply uses: the text as the description, in blue.
 *
 * @param content - The text to show.
 * @returns The embed.
 */
export const textEmbed = (content: string) =>
  new EmbedBuilder()
    .setColor(COLORS.BLUE as ColorResolvable)
    .setDescription(content);

/**
 * Reply to a Discord interaction with the text in an embed, so every bot reply looks the same.
 *
 * @param props.content - The text content to display in the embed description.
 * @param props.ephemeral - Whether the reply is only visible to the invoking user.
 * @param props.interaction - The command, button, or modal interaction to reply to.
 */
export const reply = ({ content, ephemeral, interaction }: ReplyProps) =>
  sendReply(interaction, { embeds: [textEmbed(content)], ephemeral });

/**
 * Reply with the text in an embed that only the invoking user can see.
 *
 * @param interaction - The command, button, or modal interaction to reply to.
 * @param content - The text content to display in the embed description.
 */
export const replyEphemeral = (
  interaction: RepliableInteraction,
  content: string,
) => reply({ content, ephemeral: true, interaction });
