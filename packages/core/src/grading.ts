import { SUBGRADE_KEYS, type SubgradeKey, type Subgrades } from './types.ts';

export const MIN_GRADE = 1;
export const MAX_GRADE = 10;

/** Percentage weight of each subgrade. They add up to 100. */
export const SUBGRADE_WEIGHTS: Readonly<Record<SubgradeKey, number>> = {
  centering: 20,
  corners: 25,
  edges: 25,
  surface: 30,
};

/** The final grade can be at most this many points above the worst subgrade. */
export const MAX_ABOVE_WORST = 1;

export interface GradeBreakdown {
  /** Weighted average before rounding, exact to two decimals. */
  weightedAverage: number;
  /** Weighted average rounded to the nearest integer, halves up. */
  roundedAverage: number;
  worstSubgrade: number;
  /** Highest final grade the worst subgrade allows. */
  cap: number;
  /** True when the cap lowered the grade. */
  capped: boolean;
  finalGrade: number;
}

export function isValidGrade(value: number): boolean {
  return Number.isInteger(value) && value >= MIN_GRADE && value <= MAX_GRADE;
}

/**
 * Final grade = weighted average rounded to an integer, but never more than
 * one point above the worst subgrade, so a single serious flaw is not hidden
 * by three good scores.
 */
export function computeGrade(subgrades: Subgrades): GradeBreakdown {
  for (const key of SUBGRADE_KEYS) {
    if (!isValidGrade(subgrades[key])) {
      throw new RangeError(
        `${key} must be an integer from ${MIN_GRADE} to ${MAX_GRADE}, got ${subgrades[key]}`,
      );
    }
  }

  // Integer arithmetic until the last step, so halves round predictably.
  const weightedSum = SUBGRADE_KEYS.reduce(
    (sum, key) => sum + subgrades[key] * SUBGRADE_WEIGHTS[key],
    0,
  );
  const roundedAverage = Math.floor((weightedSum + 50) / 100);
  const worstSubgrade = Math.min(...SUBGRADE_KEYS.map((key) => subgrades[key]));
  const cap = Math.min(MAX_GRADE, worstSubgrade + MAX_ABOVE_WORST);

  return {
    weightedAverage: weightedSum / 100,
    roundedAverage,
    worstSubgrade,
    cap,
    capped: roundedAverage > cap,
    finalGrade: Math.min(roundedAverage, cap),
  };
}
