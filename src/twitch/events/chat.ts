import { EventSubChannelChatMessageEvent } from '@twurple/eventsub-base';

import { COPY, ECONOMY, EMOTES, URLS } from '@/constants';

import { log } from '@/discord/helpers';
import { getCurrency, isNumber, parseSubMonths } from '@/lib/utils';

import {
  findOrCreateTwitchUser,
  getTwitchUserByName,
  incTwitchUser,
  setTwitchUser,
} from '@/services/user';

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
    bsky: 'https://bsky.app/profile/athenaus.io',
    discord: 'https://discord.gg/EMsfWqk',
    dstmods: 'https://steamcommunity.com/workshop/filedetails/?id=1783032105',
    steam: 'https://steamcommunity.com/id/AthenaUS',
    switch: 'SW-8136-7007-4521',
    web: 'https://parthenon.app',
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

export const onChat = async (event: EventSubChannelChatMessageEvent) => {
  const { chatterDisplayName, chatterId, chatterName } = event;
  const message = event.messageText;

  if (chatterId === getTwitchIds().botId) return;
  if (IGNORE_LIST.includes(chatterName)) return;

  if (event.isCheer) return onCheer(event);

  const user = await findOrCreateTwitchUser(chatterId, chatterName);
  if (!user) return;

  const subMonths = parseSubMonths(event.getBadgeInfo('subscriber'));

  if (subMonths > user.sub_months) {
    await setTwitchUser(chatterId, { sub_months: subMonths });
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

    await incTwitchUser(chatterId, 'cash', reward.silver);
    return;
  }

  if (message.startsWith('!')) {
    const args = message.slice(1).split(' ');
    const command = args.shift()?.toLowerCase();

    if (!command) return;
    if (!COMMANDS.includes(command)) return;

    // commands that do not expect an argument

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

    // commands that expect at least one (1) argument

    if (command === COPY.COMMAND_NAMES.GAMBLE) {
      return onGamble(user, args);
    }

    // commands that expect a recipient in the argument

    const recipientName = args[0]?.startsWith('@') ? args[0].slice(1) : null;

    if (!recipientName) return;

    if (command === TEXT.COMMANDS.HUG) {
      return say(
        `${EMOTES.HUG.LEFT} ${chatterDisplayName} hugs ${recipientName} ${EMOTES.HUG.RIGHT}`,
      );
    }

    // commands that expect a recipient and value in the arguments

    const amount = args[1];

    if (!isNumber(amount)) return;

    const value = parseInt(args[1], 10);

    if (value < 1) return;

    const recipient = await getTwitchUserByName(recipientName);

    if (!recipient) return;

    if (command === COPY.COMMAND_NAMES.GIVE) {
      return onGive(user, recipient, value);
    }

    if (command === COPY.COMMAND_NAMES.BONUS) {
      if (chatterId !== event.broadcasterId) return;
      return onBonus(recipient, value);
    }
  }

  // if message is not a command

  incChatCount();

  const words = message.split(/ +/g);
  const pattern = /[A-Za-z].{2,}/;

  const isValid = words.length > 2 && words.some(word => pattern.test(word));

  if (!isValid) return;

  await incTwitchUser(chatterId, 'cash', ECONOMY.CHAT_REWARD.TWITCH);
};
