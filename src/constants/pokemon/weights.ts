import { PokemonRarity } from '@parthenonlab/types';

/** Chance of each rarity being picked for an encounter. */
export const POKEMON_RARITY_WEIGHTS: Record<PokemonRarity, number> = {
  common: 0.45,
  uncommon: 0.25,
  rare: 0.2,
  'very rare': 0.07,
  legendary: 0.019,
  mythical: 0.011,
};

/** Whether an encounter is shiny. */
type ShinyRoll = 'normal' | 'shiny';

/** Chance of an encounter being shiny. */
export const POKEMON_SHINY_WEIGHTS: Record<ShinyRoll, number> = {
  normal: 0.9990234375,
  shiny: 0.0009765625, // 1 in 1024 chance
};

/** Chance of an encounter being shiny with the Shiny Charm. Not used yet. */
export const POKEMON_SHINY_CHARM_WEIGHTS: Record<ShinyRoll, number> = {
  normal: 0.998046875,
  shiny: 0.001953125, // 1 in 512 chance
};
