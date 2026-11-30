import { PokeballObject } from '@/interfaces/pokemon';
import { ShopState } from '@/interfaces/shop';

import { EMOJIS } from '../emojis';

/** Shop stock after a restock, and when the shop is first created. */
export const DEFAULT_SHOP_STATE: ShopState = {
  pokeball: 250,
  greatball: 100,
  ultraball: 50,
  masterball: 1,
};

/** Poké Balls sold in the shop and thrown in `/explore`, in display order. */
export const POKEBALLS: PokeballObject[] = [
  {
    type: 'pokeball',
    emoji: EMOJIS.POKEMON.POKEBALL,
    label: 'Poké Balls',
    multiplier: 1,
  },
  {
    type: 'greatball',
    emoji: EMOJIS.POKEMON.GREATBALL,
    label: 'Great Balls',
    multiplier: 1.8,
  },
  {
    type: 'ultraball',
    emoji: EMOJIS.POKEMON.ULTRABALL,
    label: 'Ultra Balls',
    multiplier: 2.5,
  },
  {
    type: 'masterball',
    emoji: EMOJIS.POKEMON.MASTERBALL,
    label: 'Master Balls',
    multiplier: Infinity,
  },
];
