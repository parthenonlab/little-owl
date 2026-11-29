import { UserDocument } from '@parthenonlab/models';

import { getCurrency } from '@/lib/utils';
import { incTwitchUser } from '@/services/user';
import { isFeatureEnabled } from '@/state/settings';

import { say } from '../helpers/say';

export const onBonus = async (recipient: UserDocument, value: number) => {
  if (!isFeatureEnabled('bonus')) return;

  if (recipient.twitch_id) {
    await incTwitchUser(recipient.twitch_id, 'cash', value);

    await say(
      `${recipient.twitch_username} has received ${value} ${getCurrency(value)}`,
    );
  }

  return;
};
