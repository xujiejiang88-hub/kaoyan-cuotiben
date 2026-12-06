import { describe, expect, it } from 'vitest';
import { daysUntilExam, formatDue, startOfLocalDay } from './dates';

describe('dates', () => {
  it('counts whole local days until 19 Dec 2026', () => {
    expect(daysUntilExam(new Date(2026, 11, 6, 23, 30))).toBe(13);
    expect(daysUntilExam(new Date(2026, 11, 19, 8, 0))).toBe(0);
    expect(daysUntilExam(new Date(2026, 11, 21, 8, 0))).toBe(-2);
  });

  it('labels due days from the local calendar', () => {
    const now = new Date(2026, 5, 15, 18, 0).getTime();
    expect(formatDue(startOfLocalDay(now), now)).toBe('今天');
    expect(formatDue(startOfLocalDay(now) - 86_400_000, now)).toBe('逾期 1 天');
    expect(formatDue(startOfLocalDay(now) + 86_400_000, now)).toBe('明天');
  });
});
