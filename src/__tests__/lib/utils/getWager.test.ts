import { getWager } from '@/lib/utils/getWager';

describe('getWager', () => {
  it('wagers the whole balance for "all"', () => {
    expect(getWager('all', NaN, 100)).toBe(100);
  });

  it('wagers half the balance, rounded, for "half"', () => {
    expect(getWager('half', NaN, 101)).toBe(51);
    expect(getWager('half', NaN, 1)).toBe(1);
  });

  it('wagers the given amount otherwise', () => {
    expect(getWager('25', 25, 100)).toBe(25);
    expect(getWager('500', 500, 100)).toBe(500);
  });
});
