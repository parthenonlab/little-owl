import { EXPLORE } from '@/constants/pokemon';
import { SpawnTime } from '@/interfaces/pokemon';

/**
 * Get the current spawn time, which decides the Pokémon that can appear in `/explore`.
 * Day: 4:00 AM – 5:59 PM | Night: 6:00 PM – 3:59 AM (hours set in `EXPLORE`)
 *
 * @returns `'day'` or `'night'`.
 */
export const getSpawnTime = (): SpawnTime => {
  const hour = new Date().getHours();

  return hour >= EXPLORE.DAY_START_HOUR && hour <= EXPLORE.DAY_END_HOUR
    ? 'day'
    : 'night';
};
