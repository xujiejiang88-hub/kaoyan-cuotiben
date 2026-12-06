import type { ReviewOutcome } from '../types';

export const MAX_AGAIN_IN_SESSION = 2;

/**
 * The card being answered is queue[0].
 * "懂了" drops it. "还是错" appends it again while the failure count,
 * including this one, is still within maxRepeats (default 2). The next
 * miss drops it, so a stuck card cannot loop. SM-2 scheduling is separate.
 */
export function advanceQueue(
  queue: readonly string[],
  outcome: ReviewOutcome,
  againCounts: Readonly<Record<string, number>>,
  maxRepeats = MAX_AGAIN_IN_SESSION,
): { queue: string[]; againCounts: Record<string, number>; requeued: boolean } {
  const [current, ...rest] = queue;
  if (!current) return { queue: [...queue], againCounts: { ...againCounts }, requeued: false };
  if (outcome === 'good') return { queue: rest, againCounts: { ...againCounts }, requeued: false };

  const seen = againCounts[current] ?? 0;
  const nextCounts = { ...againCounts, [current]: seen + 1 };
  if (seen + 1 <= maxRepeats) {
    return { queue: [...rest, current], againCounts: nextCounts, requeued: true };
  }
  return { queue: rest, againCounts: nextCounts, requeued: false };
}
