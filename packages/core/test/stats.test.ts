import { describe, expect, it } from 'vitest';
import { median } from '../src/index.ts';

describe('median', () => {
  it('returns null for an empty list', () => expect(median([])).toBeNull());
  it('returns the only value', () => expect(median([42])).toBe(42));
  it('returns the middle value of an odd list', () => expect(median([9, 1, 5])).toBe(5));
  it('averages the two middle values of an even list', () => expect(median([1, 10, 2, 5])).toBe(3.5));
  it('sorts numerically, not alphabetically', () => expect(median([100, 9, 20])).toBe(20));
  it('is not dragged by outliers', () => expect(median([10, 11, 12, 13, 9999])).toBe(12));
  it('does not modify its input', () => {
    const values = [3, 1, 2];
    median(values);
    expect(values).toEqual([3, 1, 2]);
  });
});
