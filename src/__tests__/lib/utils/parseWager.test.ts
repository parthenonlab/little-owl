import { parseWager } from '@/lib/utils/parseWager';

describe('parseWager', () => {
  it('wagers the whole balance for "all"', () => {
    expect(parseWager('all', 100)).toBe(100);
  });

  it('wagers half the balance, rounded, for "half"', () => {
    expect(parseWager('half', 101)).toBe(51);
    expect(parseWager('half', 1)).toBe(1);
  });

  it('ignores case and surrounding spaces', () => {
    expect(parseWager(' ALL ', 100)).toBe(100);
    expect(parseWager('Half', 100)).toBe(50);
  });

  it('wagers the given whole number otherwise', () => {
    expect(parseWager('25', 100)).toBe(25);
    expect(parseWager('500', 100)).toBe(500);
    expect(parseWager('-5', 100)).toBe(-5);
  });

  it('returns null for anything else', () => {
    expect(parseWager('', 100)).toBeNull();
    expect(parseWager('abc', 100)).toBeNull();
    expect(parseWager('2.5', 100)).toBeNull();
  });
});
