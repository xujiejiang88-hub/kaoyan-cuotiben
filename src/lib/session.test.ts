import { describe, expect, it } from 'vitest';
import { advanceQueue } from './session';

describe('review session queue', () => {
  it('drops a card after 懂了 and requeues a miss twice', () => {
    const first = advanceQueue(['a', 'b'], 'again', {});
    expect(first.requeued).toBe(true);
    expect(first.queue).toEqual(['b', 'a']);
    expect(first.againCounts.a).toBe(1);

    const second = advanceQueue(first.queue, 'good', first.againCounts);
    expect(second.queue).toEqual(['a']);
    expect(second.requeued).toBe(false);

    const third = advanceQueue(second.queue, 'again', second.againCounts);
    expect(third.requeued).toBe(true);
    expect(third.queue).toEqual(['a']);
    expect(third.againCounts.a).toBe(2);

    const fourth = advanceQueue(third.queue, 'again', third.againCounts);
    expect(fourth.requeued).toBe(false);
    expect(fourth.queue).toEqual([]);
    expect(fourth.againCounts.a).toBe(3);
  });
});
