/**
 * Checks whether a string is a whole number, which may be negative.
 *
 * @param value - The string to check.
 * @returns True if the string is a whole number, false otherwise.
 */
export const isInteger = (value: string): boolean => {
  const regex = /^-?\d+$/;
  return regex.test(value);
};
