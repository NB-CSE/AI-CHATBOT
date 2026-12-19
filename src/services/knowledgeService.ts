import {
  ComplexityMode,
  DocumentItem,
  KnowledgeEntry,
  KnowledgeMatch,
  LanguageMode,
  PersonalityMode,
  TwinConfig,
} from '../types/auramind';

const KB_STOPWORDS = new Set([
  'the',
  'what',
  'when',
  'where',
  'which',
  'who',
  'whom',
  'why',
  'how',
  'are',
  'was',
  'were',
  'will',
  'would',
  'can',
  'could',
  'should',
  'for',
  'and',
  'but',
  'nor',
  'with',
  'from',
  'this',
  'that',
  'these',
  'those',
  'into',
  'about',
  'your',
  'you',
  'our',
  'their',
  'have',
  'has',
  'had',
  'not',
  'best',
  'more',
  'most',
  'use',
  'using',
  'between',
  'does',
  'did',
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !KB_STOPWORDS.has(w));
}

/**
 * Retrieves top matching Knowledge Base entries for a query based on
 * keyword hits, topic overlap, and question similarity.
 */
export function retrieveKnowledgeMatches(
  query: string,
  entries: KnowledgeEntry[],
  limit = 3,
): { matches: KnowledgeMatch[]; matchedEntries: KnowledgeEntry[] } {
  const queryTokens = new Set(tokenize(query));
  if (queryTokens.size === 0 || entries.length === 0) {
    return { matches: [], matchedEntries: [] };
  }

  const lowerQuery = query.toLowerCase();

  const scored = entries
    .map((entry) => {
      let score = 0;

      for (const kw of entry.keywords) {
        const cleanKw = kw.trim().toLowerCase();
        if (!cleanKw || KB_STOPWORDS.has(cleanKw)) continue;
        if (cleanKw.includes(' ') ? lowerQuery.includes(cleanKw) : queryTokens.has(cleanKw)) {
          score += 4;
        }
      }

      const topicTokens = new Set(tokenize(entry.topic));
      for (const t of topicTokens) {
        if (queryTokens.has(t)) score += 2.5;
      }

      const questionTokens = new Set(tokenize(entry.question));
      for (const t of questionTokens) {
        if (queryTokens.has(t)) score += 1.5;
      }

      const responseTokens = new Set(tokenize(entry.response));
      for (const t of responseTokens) {
        if (queryTokens.has(t)) score += 0.5;
      }

      return { entry, score };
    })
    .filter((item) => item.score >= 2.5)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  return {
    matches: scored.map(({ entry, score }) => ({
      entryId: entry.id,
      topic: entry.topic,
      question: entry.question,
      score: Math.round(score * 10) / 10,
    })),
    matchedEntries: scored.map((s) => s.entry),
  };
}

const LANGUAGE_DIRECTIVES: Record<LanguageMode, string> = {
  en: 'Respond in clear, natural English.',
  hi: 'Respond in clear, natural Hindi (Devanagari script), keeping technical code identifiers in English where helpful.',
  hinglish:
    'Respond in friendly, natural Hinglish (conversational Hindi written in Latin/Roman script mixed with standard English technical terms).',
};

const COMPLEXITY_DIRECTIVES: Record<ComplexityMode, string> = {
  beginner:
    'Beginner Mode: Use simple everyday language, short paragraphs, intuitive analogies, and avoid unexplained jargon.',
  expert:
    'Expert Mode: Provide deep technical accuracy, edge cases, architectural trade-offs, and concise precision.',
};

const PERSONALITY_DIRECTIVES: Record<PersonalityMode, string> = {
  balanced: 'Act as an intelligent, all-in-one assistant.',
  teacher: 'Teacher Mode: Break concepts into structured lessons with intuition, examples, and quick comprehension checks.',
  developer: 'Developer Mode: Prioritize clean production-grade code, debugging clarity, time/space considerations, and best practices.',
  researcher: 'Researcher Mode: Be analytical, structured, skeptical of assumptions, and organize findings with clear evidence.',
  writer: 'Writer Mode: Focus on compelling storytelling, crisp structure, rhythm, and polished prose.',
};

const STYLE_DIRECTIVES: Record<TwinConfig['communicationStyle'], string> = {
  warm: 'Tone: warm, supportive, and approachable.',
  concise: 'Tone: brief, direct, and bullet-focused.',
  socratic: 'Tone: thought-provoking, guiding the user toward deeper understanding.',
  executive: 'Tone: executive summary style — lead with the answer, then supporting bullets.',
  playful: 'Tone: energetic, creative, and lightly witty while remaining accurate.',
};

/**
 * Builds the complete system prompt uniting Personal AI Twin settings,
 * active modes, FAQ awareness, Knowledge Base hits, and attached documents.
 */
export function buildAuraSystemPrompt(params: {
  twin: TwinConfig;
  language: LanguageMode;
  complexity: ComplexityMode;
  personality: PersonalityMode;
  matchedKB: KnowledgeEntry[];
  attachedDocs: DocumentItem[];
}): string {
  const { twin, language, complexity, personality, matchedKB, attachedDocs } = params;

  const sections: string[] = [
    `You are "${twin.name}" (${twin.tagline}) inside AuraMind v2.0.`,
    STYLE_DIRECTIVES[twin.communicationStyle],
    PERSONALITY_DIRECTIVES[personality],
    COMPLEXITY_DIRECTIVES[complexity],
    LANGUAGE_DIRECTIVES[language],
  ];

  if (twin.systemInstructions.trim()) {
    sections.push(`Custom Twin Instructions:\n${twin.systemInstructions.trim()}`);
  }

  if (twin.faqs.length > 0) {
    const faqText = twin.faqs
      .slice(0, 6)
      .map((f) => `- Q: ${f.question}\n  A: ${f.answer}`)
      .join('\n');
    sections.push(`Configured Twin FAQs:\n${faqText}`);
  }

  if (matchedKB.length > 0) {
    const kbText = matchedKB
      .map((k) => `[KB Topic: ${k.topic}] Q: ${k.question}\nAnswer: ${k.response}`)
      .join('\n\n');
    sections.push(
      `Relevant Knowledge Base Context (prioritize these facts when applicable):\n${kbText}`,
    );
  }

  if (attachedDocs.length > 0) {
    const docText = attachedDocs
      .map((doc) => {
        const excerpt = doc.textContent.slice(0, 6000);
        const truncated = doc.textContent.length > 6000 ? '\n...[truncated]' : '';
        return `--- Document: ${doc.name} (${doc.wordCount} words) ---\n${excerpt}${truncated}`;
      })
      .join('\n\n');
    sections.push(`Attached User Documents (answer questions accurately using these files):\n${docText}`);
  }

  return sections.join('\n\n');
}
