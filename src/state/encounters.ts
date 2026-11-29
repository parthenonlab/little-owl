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
 * End every encounter. Used when explore is turned off, and by tests.
 *
 * @returns How many encounters were ended.
 */
export const clearEncounters = () => {
  const count = encounters.size;
  encounters.clear();
  return count;
};
