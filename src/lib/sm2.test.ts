import { describe, expect, it } from 'vitest';
import { addLocalDays, startOfLocalDay } from './dates';
import { applyReview, freshCard, isDue, isOverdue, MIN_EASE, nextEase } from './sm2';

const now = new Date(2026, 5, 15, 12, 0, 0).getTime();

describe('SM-2', () => {
  it('starts due today with the default ease', () => {
    const card = freshCard(now);
    expect(card.ease).toBe(2.5);
    expect(card.repetitions).toBe(0);
    expect(card.intervalDays).toBe(0);
    expect(card.dueAt).toBe(startOfLocalDay(now));
    expect(isDue(card, now)).toBe(true);
  });

  it('schedules 1 day, then 6, then round(interval × ease) after successive 懂了', () => {
    const first = applyReview(freshCard(now), 'good', now);
    expect(first.repetitions).toBe(1);
    expect(first.intervalDays).toBe(1);
    expect(first.ease).toBe(2.5);
    expect(first.dueAt).toBe(addLocalDays(startOfLocalDay(now), 1));
    expect(isDue(first, now)).toBe(false);

    const second = applyReview(first, 'good', first.dueAt + 3_600_000);
    expect(second.repetitions).toBe(2);
    expect(second.intervalDays).toBe(6);

    const third = applyReview(second, 'good', second.dueAt + 3_600_000);
    expect(third.repetitions).toBe(3);
    expect(third.intervalDays).toBe(15);
    expect(third.dueAt).toBe(addLocalDays(startOfLocalDay(second.dueAt + 3_600_000), 15));
  });

  it('resets a miss to tomorrow and lowers ease, never below 1.3', () => {
    const missed = applyReview(freshCard(now), 'again', now);
    expect(missed.repetitions).toBe(0);
    expect(missed.intervalDays).toBe(1);
    expect(missed.ease).toBeCloseTo(1.96, 5);
    expect(missed.dueAt).toBe(addLocalDays(startOfLocalDay(now), 1));

    let card = freshCard(now);
    for (let index = 0; index < 8; index += 1) card = applyReview(card, 'again', now);
    expect(card.ease).toBe(MIN_EASE);
    expect(nextEase(1.3, 1)).toBe(MIN_EASE);
  });

  it('keeps a failure from stretching the later successful interval', () => {
    const missed = applyReview(freshCard(now), 'again', now);
    const first = applyReview(missed, 'good', now);
    const second = applyReview(first, 'good', now);
    const third = applyReview(second, 'good', now);
    expect(third.intervalDays).toBe(Math.round(6 * missed.ease));
  });

  it('treats a card due at the start of today as due, and yesterday as overdue', () => {
    const today = { dueAt: startOfLocalDay(now) };
    const yesterday = { dueAt: addLocalDays(startOfLocalDay(now), -1) };
    expect(isDue(today, now)).toBe(true);
    expect(isOverdue(today, now)).toBe(false);
    expect(isOverdue(yesterday, now)).toBe(true);
  });
});
