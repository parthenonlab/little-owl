import { PokeballType } from '@parthenonlab/types';

/** Stock left in the shop, by ball type. */
export type ShopState = Record<PokeballType, number>;
