import { helix } from '@/lib/clients';
import { logger } from '@/lib/logger';
import { getTwitchIds } from '@/state/twitch';

/**
 * Send a message to the broadcaster's chat as the bot, using an app token so it shows the Chat Bot badge.
 * Requires the bot to have `user:write:chat` + `user:bot` and to be a moderator in the channel.
 *
 * @param message - The message to send. Chat commands like `/me` are not supported.
 */
export const say = async (message: string): Promise<void> => {
  const { botId, broadcasterId } = getTwitchIds();

  try {
    const sent = await helix.chat.sendChatMessageAsApp(
      botId,
      broadcasterId,
      message,
    );

    if (sent.isSent) return;

    logger.error(
      {
        dropReason:
          sent.dropReasonMessage ?? sent.dropReasonCode ?? 'unknown reason',
        message,
      },
      'Twitch chat message dropped',
    );
  } catch (error) {
    logger.error({ err: error, message }, 'Failed to send Twitch chat message');
  }
};
