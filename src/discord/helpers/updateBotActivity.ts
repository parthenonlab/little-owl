import { ActivityType } from 'discord.js';

import { COPY } from '@/constants';
import { discord } from '@/lib/clients';

const ACTIVITIES = [
  'She might be an AI...',
  'Watching Athena VODs',
  'I need a lot of coffee',
  'Good luck today!',
  'Processing 1s and 0s',
  'Compiling some Athena code',
  'Lowkey watching everyone gamble',
  'When Athena goes live <3',
  'Those keyboard clicks tho...',
  `Did someone say ${COPY.CURRENCY.PLURAL}?`,
];

/** Position of the next activity in `ACTIVITIES`. */
let activityIndex = 1;

/** Cycle the bot's Discord activity status to the next entry in the activity list. */
export const updateBotActivity = () => {
  const index = activityIndex % ACTIVITIES.length;

  discord.user?.setActivity({
    name: ACTIVITIES[index],
    type: ActivityType.Custom,
  });

  activityIndex = (index + 1) % ACTIVITIES.length;
};
