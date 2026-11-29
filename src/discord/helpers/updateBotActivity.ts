import { ActivityType } from 'discord.js';

import { COPY } from '@/constants';
import { discord } from '@/lib/clients';

/** Position of the next activity in `COPY.ACTIVITIES`. */
let activityIndex = 1;

/** Cycle the bot's Discord activity status to the next entry in the activity list. */
export const updateBotActivity = () => {
  const activities = COPY.ACTIVITIES;
  const index = activityIndex % activities.length;

  discord.user?.setActivity({
    name: activities[index],
    type: ActivityType.Custom,
  });

  activityIndex = (index + 1) % activities.length;
};
