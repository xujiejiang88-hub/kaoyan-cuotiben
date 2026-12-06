import { addLocalDays, startOfLocalDay } from './dates';
import type { ReviewOutcome } from '../types';

/**
 * SM-2 (SuperMemo 2) with a two-button map:
 * 懂了 → quality 4, 还是错 → quality 1.
 *
 * Ease is updated first. A failing grade resets repetitions and schedules
 * the next calendar day (this notebook reviews by day, not by minutes).
 * The first success is 1 day, the second is 6 days, and later intervals
 * are round(previous × ease). Ease never drops below 1.3.
 */
export const DEFAULT_EASE = 2.5;
export const MIN_EASE = 1.3;
export const GOOD_QUALITY = 4;
export const AGAIN_QUALITY = 1;

export interface SrsState {
  ease: number;
  intervalDays: number;
  repetitions: number;
  dueAt: number;
}

export function qualityFor(outcome: ReviewOutcome): number {
  return outcome === 'good' ? GOOD_QUALITY : AGAIN_QUALITY;
}

export function nextEase(ease: number, quality: number): number {
  const next = ease + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
  return Math.max(MIN_EASE, roundEase(next));
}

function roundEase(ease: number): number {
  return Math.round(ease * 1000) / 1000;
}

export function freshCard(now: number): SrsState {
  return {
    ease: DEFAULT_EASE,
    intervalDays: 0,
    repetitions: 0,
    dueAt: startOfLocalDay(now),
  };
}

export function applyReview(card: SrsState, outcome: ReviewOutcome, now: number): SrsState {
  const quality = qualityFor(outcome);
  const ease = nextEase(card.ease, quality);
  let repetitions = card.repetitions;
  let intervalDays = card.intervalDays;

  if (quality < 3) {
    repetitions = 0;
    intervalDays = 1;
  } else if (repetitions === 0) {
    intervalDays = 1;
    repetitions += 1;
  } else if (repetitions === 1) {
    intervalDays = 6;
    repetitions += 1;
  } else {
    intervalDays = Math.max(1, Math.round(intervalDays * ease));
    repetitions += 1;
  }

  return {
    ease,
    intervalDays,
    repetitions,
    dueAt: addLocalDays(startOfLocalDay(now), intervalDays),
  };
}

export function isDue(card: { dueAt: number }, now: number): boolean {
  return card.dueAt <= now;
}

export function isOverdue(card: { dueAt: number }, now: number): boolean {
  return card.dueAt < startOfLocalDay(now);
}
