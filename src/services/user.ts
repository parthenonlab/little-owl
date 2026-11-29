import { User as DiscordUser, Guild } from 'discord.js';

import { UserDocument, UserModel } from '@parthenonlab/models';
import { User } from '@parthenonlab/types';

import { CONFIG } from '@/constants';
import { logger } from '@/lib/logger';

type NumericUserField = {
  [K in keyof User]: User[K] extends number ? K : never;
}[keyof User];

type PlatformFilter = { discord_id: string } | { twitch_id: string };

/**
 * Increment a field on a user document by platform filter.
 *
 * @param filter - MongoDB filter targeting a user by discord_id or twitch_id.
 * @param field - The numeric field to increment.
 * @param amount - The amount to increment by (negative to decrement).
 * @param label - Label used in error messages to identify the caller context.
 * @returns Updated user document, or null if not found or on error.
 */
const incUser = async (
  filter: PlatformFilter,
  field: NumericUserField,
  amount: number,
  label: string,
): Promise<UserDocument | null> => {
  try {
    const user = await UserModel.findOneAndUpdate(
      filter,
      { $inc: { [field]: amount } },
      { returnDocument: 'after' },
    );

    if (!user) {
      logger.warn(
        { filter, field, amount },
        `Increment ${label}: no user found`,
      );
    }

    return user;
  } catch (error) {
    logger.error(
      { err: error, filter, field, amount },
      `Increment ${label} failed`,
    );
    return null;
  }
};

/**
 * Deduct cash from a user only if they have enough, in one atomic update.
 *
 * @param filter - MongoDB filter targeting a user by discord_id or twitch_id.
 * @param amount - The amount to deduct.
 * @returns Updated user document, or null if they don't have enough, aren't found, or on error.
 */
const spendUserCash = async (
  filter: PlatformFilter,
  amount: number,
): Promise<UserDocument | null> => {
  try {
    return await UserModel.findOneAndUpdate(
      { ...filter, cash: { $gte: amount } },
      { $inc: { cash: -amount } },
      { returnDocument: 'after' },
    );
  } catch (error) {
    logger.error({ err: error, filter, amount }, 'Failed to spend user cash');
    return null;
  }
};

/**
 * Deduct cash from a Discord user only if they have enough.
 *
 * @param id - Discord user ID.
 * @param amount - The amount to deduct.
 * @returns Updated user document, or null if they don't have enough, aren't found, or on error.
 */
export const spendDiscordUserCash = (id: string, amount: number) =>
  spendUserCash({ discord_id: id }, amount);

/**
 * Deduct cash from a Twitch user only if they have enough.
 *
 * @param id - Twitch user ID.
 * @param amount - The amount to deduct.
 * @returns Updated user document, or null if they don't have enough, aren't found, or on error.
 */
export const spendTwitchUserCash = (id: string, amount: number) =>
  spendUserCash({ twitch_id: id }, amount);

/**
 * Set fields on a user document by platform filter.
 *
 * @param filter - MongoDB filter targeting a user by discord_id or twitch_id.
 * @param payload - Fields to set on the user document.
 * @returns Updated user document, or null on error.
 */
const setUser = async (
  filter: PlatformFilter,
  payload: Partial<User>,
): Promise<UserDocument | null> => {
  try {
    return await UserModel.findOneAndUpdate(
      filter,
      { $set: payload },
      { returnDocument: 'after' },
    );
  } catch (error) {
    logger.error({ err: error, filter, payload }, 'Failed to set user');
    return null;
  }
};

/**
 * Delete a user document by filter.
 *
 * @param filter - Fields to match the user document against.
 * @returns The deleted user document, or null if not found or on error.
 */
const deleteUserBy = async (
  filter: Partial<User>,
): Promise<UserDocument | null> => {
  try {
    return await UserModel.findOneAndDelete(filter);
  } catch (error) {
    logger.error({ err: error, filter }, 'Failed to delete user');
    return null;
  }
};

/** Delete a user document by internal user ID. */
export const deleteUser = (id: string) => deleteUserBy({ user_id: id });

/** Delete a user document by Discord user ID. */
export const deleteDiscordUser = (id: string) =>
  deleteUserBy({ discord_id: id });

/** Delete a user document by Twitch user ID. */
export const deleteTwitchUser = (id: string) => deleteUserBy({ twitch_id: id });

/**
 * Find a user document by platform filter, creating it if it doesn't exist.
 *
 * @param filter - MongoDB filter targeting a user by discord_id or twitch_id.
 * @param fields - Additional fields to set only when the user is created.
 * @returns The existing or newly created user document, or null on error.
 */
const findOrCreateUser = async (
  filter: PlatformFilter,
  fields: Partial<User>,
): Promise<UserDocument | null> => {
  try {
    return await UserModel.findOneAndUpdate(
      filter,
      {
        $setOnInsert: {
          user_id: crypto.randomUUID(),
          ...filter,
          ...fields,
        },
      },
      { upsert: true, returnDocument: 'after' },
    );
  } catch (error) {
    logger.error({ err: error, filter }, 'Failed to find or create user');
    return null;
  }
};

/**
 * Find or create a user document for a Discord user.
 *
 * @param discordUser - Discord.js User object from the interaction.
 * @returns The existing or newly created user document, or null on error.
 */
