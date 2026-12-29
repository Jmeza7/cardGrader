import { describe, expect, it } from 'vitest';
import { computeGrade, isValidGrade, SUBGRADE_WEIGHTS, type Subgrades } from '../src/index.ts';

const grades = (centering: number, corners: number, edges: number, surface: number): Subgrades => ({
  centering,
  corners,
  edges,
  surface,
});

describe('computeGrade', () => {
  it('has weights that add up to 100', () => {
    expect(Object.values(SUBGRADE_WEIGHTS).reduce((a, b) => a + b)).toBe(100);
  });

  it.each([1, 5, 10])('returns %i when every subgrade is %i', (n) => {
    expect(computeGrade(grades(n, n, n, n))).toMatchObject({ finalGrade: n, capped: false });
  });

  it('caps the grade one point above the worst subgrade', () => {
    expect(computeGrade(grades(10, 10, 10, 6))).toEqual({
      weightedAverage: 8.8,
      roundedAverage: 9,
      worstSubgrade: 6,
      cap: 7,
      capped: true,
      finalGrade: 7,
    });
  });

  it('does not report a cap that changes nothing', () => {
    expect(computeGrade(grades(9, 9, 9, 8))).toMatchObject({
      roundedAverage: 9,
      cap: 9,
      capped: false,
      finalGrade: 9,
    });
  });

  it('never allows a cap above 10', () => {
    expect(computeGrade(grades(10, 10, 10, 10)).cap).toBe(10);
  });

  it('weights each subgrade differently', () => {
    expect(computeGrade(grades(7, 8, 8, 8)).weightedAverage).toBe(7.8);
    expect(computeGrade(grades(8, 7, 8, 8)).weightedAverage).toBe(7.75);
    expect(computeGrade(grades(8, 8, 7, 8)).weightedAverage).toBe(7.75);
    expect(computeGrade(grades(8, 8, 8, 7)).weightedAverage).toBe(7.7);
  });

  it('rounds halves up and anything lower down', () => {
    // 8*20 + 9*25 + 9*25 + 8*30 = 850
    expect(computeGrade(grades(8, 9, 9, 8))).toMatchObject({ weightedAverage: 8.5, finalGrade: 9 });
    // 9*20 + 9*25 + 8*25 + 8*30 = 845
    expect(computeGrade(grades(9, 9, 8, 8))).toMatchObject({ weightedAverage: 8.45, finalGrade: 8 });
  });

  it.each([0, 11, -1, 7.5, Number.NaN, Number.POSITIVE_INFINITY])('rejects a subgrade of %d', (bad) => {
    expect(() => computeGrade(grades(8, 8, bad, 8))).toThrow(/edges must be an integer/);
  });
});

describe('isValidGrade', () => {
  it('accepts integers from 1 to 10 only', () => {
    expect([0, 1, 10, 11, 9.5].map(isValidGrade)).toEqual([false, true, true, false, false]);
  });
});
