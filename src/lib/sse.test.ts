import { describe, expect, it } from 'vitest';
import { extractOutputText, parseSseFrames, visibleTextDelta } from './sse';

describe('SSE parser', () => {
  it('keeps an incomplete frame and ignores reasoning deltas', () => {
    const buffer = [
      'event: response.reasoning_summary_text.delta',
      'data: {"type":"response.reasoning_summary_text.delta","delta":"think"}',
      '',
      'event: response.output_text.delta',
      'data: {"type":"response.output_text.delta","delta":"答"}',
      '',
      'data: {"choices":[{"delta":{"reasoning_content":"hidden","content":"案"}}]}',
      '',
      'data: {"type":"response.output_text.delta","delta":"未完"',
    ].join('\n');

    const { frames, rest } = parseSseFrames(buffer);
    expect(rest).toContain('未完');
    expect(frames.map((frame) => visibleTextDelta(frame)).filter(Boolean)).toEqual(['答', '案']);
  });

  it('reads a non-streaming Responses payload and a chat completion', () => {
    expect(
      extractOutputText({
        output: [{ content: [{ type: 'output_text', text: '第一步' }] }],
      }),
    ).toBe('第一步');
    expect(extractOutputText({ choices: [{ message: { content: '讲解' } }] })).toBe('讲解');
    expect(extractOutputText({ output_text: '直接' })).toBe('直接');
  });
});
