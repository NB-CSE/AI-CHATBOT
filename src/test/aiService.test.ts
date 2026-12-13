import { describe, expect, it } from 'vitest';
import {
  DEFAULT_KNOWLEDGE_BASE,
  DEFAULT_PROVIDER_SETTINGS,
  DEFAULT_TWIN,
} from '../data/defaults';
import { streamAuraMindResponse } from '../services/aiService';

describe('aiService natural conversation', () => {
  it('replies naturally and human-like to greetings and small talk', async () => {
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
  });
});
