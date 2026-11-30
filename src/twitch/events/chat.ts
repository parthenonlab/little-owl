import { EventSubChannelChatMessageEvent } from '@twurple/eventsub-base';

import {
  findOrCreateTwitchUser,
  getUserByTwitchUsername,
  incCash,
  setTwitchAccount,
} from '@parthenonlab/services';

import { COPY, ECONOMY, EMOTES, URLS } from '@/constants';
import { log } from '@/discord/helpers';
import { getCurrency, isInteger, parseSubMonths } from '@/lib/utils';
import { isFeatureEnabled } from '@/state/settings';
import { getTwitchIds, incChatCount } from '@/state/twitch';

import { onBonus, onGamble, onGive } from '../commands';
import { say } from '../helpers/say';

import { onCheer } from './cheer';

const TEXT = {
  /** Twitch-only commands. Shared Discord/Twitch command names are in `COPY.COMMAND_NAMES`. */
  COMMANDS: {
    COMMANDS: 'commands',
    HUG: 'hug',
    LURK: 'lurk',
  },
  /** `!name` replies with the link or code. */
  INFO: {
    discord: 'https://discord.gg/EMsfWqk',
    dstmods: 'https://steamcommunity.com/workshop/filedetails/?id=1783032105',
    steam: 'https://steamcommunity.com/id/AthenaUS',
    switch: 'SW-8136-7007-4521',
    twitter: 'https://x.com/AthenaUS',
    web: URLS.HOME,
  } as Record<string, string>,
};

/** Every `!command` the bot responds to. */
const COMMANDS = [
  ...Object.values(COPY.COMMAND_NAMES),
  ...Object.values(TEXT.COMMANDS),
  ...Object.keys(TEXT.INFO),
];

/** Other bots in chat; their messages are ignored. */
const IGNORE_LIST = [
  'commanderroot',
  'nightbot',
  'streamelements',
  'streamlabs',
];

/**
 * Handle a Twitch chat message: log cheers, sync sub months from the badge, convert
 * channel point rewards, run `!commands`, and otherwise count and reward the message.
 *
 * @param event - The chat message event.
 */
export const onChat = async (event: EventSubChannelChatMessageEvent) => {
  const { chatterDisplayName, chatterId, chatterName } = event;
  const message = event.messageText;

  if (chatterId === getTwitchIds().botId) return;
  if (IGNORE_LIST.includes(chatterName)) return;

  if (event.isCheer) return onCheer(event);

  const user = await findOrCreateTwitchUser({
    id: chatterId,
    username: chatterName,
  });

  const subMonths = parseSubMonths(event.getBadgeInfo('subscriber'));

  // The username is only stored on creation, so save renames for lookups like `!give`
  const isRenamed = user.twitch?.username !== chatterName;
  const isMoreMonths = subMonths > (user.twitch?.cumulative_months ?? 0);

  if (isRenamed || isMoreMonths) {
    await setTwitchAccount(chatterId, {
      ...(isRenamed && { username: chatterName }),
      ...(isMoreMonths && { cumulative_months: subMonths }),
    });
  }

  const redeemId = event.rewardId;

  if (redeemId) {
    const reward = ECONOMY.CHANNEL_POINTS.find(
      ({ rewardId }) => rewardId === redeemId,
    );

    if (!reward) return;

    log({
      type: 'accounts',
      description: `${chatterName} has claimed ${reward.silver} channel points to ${reward.silver} ${COPY.CURRENCY.PLURAL}!`,
    });

    await incCash({ twitch_id: chatterId }, reward.silver);
    return;
  }

  if (message.startsWith('!')) {
    const args = message.slice(1).split(' ');
    const command = args.shift()?.toLowerCase();

    if (!command) return;
    if (!COMMANDS.includes(command)) return;

    // Commands without arguments

    if (command === COPY.COMMAND_NAMES.POINTS) {
      if (!isFeatureEnabled('points')) return;
      return say(
        `${chatterDisplayName} you have ${user.cash} ${getCurrency(user.cash)}`,
      );
    }

    const info = TEXT.INFO[command];

    if (info) {
      return say(info);
    }

    if (command === TEXT.COMMANDS.LURK) {
      return say(
        `${chatterDisplayName} has disappeared into the shadows ${EMOTES.LURK.DEFAULT}`,
      );
    }

    if (command === TEXT.COMMANDS.COMMANDS) {
      return say(URLS.COMMANDS);
    }

    // Commands with at least one argument

    if (command === COPY.COMMAND_NAMES.GAMBLE) {
      return onGamble(user, args);
    }

    // Commands with a @recipient

    const recipientName = args[0]?.startsWith('@') ? args[0].slice(1) : null;

    if (!recipientName) return;

    if (command === TEXT.COMMANDS.HUG) {
      return say(
        `${EMOTES.HUG.LEFT} ${chatterDisplayName} hugs ${recipientName} ${EMOTES.HUG.RIGHT}`,
      );
    }

    // Commands with a @recipient and an amount

    const amount = args[1];

    if (!isInteger(amount)) return;

    const value = parseInt(args[1], 10);

    if (value < 1) return;

    const recipient = await getUserByTwitchUsername(recipientName);

    if (!recipient) return;

    if (command === COPY.COMMAND_NAMES.GIVE) {
      return onGive(user, recipient, value);
    }

    if (command === COPY.COMMAND_NAMES.BONUS) {
      if (chatterId !== event.broadcasterId) return;
      return onBonus(recipient, value);
    }
  }

  // Not a command: count it toward the next reminder and reward real messages

  incChatCount();

  const words = message.split(/ +/g);
  const pattern = /[A-Za-z].{2,}/;

  const isValid = words.length > 2 && words.some(word => pattern.test(word));

  if (!isValid) return;

  await incCash({ twitch_id: chatterId }, ECONOMY.CHAT_REWARD.TWITCH);
};
