import { helix } from '@/lib/clients';
import { logger } from '@/lib/logger';

/**
 * Check whether the broadcaster's chat is currently in a shared chat session.
 *
 * @param broadcasterId - The broadcaster's Twitch user ID.
 * @returns `true` if a shared chat session is active, or `false` if not or the request fails.
 */
export const isSharedChatActive = async (
  broadcasterId: string,
): Promise<boolean> => {
  try {
    const session = await helix.chat.getSharedChatSession(broadcasterId);

    return session !== null;
  } catch (error) {
    logger.error(
      { err: error, broadcasterId },
      'Failed to get shared chat session',
    );
    return false;
  }
};
