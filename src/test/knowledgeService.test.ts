import { describe, expect, it } from 'vitest';
import { DEFAULT_KNOWLEDGE_BASE, DEFAULT_TWIN } from '../data/defaults';
import { buildAuraSystemPrompt, retrieveKnowledgeMatches } from '../services/knowledgeService';
import { DocumentItem } from '../types/auramind';

describe('knowledgeService', () => {
  it('retrieves matching Knowledge Base entries based on keywords and topic', () => {
    const { matches, matchedEntries } = retrieveKnowledgeMatches(
      'How can I use Pomodoro and active recall for study?',
      DEFAULT_KNOWLEDGE_BASE,
    );
    expect(matches.length).toBeGreaterThan(0);
    expect(matchedEntries[0].id).toBe('kb-2');
  });

  it('returns empty matches for unrelated or generic interrogative queries', () => {
    const { matches } = retrieveKnowledgeMatches('xylophone zebra nebula', DEFAULT_KNOWLEDGE_BASE);
    expect(matches).toHaveLength(0);

    const { matches: genericMatches } = retrieveKnowledgeMatches(
      "What's the weather in Delhi?",
      DEFAULT_KNOWLEDGE_BASE,
    );
    expect(genericMatches).toHaveLength(0);
  });

  it('builds system prompt combining Twin, mode, KB, and attached docs', () => {
    const doc: DocumentItem = {
      id: 'd1',
      name: 'notes.md',
      ext: 'md',
      size: 120,
      textContent: 'React hooks enable state inside function components.',
      wordCount: 8,
      lineCount: 1,
      charCount: 54,
      uploadedAt: Date.now(),
    };

    const prompt = buildAuraSystemPrompt({
      twin: DEFAULT_TWIN,
      language: 'hinglish',
      complexity: 'beginner',
      personality: 'teacher',
      matchedKB: [DEFAULT_KNOWLEDGE_BASE[1]],
      attachedDocs: [doc],
    });

    expect(prompt).toContain(DEFAULT_TWIN.name);
    expect(prompt).toContain('Hinglish');
    expect(prompt).toContain('Beginner Mode');
    expect(prompt).toContain('Teacher Mode');
    expect(prompt).toContain('notes.md');
    expect(prompt).toContain('Study Techniques');
  });
});
