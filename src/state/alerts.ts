/** When the stream alert cooldown ends, in milliseconds since the epoch. */
let streamAlertCooldownUntil = 0;

/**
 * Return when the stream alert cooldown ends.
 *
 * @returns A timestamp in milliseconds; `0` if no alert has been sent.
 */
export const getStreamAlertCooldown = () => streamAlertCooldownUntil;

/**
 * Set when the stream alert cooldown ends.
 *
 * @param until - A timestamp in milliseconds.
 */
export const setStreamAlertCooldown = (until: number) => {
  streamAlertCooldownUntil = until;
};

/** Clear the stream alert cooldown. For tests. */
export const resetAlerts = () => {
  streamAlertCooldownUntil = 0;
};
