import { COPY } from '@/constants';

/**
 * Returns the singular or plural currency label based on the value.
 *
 * @param value - The amount of currency.
 * @returns The singular label for exactly 1, otherwise the plural (e.g. "0 silver coins").
 */
export const getCurrency = (value: number): string => {
  return value === 1 ? COPY.CURRENCY.SINGLE : COPY.CURRENCY.PLURAL;
};
