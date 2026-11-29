import { TwitchReminder } from '@/interfaces/twitch';

import { CONFIG } from './config';
import { EMOTES } from './emojis';
import { URLS } from './urls';

export const COPY = {
  ACTIVITIES: [
    'She might be an AI...',
    'Watching Athena VODs',
    'I need a lot of coffee',
    'Good luck today!',
    'Processing 1s and 0s',
    'Compiling some Athena code',
    'Lowkey watching everyone gamble',
    'When Athena goes live <3',
    'Those keyboard clicks tho...',
    `Did someone say ${CONFIG.CURRENCY.PLURAL}?`,
  ],
  DISABLED: 'This command is not enabled in the server.',
  BONUS: {
    NAME: 'bonus',
    DESCRIPTION: `[Admin] Bonus reward ${CONFIG.CURRENCY.PLURAL} to a user`,
    OPTION1_NAME: 'user',
    OPTION1_DESCRIPTION: '[Admin] Enter recipient username',
    OPTION2_NAME: 'amount',
    OPTION2_DESCRIPTION: '[Admin] Enter a specific amount to give',
  },
  CLAIM: {
    NAME: 'claim',
    DESCRIPTION: `Claim your daily ${CONFIG.CURRENCY.PLURAL}`,
  },
  COINFLIP: {
    NAME: 'coinflip',
    DESCRIPTION: 'Flip a coin!',
  },
  COMMANDS: {
    NAME: 'commands',
  },
  EIGHTBALL: {
    NAME: '8ball',
    DESCRIPTION: 'Play a game of Magic 8-Ball',
    OPTION_NAME: 'question',
    OPTION_DESCRIPTION: 'Enter your question.',
    RESPONSES: [
      'It is certain.',
      'It is decidedly so.',
      'Without a doubt.',
      'Yes - definitely.',
      'You may rely on it.',
      'As I see it, yes.',
      'Most likely.',
      'For sure.',
      'Yes.',
      'Signs point to yes.',
      'Reply hazy, try again.',
      'Ask again later.',
      'Better not tell you now.',
      'Cannot predict now.',
      'Concentrate and ask again.',
      "Don't count on it.",
      'My reply is no.',
      'No.',
      'Outlook not so good.',
      'Very doubtful.',
    ],
  },
  ERROR: {
    EXPIRED: 'This interaction has expired.',
    GENERIC: 'Something went wrong. Please try again later.',
  },
  EXPLORE: {
    NAME: 'explore',
    DESCRIPTION: 'Explore the wild and find some Pokemon!',
  },
  GAMBLE: {
    NAME: 'gamble',
    DESCRIPTION: `Play your ${CONFIG.CURRENCY.PLURAL} for a chance to double it`,
    OPTION_NAME: 'amount',
    OPTION_DESCRIPTION: 'Enter a specific amount, "all" or "half"',
  },
  GIVE: {
    NAME: 'give',
    DESCRIPTION: `Give ${CONFIG.CURRENCY.PLURAL} to another user`,
    OPTION1_NAME: 'user',
    OPTION1_DESCRIPTION: 'Enter recipient username',
    OPTION2_NAME: 'amount',
    OPTION2_DESCRIPTION: 'Enter a specific amount to give',
  },
  HELP: {
    NAME: 'help',
    DESCRIPTION: 'Display official links for commands and FAQ',
  },
  HUG: {
    NAME: 'hug',
  },
  INFO: {
    discord: 'https://discord.gg/EMsfWqk',
    dstmods: 'https://steamcommunity.com/workshop/filedetails/?id=1783032105',
    steam: 'https://steamcommunity.com/id/AthenaUS',
    switch: 'SW-8136-7007-4521',
    bsky: 'https://bsky.app/profile/athenaus.io',
    web: 'https://parthenon.app',
  } as { [key: string]: string },
  INVENTORY: {
    NAME: 'inventory',
    DESCRIPTION: 'Check your inventory',
  },
  LEADERBOARD: {
    NAME: 'leaderboard',
    DESCRIPTION: `Display a leaderboard based on amount of ${CONFIG.CURRENCY.PLURAL}`,
  },
  LINK: {
    NAME: 'link',
    DESCRIPTION: `Link your Twitch account to merge your ${CONFIG.CURRENCY.PLURAL}!`,
    OPTION_NAME: 'code',
    OPTION_DESCRIPTION: 'Enter the account link code',
    RESPONSES: {
      INVALID: `Invalid code. Login at ${URLS.HOME} via Twitch to get the right code.`,
      LINKED_TWITCH:
        'This Twitch account is already linked with another Discord account.',
      LINKED_DISCORD:
        'Your account is already linked with another Twitch account.',
      SUCCESS: 'Success! Your accounts are now linked.',
    },
  },
  LURK: {
    NAME: 'lurk',
  },
  POINTS: {
    NAME: 'points',
    DESCRIPTION: `Display the amount of ${CONFIG.CURRENCY.PLURAL} you have`,
  },
  POKEDEX: {
    NAME: 'pokedex',
    DESCRIPTION: 'View your Pokédex on Parthenon!',
  },
  PROFILE: {
    NAME: 'profile',
    DESCRIPTION: 'Display your profile',
  },
  SETTINGS: {
    NAME: 'settings',
    DESCRIPTION: '[Admin] View or toggle bot features',
    ADMIN_ONLY: 'This command is only available in the admin server.',
    VIEW_NAME: 'view',
    VIEW_DESCRIPTION: 'List every feature and whether it is on',
    TOGGLE_NAME: 'toggle',
    TOGGLE_DESCRIPTION: 'Turn a feature on or off',
    OPTION1_NAME: 'feature',
    OPTION1_DESCRIPTION: 'Feature to change',
    OPTION2_NAME: 'enabled',
    OPTION2_DESCRIPTION: 'Whether the feature should be on',
  },
  SHOP: {
    NAME: 'shop',
    DESCRIPTION: `Browse the shop and buy items with your ${CONFIG.CURRENCY.PLURAL}!`,
  },
  SLEEP: {
    NAME: 'sleep',
    DESCRIPTION: 'Sleep time for Little Owl',
  },
  STAR: {
    NAME: 'star',
    DESCRIPTION: 'Give a star as a form of endorsement',
    OPTION_NAME: 'user',
    OPTION_DESCRIPTION: 'Enter recipient username',
  },
  TWITCH_REMINDERS: [
    { message: `Reminder: You're awesome! ${EMOTES.REMINDER.POSITIVITY}` },
    {
      message:
        'Check out our community website: https://parthenon.app. Link with your Discord account to play and earn points!',
    },
    {
      message:
        'Enjoying the stream? Drop a follow to get notified next time Athena goes live!',
    },
    {
      message:
        'Earn points by chatting! Type !gamble to try your luck, or !give to share with friends.',
    },
    {
      message: `Want to play Overwatch with Athena? Redeem "Join QP Only" in the channel points to hop in! ${EMOTES.REDEEM.QUICKPLAY}`,
      game: CONFIG.TWITCH.GAMES.OVERWATCH,
    },
    {
      message:
        'Athena streams are rage-free and lurker-friendly! Thank you for your support.',
    },
    {
      message: `Subscribers can redeem "Join QP + Ranked" to queue with Athena in Overwatch competitive! (Rules apply) ${EMOTES.REDEEM.COMPETITIVE}`,
      game: CONFIG.TWITCH.GAMES.OVERWATCH,
    },
  ] as TwitchReminder[],
};
