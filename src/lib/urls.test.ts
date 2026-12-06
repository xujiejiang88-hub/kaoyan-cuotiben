import { describe, expect, it } from 'vitest';
import { DEFAULT_API_BASE, normalizeBaseUrl } from './urls';
import { supportsEffort, supportsVision } from './settings';

describe('API base URL', () => {
  it('defaults to api.x.ai and rejects plain http hosts', () => {
    expect(normalizeBaseUrl('')).toBe(DEFAULT_API_BASE);
    expect(normalizeBaseUrl(' https://api.x.ai/v1/ ')).toBe('https://api.x.ai/v1');
    expect(normalizeBaseUrl('http://127.0.0.1:8787/')).toBe('http://127.0.0.1:8787');
    expect(normalizeBaseUrl('http://evil.example/v1')).toBeNull();
    expect(normalizeBaseUrl('not a url')).toBeNull();
  });

  it('only treats documented grok-4.7 ids as vision models', () => {
    expect(supportsVision('grok-4.7')).toBe(true);
    expect(supportsVision('grok-4.7-latest')).toBe(true);
    expect(supportsVision('grok-4.3')).toBe(false);
    expect(supportsEffort('grok-4.3')).toBe(true);
    expect(supportsEffort('grok-4.20-0309-reasoning')).toBe(false);
  });
});
