import { User } from '@parthenonlab/types';

import { PC_BOX } from '@/constants/pokemon';

/**
 * Calculate the PC Box capacity for a user.
 *
 * Base capacity depends on subscriber status. Extra slots are granted if the user
 * has both Discord and Twitch accounts linked, and purchased box space (box_space) is added on top.
 *
 * @param user - User document fields needed to determine capacity.
 * @returns The total number of Pokemon slots available in the user's PC Box.
 */
export const getPCBoxCapacity = (
  user: Pick<User, 'subscriber' | 'discord_id' | 'twitch_id' | 'box_space'>,
): number => {
  const base = user.subscriber
    ? PC_BOX.SUBSCRIBER_CAPACITY
    : PC_BOX.BASE_CAPACITY;
  const linkedBonus =
    user.discord_id && user.twitch_id ? PC_BOX.LINKED_BONUS : 0;
  return base + linkedBonus + user.box_space;
};
