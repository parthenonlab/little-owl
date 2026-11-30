/** Silver coin rewards and odds. Pokémon prices and capacities come from `@parthenonlab/core`. */
export const ECONOMY = {
  /** Twitch channel point rewards that convert to silver, by reward ID. */
  CHANNEL_POINTS: [
    { rewardId: 'af2d04b1-2cc6-4f09-a555-954ff7e3aadb', silver: 100 },
    { rewardId: 'a54efdc9-caa9-45ba-9d48-822333d4c30b', silver: 500 },
    { rewardId: '270d9a74-dd9d-43c5-861d-f8bd56a78fc6', silver: 1000 },
  ],
  /** Silver for each qualifying chat message. */
  CHAT_REWARD: {
    DISCORD: 1,
    DISCORD_ATTACHMENT: 2,
    TWITCH: 1,
  },
  CLAIM: {
    BASE: 250,
    BONUS: {
      DISCORD_SUB: 299,
      NITRO_BOOSTER: 499,
      TWITCH_TIER1: 599,
      TWITCH_TIER2: 999,
      TWITCH_TIER3: 2499,
    },
    COOLDOWN_MS: 24 * 60 * 60 * 1000,
  },
  GAMBLE: {
    WIN_PERCENT: 45,
  },
};
