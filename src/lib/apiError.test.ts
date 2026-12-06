import { describe, expect, it } from 'vitest';
import { errorFromStatus } from './apiError';

describe('API errors', () => {
  it('maps auth, rate limit, and unknown model bodies', () => {
    expect(errorFromStatus(401, { code: 'unauthenticated', error: 'No credentials presented.' }).kind).toBe('auth');
    expect(errorFromStatus(401, { error: { message: 'Incorrect API key' } }).message).toContain('Incorrect API key');
    expect(errorFromStatus(429, { error: 'slow down' }, '12').message).toContain('12');
    expect(errorFromStatus(404, { error: 'The model grok-old does not exist' }).kind).toBe('model');
    expect(errorFromStatus(500, { error: { message: 'upstream' } }).message).toContain('upstream');
  });
});