export const findOrCreateDiscordUser = (discordUser: DiscordUser) =>
  findOrCreateUser(
    { discord_id: discordUser.id },
    {
      discord_username: discordUser.username,
      discord_name: discordUser.displayName,
    },
  );

/**
 * Find or create a user document for a Twitch chatter.
 *
 * @param id - Twitch user ID.
 * @param username - Twitch login name.
 * @returns The existing or newly created user document, or null on error.
 */
export const findOrCreateTwitchUser = (id: string, username: string) =>
  findOrCreateUser({ twitch_id: id }, { twitch_username: username });

/**
 * Find a user document by filter.
 *
 * @param filter - Fields to match the user document against.
 * @returns The matching user document, or null if not found or on error.
 */
const getUserBy = async (
  filter: Partial<User>,
): Promise<UserDocument | null> => {
  try {
    return await UserModel.findOne(filter);
  } catch (error) {
    logger.error({ err: error, filter }, 'Failed to get user');
    return null;
  }
};

/** Find a user document by Twitch username. */
export const getTwitchUserByName = (username: string) =>
  getUserBy({ twitch_username: username.toLowerCase() });

/** Find a user document by internal user ID. */
export const getUser = (id: string) => getUserBy({ user_id: id });

/**
 * Get a ranked leaderboard of Discord users sorted by the given field. Excludes Twitch-only accounts.
 *
 * @param category - The user field to rank by.
 * @param max - Maximum number of results to return.
 * @returns Array of user documents sorted descending by the category field.
 */
export const getDiscordLeaderboard = async (
  category: NumericUserField,
  max: number,
): Promise<UserDocument[]> => {
  try {
    return await UserModel.find({
      discord_id: { $exists: true, $ne: null },
      [category]: { $gt: 0 },
    })
      .sort([[category, -1]])
      .limit(max);
  } catch (error) {
    logger.error(
      { err: error, category, max },
      'Failed to get Discord leaderboard',
    );
    return [];
  }
};

/**
 * Get the rank of a Discord user by the given field. Excludes Twitch-only accounts.
 *
 * @param category - The user field to rank by.
 * @param value - The user's current value for the category.
 * @returns 1-based rank position, or null on error.
 */
export const getDiscordUserRank = async (
  category: NumericUserField,
  value: number,
): Promise<number | null> => {
  try {
    const rank = await UserModel.countDocuments({
      discord_id: { $exists: true, $ne: null },
      [category]: { $gt: value },
    });
    return rank + 1;
  } catch (error) {
    logger.error(
      { err: error, category, value },
      'Failed to get Discord user rank',
    );
    return null;
  }
};

/**
 * Increment a field on a Discord user document.
 *
 * @param id - Discord user ID.
 * @param field - The numeric field to increment.
 * @param amount - The amount to increment by (negative to decrement).
 * @returns Updated user document, or null if not found or on error.
 */
export const incDiscordUser = async (
  id: string,
  field: NumericUserField,
  amount: number,
): Promise<UserDocument | null> =>
  incUser({ discord_id: id }, field, amount, 'Discord User');

/**
 * Increment a field on a Twitch user document.
 *
 * @param id - Twitch user ID.
 * @param field - The numeric field to increment.
 * @param amount - The amount to increment by (negative to decrement).
 * @returns Updated user document, or null if not found or on error.
 */
export const incTwitchUser = async (
  id: string,
  field: NumericUserField,
  amount: number,
): Promise<UserDocument | null> =>
  incUser({ twitch_id: id }, field, amount, 'Twitch User');

/**
 * Set fields on a Discord user document.
 *
 * @param id - Discord user ID.
 * @param payload - Fields to set on the user document.
 * @returns Updated user document, or null on error.
 */
export const setDiscordUser = async (
  id: string,
  payload: Partial<User>,
): Promise<UserDocument | null> => setUser({ discord_id: id }, payload);

/**
 * Set fields on a Twitch user document.
 *
 * @param id - Twitch user ID.
 * @param payload - Fields to set on the user document.
 * @returns Updated user document, or null on error.
 */
export const setTwitchUser = async (
  id: string,
  payload: Partial<User>,
): Promise<UserDocument | null> => setUser({ twitch_id: id }, payload);

/**
 * Sets the subscriber field for members based on Twitch and Discord subscriber roles.
 *
 * @param guild - Guild object for the server.
 */
export const syncDiscordSubscribers = async (guild: Guild) => {
  const roleIds = [
    CONFIG.ROLES.SUBSCRIBER.DISCORD,
    CONFIG.ROLES.SUBSCRIBER.TWITCH,
  ];

  try {
    const members = await guild.members.fetch();

    const operations = members.map(member => {
      const isSubscriber = roleIds.some(roleId =>
        member.roles.cache.has(roleId),
      );

      return {
        updateOne: {
          filter: { discord_id: member.id },
          update: {
            $set: { subscriber: isSubscriber },
            $setOnInsert: {
              user_id: crypto.randomUUID(),
              discord_id: member.id,
              discord_username: member.user.username,
              discord_name: member.displayName,
            },
          },
          upsert: true,
        },
      };
    });

    await UserModel.bulkWrite(operations);
  } catch (error) {
    logger.error(
      { err: error, guildId: guild.id },
      'Failed to sync Discord subscribers',
    );
  }
};
