/**
 * Selects a random key from an object based on its weights.
 *
 * @param toRandomize - Object of weights, where each key is an option and each value is a non-negative number.
 * @returns The selected key.
 */
export const weightedRandom = <K extends string>(
  toRandomize: Record<K, number>,
): K => {
  const keys = (toRandomize ? Object.keys(toRandomize) : []) as K[];

  if (keys.length === 0) {
    throw new Error('weightedRandom requires a non-empty object');
  }

  let sum = 0;
  for (const key of keys) {
    const value = toRandomize[key];
    if (typeof value !== 'number' || Number.isNaN(value)) {
      throw new Error('weightedRandom values must be valid numbers');
    }
    if (value < 0) {
      throw new Error('weightedRandom values must be non-negative');
    }
    sum += value;
  }

  if (sum === 0) {
    throw new Error('weightedRandom requires at least one positive weight');
  }

  const r = Math.random() * sum;
  let cumulative = 0;

  for (const key of keys) {
    cumulative += toRandomize[key];
    if (r < cumulative) {
      return key;
    }
  }

  // Fallback: numeric precision can cause rounding to exactly sum
  return keys[keys.length - 1];
};
