export const INVENTORY = {
  DEFAULT_CAPACITY: 5,
  DEFAULT_POKEBALLS: 3,
  MAX_CAPACITY: 30,
  /** Price of the next +1 slot upgrade, by current capacity. Checked from the top down. */
  UPGRADE_PRICES: [
    { minCapacity: 25, price: 1500 },
    { minCapacity: 20, price: 1250 },
    { minCapacity: 15, price: 1000 },
    { minCapacity: 10, price: 750 },
    { minCapacity: 0, price: 500 },
  ],
};

export const PC_BOX = {
  BASE_CAPACITY: 30,
  SUBSCRIBER_CAPACITY: 300,
  /** Extra slots for users with both Discord and Twitch linked. */
  LINKED_BONUS: 50,
};
