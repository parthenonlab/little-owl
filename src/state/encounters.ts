import { PokemonExplorePayload } from '@/interfaces/pokemon';

/** Active Pokémon encounters, keyed by Discord ID. Lost on restart. */
const encounters = new Map<string, PokemonExplorePayload>();

/**
 * Return the user's active encounter.
 *
 * @param discordId - The user's Discord ID.
 * @returns The encounter, or `undefined` if there is none.
 */
export const getEncounter = (discordId: string) => encounters.get(discordId);

/**
 * Check whether the user has an active encounter.
 *
 * @param discordId - The user's Discord ID.
 * @returns `true` if an encounter is active.
 */
export const hasEncounter = (discordId: string) => encounters.has(discordId);

/**
 * Start or replace the user's encounter.
 *
 * @param discordId - The user's Discord ID.
 * @param encounter - The encounter to store.
 */
export const setEncounter = (
  discordId: string,
  encounter: PokemonExplorePayload,
) => {
  encounters.set(discordId, encounter);
};

/**
 * End the user's encounter.
 *
 * @param discordId - The user's Discord ID.
 */
export const deleteEncounter = (discordId: string) => {
  encounters.delete(discordId);
};

/**
 * Save the message showing the user's encounter, so deleting it can cancel the encounter.
 *
 * @param discordId - The user's Discord ID.
 * @param messageId - The encounter message's ID.
 */
export const setEncounterMessage = (discordId: string, messageId: string) => {
  const encounter = encounters.get(discordId);
  if (encounter) encounter.messageId = messageId;
};

/**
 * Cancel the encounter shown in a deleted message, since it can no longer be finished.
 *
 * @param messageId - The deleted message's ID.
 * @returns `true` if an encounter was cancelled.
 */
export const cancelEncounterForMessage = (messageId: string) => {
  for (const [discordId, encounter] of encounters) {
    if (encounter.messageId !== messageId) continue;

    encounters.delete(discordId);
    return true;
  }

  return false;
};

/** Users with a ball throw in progress, so a double-click can't throw twice at once. */
const throwing = new Set<string>();

/**
 * Mark a throw as started for the user.
 *
 * @param discordId - The user's Discord ID.
 * @returns `false` if a throw is already in progress.
 */
export const startThrow = (discordId: string) => {
  if (throwing.has(discordId)) return false;

  throwing.add(discordId);
  return true;
};

/**
 * Check whether the user has a throw in progress.
 *
 * @param discordId - The user's Discord ID.
 * @returns `true` if a throw is in progress.
 */
export const isThrowing = (discordId: string) => throwing.has(discordId);

/**
 * Mark the user's throw as finished.
 *
 * @param discordId - The user's Discord ID.
 */
export const endThrow = (discordId: string) => {
  throwing.delete(discordId);
};

/**
 * End every encounter. Used when explore is turned off, and by tests.
 *
 * @returns How many encounters were ended.
 */
export const clearEncounters = () => {
  const count = encounters.size;
  encounters.clear();
  throwing.clear();
  return count;
};
