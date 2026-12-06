import type { Effort, ThemeChoice } from '../types';
import { DEFAULT_API_BASE, normalizeBaseUrl } from './urls';

export const DEFAULT_MODEL = 'grok-4.7';

export interface AppSettings {
  model: string;
  effort: Effort;
  baseUrl: string;
  theme: ThemeChoice;
}

export interface KnownModel {
  id: string;
  label: string;
  vision: boolean;
  effort: boolean;
}

/** Text models listed on docs.x.ai/developers/models as of 2026-12-06. */
export const KNOWN_MODELS: readonly KnownModel[] = [
  { id: 'grok-4.7', label: 'grok-4.7 · 推荐，能识图', vision: true, effort: true },
  { id: 'grok-4.6', label: 'grok-4.6 · 文本', vision: false, effort: true },
  { id: 'grok-4.5', label: 'grok-4.5 · 文本', vision: false, effort: true },
  { id: 'grok-4.3', label: 'grok-4.3 · 文本，更便宜', vision: false, effort: true },
  { id: 'grok-4.20-0309-reasoning', label: 'grok-4.20 推理', vision: false, effort: false },
  { id: 'grok-4.20-0309-non-reasoning', label: 'grok-4.20 非推理', vision: false, effort: false },
];

const SETTINGS_KEY = 'kycb.settings.v1';
const API_KEY = 'kycb.apiKey';

export const DEFAULT_SETTINGS: AppSettings = {
  model: DEFAULT_MODEL,
  effort: 'medium',
  baseUrl: DEFAULT_API_BASE,
  theme: 'system',
};

export function supportsVision(model: string): boolean {
  return model === 'grok-4.7' || model.startsWith('grok-4.7-');
}

export function supportsEffort(model: string): boolean {
  return /^grok-4\.(7|6|5|3)($|-)/.test(model);
}

function storage(): Storage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

export function loadSettings(): AppSettings {
  const raw = storage()?.getItem(SETTINGS_KEY);
  if (!raw) return { ...DEFAULT_SETTINGS };
  try {
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    const effort: Effort = parsed.effort === 'low' || parsed.effort === 'high' ? parsed.effort : 'medium';
    const theme: ThemeChoice =
      parsed.theme === 'light' || parsed.theme === 'dark' || parsed.theme === 'system' ? parsed.theme : 'system';
    const base = typeof parsed.baseUrl === 'string' ? normalizeBaseUrl(parsed.baseUrl) : DEFAULT_API_BASE;
    return {
      model: typeof parsed.model === 'string' && parsed.model.trim() ? parsed.model.trim() : DEFAULT_MODEL,
      effort,
      baseUrl: base ?? DEFAULT_API_BASE,
      theme,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(next: AppSettings): void {
  storage()?.setItem(SETTINGS_KEY, JSON.stringify(next));
  document.documentElement.dataset.theme = next.theme;
}

export function loadApiKey(): string {
  return storage()?.getItem(API_KEY) ?? '';
}

export function saveApiKey(key: string): void {
  const store = storage();
  if (!store) return;
  const trimmed = key.trim();
  if (trimmed) store.setItem(API_KEY, trimmed);
  else store.removeItem(API_KEY);
}
