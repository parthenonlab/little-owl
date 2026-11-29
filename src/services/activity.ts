import { UpdateQuery } from 'mongoose';

import { ActivityDocument, ActivityModel } from '@parthenonlab/models';
import { ActivityFields } from '@parthenonlab/types';

import { logger } from '@/lib/logger';

/**
 * Delete the activity document for a Discord user.
 *
 * @param id - Discord user ID.
 * @returns The deleted activity document, or null if not found or on error.
 */
export const deleteActivity = async (
  id: string,
): Promise<ActivityDocument | null> => {
  try {
    return await ActivityModel.findOneAndDelete({ discord_id: id });
  } catch (error) {
    logger.error({ err: error, discordId: id }, 'Failed to delete activity');
    return null;
  }
};

/**
 * Get a single feature's activity data for a Discord user.
 *
 * @param id - Discord user ID.
 * @param feature - The activity feature to retrieve.
 * @returns The feature's activity data, or null if not found or on error.
 */
export const getActivity = async <K extends keyof ActivityFields>(
  id: string,
  feature: K,
): Promise<ActivityFields[K] | null> => {
  try {
    const activity = await ActivityModel.findOne(
      { discord_id: id },
      { _id: 0, [feature]: 1 },
    ).lean();
    return (activity?.[feature] as ActivityFields[K]) ?? null;
  } catch (error) {
    logger.error(
      { err: error, discordId: id, feature },
      'Failed to get activity',
    );
    return null;
  }
};

/**
 * Start a feature's cooldown: set its `last_used` to `now` only if it's unset or at least
 * `cooldownMs` old, in one atomic update, so two uses at once can't both pass.
 *
 * @param id - Discord user ID.
 * @param feature - The activity feature with the cooldown.
 * @param cooldownMs - How long the cooldown lasts.
 * @param now - The time of this use.
 * @param inc - Other fields to increment in the same update.
 * @returns The updated activity document, or null if still on cooldown or on error.
 */
export const startCooldown = async (
  id: string,
  feature: 'claim' | 'star',
  cooldownMs: number,
  now: Date,
  inc?: Record<string, number>,
): Promise<ActivityDocument | null> => {
  const field = `${feature}.last_used`;
  const cutoff = new Date(now.getTime() - cooldownMs);

  try {
    // Create the document first: a conditional upsert would insert a second one whenever the cooldown check fails
    await ActivityModel.updateOne(
      { discord_id: id },
      { $setOnInsert: { discord_id: id } },
      { upsert: true },
    );

    return await ActivityModel.findOneAndUpdate(
      {
        discord_id: id,
        $or: [{ [field]: null }, { [field]: { $lte: cutoff } }],
      },
      { $set: { [field]: now }, ...(inc && { $inc: inc }) },
      { returnDocument: 'after' },
    );
  } catch (error) {
    logger.error(
      { err: error, discordId: id, feature },
      'Failed to start cooldown',
    );
    return null;
  }
};

/**
 * Update the activity document for a Discord user, creating it if it doesn't exist.
 *
 * @param id - Discord user ID.
 * @param update - MongoDB update query to apply.
 * @returns The updated activity document, or null on error.
 */
export const updateActivity = async (
  id: string,
  update: UpdateQuery<ActivityDocument>,
): Promise<ActivityDocument | null> => {
  try {
    return await ActivityModel.findOneAndUpdate({ discord_id: id }, update, {
      upsert: true,
      returnDocument: 'after',
    });
  } catch (error) {
    logger.error(
      { err: error, discordId: id, update },
      'Failed to update activity',
    );
    return null;
  }
};
