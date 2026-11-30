import {
  ActiveSpawn,
  PokeballType,
  Pokemon,
  PokemonGender,
} from '@parthenonlab/types';

/** The current spawn time, matched against each Pokémon's `activeSpawn` (which can also be `'both'`). */
export type SpawnTime = Exclude<ActiveSpawn, 'both'>;

export interface PokeballObject {
  type: PokeballType;
  emoji: string;
  label: string;
  multiplier: number;
}

/** An active encounter, kept in memory until it's caught, flees, or the user runs. */
export interface PokemonExplorePayload extends Pick<
  Pokemon,
  'id' | 'name' | 'rarity' | 'catchRate' | 'types'
> {
  attempts: number;
  gender: PokemonGender | null;
  variant: string;
  shiny: boolean;
  pokemonImage: string;
  pokemonIcon: string;
  authorIcon: string;
  /** The encounter's message, set once the reply is sent; deleting it cancels the encounter. */
  messageId?: string;
}
