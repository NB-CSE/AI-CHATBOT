import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_KNOWLEDGE_BASE,
  DEFAULT_PROVIDER_SETTINGS,
  DEFAULT_TWIN,
  SMART_PROMPTS,
} from '../data/defaults';
import { streamAuraMindResponse } from '../services/aiService';

describe('aiService natural conversation and smart offline replies', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('replies naturally and human-like to greetings, humor, identity, and small talk', async () => {
    const hiRes = await streamAuraMindResponse({
      prompt: 'hii',
      history: [],
      providerSettings: DEFAULT_PROVIDER_SETTINGS,
      twin: DEFAULT_TWIN,
      knowledgeBase: DEFAULT_KNOWLEDGE_BASE,
      attachedDocs: [],
      language: 'en',
      complexity: 'beginner',
      personality: 'balanced',
      onToken: () => {},
    });

    expect(hiRes.content).not.toContain('Direct Context Check');
    expect(hiRes.content).toMatch(/hey|hello|hi/i);

    const hinglishRes = await streamAuraMindResponse({
      prompt: 'kaise ho bhai',
      history: [],
      providerSettings: DEFAULT_PROVIDER_SETTINGS,
      twin: DEFAULT_TWIN,
      knowledgeBase: DEFAULT_KNOWLEDGE_BASE,
      attachedDocs: [],
      language: 'en',
      complexity: 'beginner',
      personality: 'balanced',
      onToken: () => {},
    });

    expect(hinglishRes.content).toMatch(/badhiya|kaise/i);

    const thanksRes = await streamAuraMindResponse({
      prompt: 'thanks!',
      history: [],
      providerSettings: DEFAULT_PROVIDER_SETTINGS,
      twin: DEFAULT_TWIN,
      knowledgeBase: DEFAULT_KNOWLEDGE_BASE,
      attachedDocs: [],
      language: 'en',
      complexity: 'beginner',
      personality: 'balanced',
      onToken: () => {},
    });

    expect(thanksRes.content).toMatch(/welcome/i);

    const jokeRes = await streamAuraMindResponse({
      prompt: 'tell me a joke',
      history: [],
      providerSettings: DEFAULT_PROVIDER_SETTINGS,
      twin: DEFAULT_TWIN,
      knowledgeBase: DEFAULT_KNOWLEDGE_BASE,
      attachedDocs: [],
      language: 'en',
      complexity: 'beginner',
      personality: 'balanced',
      onToken: () => {},
    });

    expect(jokeRes.content).not.toContain('without an external LLM key');
    expect(jokeRes.content.length).toBeGreaterThan(20);
  });

  it('answers every curated starter prompt without offline boilerplate', async () => {
    for (const item of SMART_PROMPTS) {
      const res = await streamAuraMindResponse({
        prompt: item.prompt,
        history: [],
        providerSettings: DEFAULT_PROVIDER_SETTINGS,
        twin: DEFAULT_TWIN,
        knowledgeBase: DEFAULT_KNOWLEDGE_BASE,
        attachedDocs: [],
        language: 'en',
        complexity: 'beginner',
        personality: 'balanced',
        onToken: () => {},
      });

      expect(res.content).not.toMatch(/without an external LLM key|offline built-in mode/i);
      expect(res.content.length).toBeGreaterThan(60);
    }
  });

  it('automatically resolves natural weather questions via Open-Meteo', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          results: [{ name: 'Delhi', country: 'India', latitude: 28.61, longitude: 77.2 }],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          current: {
            temperature_2m: 24.5,
            relative_humidity_2m: 42,
            wind_speed_10m: 9.2,
            weather_code: 1,
          },
        }),
      });
    vi.stubGlobal('fetch', fetchMock);

    const wxRes = await streamAuraMindResponse({
      prompt: "What's the weather in Delhi?",
      history: [],
      providerSettings: DEFAULT_PROVIDER_SETTINGS,
      twin: DEFAULT_TWIN,
      knowledgeBase: DEFAULT_KNOWLEDGE_BASE,
      attachedDocs: [],
      language: 'en',
      complexity: 'beginner',
      personality: 'balanced',
      onToken: () => {},
    });

    expect(wxRes.content).toContain('Delhi');
    expect(wxRes.content).toContain('24.5°C');
    expect(wxRes.modelUsed).toBe('AuraMind Live Weather');
  });
});
