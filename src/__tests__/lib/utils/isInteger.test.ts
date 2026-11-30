import { isInteger } from '@/lib/utils';

describe('isInteger', () => {
  it('returns true for a positive integer string', () => {
    expect(isInteger('42')).toBe(true);
  });

  it('returns true for a negative integer string', () => {
    expect(isInteger('-10')).toBe(true);
  });

  it('returns true for zero', () => {
    expect(isInteger('0')).toBe(true);
  });

  it('returns false for a float string', () => {
    expect(isInteger('3.14')).toBe(false);
  });

  it('returns false for an empty string', () => {
    expect(isInteger('')).toBe(false);
  });

  it('returns false for alphabetic input', () => {
    expect(isInteger('abc')).toBe(false);
  });

  it('returns false for alphanumeric input', () => {
    expect(isInteger('12abc')).toBe(false);
  });

  it('returns false for a string with spaces', () => {
    expect(isInteger('1 2')).toBe(false);
  });
});
