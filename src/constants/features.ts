/**
 * Every feature that can be toggled with `/settings` in the admin server.
 * A feature missing from the stored settings is treated as off.
 */
export const FEATURES = [
  '8ball',
  'bonus',
  'claim',
  'coinflip',
  'explore',
  'fixvx',
  'gamble',
  'give',
  'help',
  'inventory',
  'leaderboard',
  'link',
  'live_alert',
  'points',
  'pokedex',
  'profile',
  'shop',
  'star',
] as const;
