import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_KNOWLEDGE_BASE,
  DEFAULT_PROVIDER_SETTINGS,
  DEFAULT_TWIN,
  SMART_PROMPTS,
} from '../data/defaults';
import { enhanceUserPrompt, generateCodeLocally, streamAuraMindResponse } from '../services/aiService';
import { generateArtSpec, renderArtSvgMarkup } from '../services/creativeService';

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

  it('supports /compare, /diagram, /quiz commands and remembers user name across turns', async () => {
    const compareRes = await streamAuraMindResponse({
      prompt: '/compare SQL vs NoSQL',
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
    expect(compareRes.modelUsed).toBe('AuraMind Studio Command');
    expect(compareRes.content).toContain('Full ACID guarantees');

    const diagramRes = await streamAuraMindResponse({
      prompt: '/diagram RAG Search Flow',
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
    expect(diagramRes.content).toContain('```html');
    expect(diagramRes.content).toContain('RAG Search Flow');

    const memoryRes = await streamAuraMindResponse({
      prompt: 'What is my name?',
      history: [
        {
          id: 'u1',
          role: 'user',
          content: 'My name is Naresh',
          createdAt: Date.now() - 1000,
        },
      ],
      providerSettings: DEFAULT_PROVIDER_SETTINGS,
      twin: DEFAULT_TWIN,
      knowledgeBase: DEFAULT_KNOWLEDGE_BASE,
      attachedDocs: [],
      language: 'en',
      complexity: 'beginner',
      personality: 'balanced',
      onToken: () => {},
    });
    expect(memoryRes.content).toContain('Naresh');
  });

  it('generates structured creative artifacts for /mindmap, /art, /story, and /arena', async () => {
    const mindMapRes = await streamAuraMindResponse({
      prompt: '/mindmap Artificial Intelligence',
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
    expect(mindMapRes.modelUsed).toBe('AuraMind Creative Engine');
    expect(mindMapRes.content).toContain('```auramind-mindmap');

    const artRes = await streamAuraMindResponse({
      prompt: '/art Cosmic Amber Nebula',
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
    expect(artRes.content).toContain('```auramind-art');

    const storyRes = await streamAuraMindResponse({
      prompt: '/story Signal from Kepler-442',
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
    expect(storyRes.content).toContain('```auramind-story');

    const arenaRes = await streamAuraMindResponse({
      prompt: '/debate Will AI replace coding?',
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
    expect(arenaRes.content).toContain('```auramind-arena');

    const chartRes = await streamAuraMindResponse({
      prompt: '/chart Q1=20, Q2=45, Q3=90',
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
    expect(chartRes.content).toContain('```auramind-chart');

    const gameRes = await streamAuraMindResponse({
      prompt: '/game 0',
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
    expect(gameRes.content).toContain('```auramind-game');

    const musicRes = await streamAuraMindResponse({
      prompt: '/music Cyberpunk Bass',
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
    expect(musicRes.content).toContain('```auramind-music');

    const paletteRes = await streamAuraMindResponse({
      prompt: '/palette Neon Cyber UI',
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
    expect(paletteRes.content).toContain('```auramind-palette');

    const flashRes = await streamAuraMindResponse({
      prompt: '/flashcards react',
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
    expect(flashRes.content).toContain('```auramind-flashcards');

    const auroraSpec = generateArtSpec('Northern Aurora Peaks');
    expect(auroraSpec.style).toBe('aurora');
    const svgA = renderArtSvgMarkup(auroraSpec, 'cardA');
    const svgB = renderArtSvgMarkup(auroraSpec, 'cardB');
    expect(svgA).toContain('url(#bg-');
    expect(svgA).not.toEqual(svgB);

    const memoryRes = await streamAuraMindResponse({
      prompt: '/memory Space Discovery',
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
    expect(memoryRes.content).toContain('```auramind-memory');

    const gradRes = await streamAuraMindResponse({
      prompt: '/gradient Cyber Sunset Glow',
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
    expect(gradRes.content).toContain('```auramind-gradient');

    const breatheRes = await streamAuraMindResponse({
      prompt: '/breathe Calm Study',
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
    expect(breatheRes.content).toContain('```auramind-breathe');

    const drawRes = await streamAuraMindResponse({
      prompt: '/draw Cyber Rocket',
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
    expect(drawRes.content).toContain('```auramind-sketch');

    const boardRes = await streamAuraMindResponse({
      prompt: '/board Hackathon Launch',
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
    expect(boardRes.content).toContain('```auramind-board');

    const typingRes = await streamAuraMindResponse({
      prompt: '/typing 0',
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
    expect(typingRes.content).toContain('```auramind-typing');

    expect(generateCodeLocally('snake game').name).toBe('Neon Snake Mini-Game');
    expect(enhanceUserPrompt('build portfolio')).toContain('responsive layout');
  });
});
