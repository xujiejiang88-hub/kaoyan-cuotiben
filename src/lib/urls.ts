export const DEFAULT_API_BASE = 'https://api.x.ai/v1';

/** Empty input means the default xAI base. Other values must be https, or localhost http. */
export function normalizeBaseUrl(input: string): string | null {
  const raw = input.trim();
  if (!raw) return DEFAULT_API_BASE;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  const local = url.hostname === 'localhost' || url.hostname === '127.0.0.1';
  if (url.protocol === 'https:' || (url.protocol === 'http:' && local)) {
    return raw.replace(/\/+$/, '');
  }
  return null;
}
