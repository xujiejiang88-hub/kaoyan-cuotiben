import { describe, expect, it } from 'vitest';
import { buildExamples } from '../data/examples';
import { previewText } from './preview';

describe('preview text', () => {
  it('turns example formulas into something readable on a card', () => {
    const [math, chem, eng] = buildExamples(Date.parse('2026-12-06T04:00:00Z'));
    expect(previewText(math.stem, false)).toBe('求极限 lim(x → 0) (1-cos x)/(x²)');
    expect(previewText(chem.stem, false)).toContain('ΔU = 0');
    expect(previewText(chem.stem, false)).not.toContain('\\');
    expect(previewText(eng.stem, false)).toContain('10°C');
    expect(previewText(eng.stem, false)).toContain('rule of thumb');
    expect(previewText('', true)).toBe('（照片题）');
  });
});
