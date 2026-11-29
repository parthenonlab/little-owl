import { EXPLORE } from '@/constants/pokemon';
import { ActiveSpawn } from '@/interfaces/pokemon';

/**
 * Returns the current active spawn window based on the hour of day.
 * Day: 4:00 AM – 5:59 PM | Night: 6:00 PM – 3:59 AM (hours set in `EXPLORE`)
 *
 * @returns The current active spawn time
 */
export const getActiveSpawn = (): ActiveSpawn => {
  const hour = new Date().getHours();

  return hour >= EXPLORE.DAY_START_HOUR && hour <= EXPLORE.DAY_END_HOUR
    ? 'day'
    : 'night';
};
