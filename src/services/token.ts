import { AccessToken } from '@twurple/auth';

import { TwitchToken } from '@/interfaces/token';
import { logger } from '@/lib/logger';
import { TokenModel } from '@/models/token';

/** Convert a Twurple access token to the snake_case fields stored in MongoDB, excluding `user_id`. */
const toTokenFields = (token: AccessToken): Omit<TwitchToken, 'user_id'> => ({
  access_token: token.accessToken,
  refresh_token: token.refreshToken,
  scope: token.scope,
  expires_in: token.expiresIn,
  obtainment_timestamp: token.obtainmentTimestamp,
});

/** Convert stored token fields to Twurple's access token format. */
const fromTokenFields = (token: TwitchToken): AccessToken => ({
  accessToken: token.access_token,
  refreshToken: token.refresh_token,
  scope: token.scope,
  expiresIn: token.expires_in,
  obtainmentTimestamp: token.obtainment_timestamp,
});

/**
 * Get the stored Twitch OAuth token for a user.
 *
 * @param userId - Twitch user ID the token belongs to.
 * @returns The token in Twurple's format, or null if none is stored.
 * @throws If the database read fails, so it isn't mistaken for a missing token.
 */
export const getTwitchToken = async (
  userId: string,
): Promise<AccessToken | null> => {
  const token = await TokenModel.findOne({ user_id: userId }).lean();

  if (!token) return null;

  return fromTokenFields(token);
};

/**
 * Create or replace the stored Twitch OAuth token for a user.
 *
 * @param userId - Twitch user ID the token belongs to.
 * @param token - The token in Twurple's format.
 * @returns True if the token was saved, false on error.
 */
export const saveTwitchToken = async (
  userId: string,
  token: AccessToken,
): Promise<boolean> => {
  try {
    await TokenModel.updateOne(
      { user_id: userId },
      { $set: toTokenFields(token) },
      { upsert: true },
    );
    return true;
  } catch (error) {
    logger.error(
      { err: error, twitchId: userId },
      'Failed to save Twitch token',
    );
    return false;
  }
};
