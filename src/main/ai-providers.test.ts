import { describe, expect, it } from 'vitest';

import { AI_PROVIDER_CONFIGS, getAiProviderConfig } from './ai-providers';

describe('AI provider configs', () => {
  it('includes all expected providers', () => {
    expect(AI_PROVIDER_CONFIGS.map((p) => p.id)).toEqual([
      'openrouter',
      'openai',
      'gemini',
      'deepseek',
      'anthropic',
      'xai',
      'moonshot',
      'zai',
      'openai-compatible',
    ]);
  });

  it('uses official endpoints for direct providers', () => {
    expect(getAiProviderConfig('openai').baseUrl).toBe('https://api.openai.com/v1');
    expect(getAiProviderConfig('gemini').baseUrl).toBe('https://generativelanguage.googleapis.com/v1beta/openai');
    expect(getAiProviderConfig('deepseek').baseUrl).toBe('https://api.deepseek.com');
    expect(getAiProviderConfig('anthropic').baseUrl).toBe('https://api.anthropic.com/v1');
    expect(getAiProviderConfig('xai').baseUrl).toBe('https://api.x.ai/v1');
    expect(getAiProviderConfig('moonshot').baseUrl).toBe('https://api.moonshot.ai/v1');
    expect(getAiProviderConfig('zai').baseUrl).toBe('https://api.z.ai/api/paas/v4');
  });

  it('defaults to Groq with a vision-capable free model', () => {
    expect(getAiProviderConfig('openrouter').baseUrl).toBe('https://api.groq.com/openai/v1');
    expect(getAiProviderConfig('openrouter').defaultModel).toBe('meta-llama/llama-4-scout-17b-16e-instruct');
  });
});
