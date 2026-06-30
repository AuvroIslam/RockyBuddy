import { describe, expect, it, vi } from 'vitest';

import { createDefaultStoreSchema, migrateLegacyClawBotDefaults } from './store';

const GROQ_BASE_URL = 'https://api.groq.com/openai/v1';
const GROQ_DEFAULT_MODEL = 'meta-llama/llama-4-scout-17b-16e-instruct';

describe('store defaults', () => {
  it('uses Groq as the default provider with a vision model', () => {
    const defaults = createDefaultStoreSchema();
    expect(defaults.clawbot.url).toBe(GROQ_BASE_URL);
    expect(defaults.clawbot.model).toBe(GROQ_DEFAULT_MODEL);
    expect(defaults.clawbot.provider).toBe('openrouter');
    expect(defaults.clawbot.token).toBe('');
  });

  it('includes water reminder defaults', () => {
    const defaults = createDefaultStoreSchema();
    expect(defaults.waterReminder).toEqual({ enabled: false, intervalMinutes: 30 });
  });

  it('migrates legacy OpenClaw URL to Groq defaults', () => {
    const values: Record<string, unknown> = {
      'clawbot.url': 'http://127.0.0.1:18789',
      'clawbot.token': '',
      'clawbot.provider': 'openclaw',
      'clawbot.model': 'openclaw',
    };
    const store = {
      get: vi.fn((key: string) => values[key]),
      set: vi.fn((key: string, value: unknown) => { values[key] = value; }),
    };

    migrateLegacyClawBotDefaults(store);

    expect(store.set).toHaveBeenCalledWith('clawbot.url', GROQ_BASE_URL);
    expect(store.set).toHaveBeenCalledWith('clawbot.provider', 'openrouter');
    expect(store.set).toHaveBeenCalledWith('clawbot.model', GROQ_DEFAULT_MODEL);
  });

  it('skips migration when settings are already current', () => {
    const values: Record<string, unknown> = {
      'clawbot.url': GROQ_BASE_URL,
      'clawbot.token': 'user-key',
      'clawbot.provider': 'openrouter',
      'clawbot.model': GROQ_DEFAULT_MODEL,
    };
    const store = {
      get: vi.fn((key: string) => values[key]),
      set: vi.fn(),
    };

    migrateLegacyClawBotDefaults(store);

    expect(store.set).not.toHaveBeenCalled();
  });
});
