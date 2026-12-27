import {
  ChatMessage,
  ComplexityMode,
  DocumentItem,
  KnowledgeEntry,
  KnowledgeMatch,
  LanguageMode,
  PersonalityMode,
  ProviderEntry,
  ProviderSettings,
  TwinConfig,
} from '../types/auramind';
import {
  generateArenaComparison,
  generateArtSpec,
  generateBoardSpec,
  generateBreatheSpec,
  generateBugHuntChallenge,
  generateChartSpec,
  generateColorPalette,
  generateGradientSpec,
  generateMemoryGameSpec,
  generateMindMapSpec,
  generateMusicPattern,
  generateSketchSpec,
  generateStoryTurn,
  generateTypingChallenge,
} from './creativeService';
import { summarizeDocumentLocally } from './documentService';
import { lookupDictionary, lookupWeather, lookupWikipedia } from './explorerService';
import { buildAuraSystemPrompt, retrieveKnowledgeMatches } from './knowledgeService';
import { convertUnitValue, normalizeUnitAlias, solveMathProblem } from './mathService';
import { buildStudyDeckFromDocument, matchStudyDeck } from './studyService';

export interface SlashCommandDef {
  command: string;
  usage: string;
  description: string;
  tag: 'Study' | 'Visual' | 'Create' | 'Live' | 'Dev';
}

export const SLASH_COMMANDS: SlashCommandDef[] = [
  {
    command: '/chart',
    usage: '/chart Sales: Q1=40, Q2=68, Q3=95',
    description: 'Interactive Bar, Line & Donut chart (also visualizes CSV files)',
    tag: 'Visual',
  },
  {
    command: '/game',
    usage: '/game [round]',
    description: 'Playable Code Bug Hunter challenge right inside chat',
    tag: 'Create',
  },
  {
    command: '/draw',
    usage: '/draw Pixel Cyber Rocket',
    description: 'Interactive 16x16 pixel & symmetry drawing studio with PNG/SVG export',
    tag: 'Create',
  },
  {
    command: '/board',
    usage: '/board Hackathon Launch Sprint',
    description: 'Interactive 3-column Kanban sprint & study task board',
    tag: 'Dev',
  },
  {
    command: '/typing',
    usage: '/typing [round]',
    description: 'Live WPM & accuracy speed-typing arena with real code snippets',
    tag: 'Dev',
  },
  {
    command: '/music',
    usage: '/music Lo-Fi Coding Chill',
    description: 'Playable 8-step Pocket Synth & beat sequencer inside chat',
    tag: 'Create',
  },
  {
    command: '/palette',
    usage: '/palette Cyberpunk Dark UI',
    description: '5-swatch color palette with one-click Hex & CSS export',
    tag: 'Visual',
  },
  {
    command: '/gradient',
    usage: '/gradient Cyber Sunset Glow',
    description: 'Live interactive CSS gradient & glassmorphism card studio',
    tag: 'Visual',
  },
  {
    command: '/memory',
    usage: '/memory Space Discovery',
    description: 'Playable 12-card Memory Pair Challenge inside chat',
    tag: 'Create',
  },
  {
    command: '/breathe',
    usage: '/breathe Calm Study Focus',
    description: 'Animated guided breathing orb with gentle Web Audio chime',
    tag: 'Create',
  },
  {
    command: '/mindmap',
    usage: '/mindmap [topic or doc]',
    description: 'Interactive clickable SVG mind-map explorer right in chat',
    tag: 'Create',
  },
  {
    command: '/art',
    usage: '/art [scene prompt]',
    description: 'Generate procedural vector art with remix & SVG download',
    tag: 'Create',
  },
  {
    command: '/story',
    usage: '/story [premise]',
    description: 'Interactive choose-your-own-adventure story in chat',
    tag: 'Create',
  },
  {
    command: '/arena',
    usage: '/arena [topic or question]',
    description: 'Side-by-side Teacher vs Architect dual perspective view',
    tag: 'Create',
  },
  {
    command: '/debate',
    usage: '/debate [motion]',
    description: 'Balanced Pro vs Con debate card with moderator synthesis',
    tag: 'Create',
  },
  {
    command: '/quiz',
    usage: '/quiz [topic]',
    description: 'Generate an MCQ quiz (uses attached doc or DSA/React/AI/SQL)',
    tag: 'Study',
  },
  {
    command: '/flashcards',
    usage: '/flashcards [topic]',
    description: 'Generate revision flashcards & launch interactive flip deck',
    tag: 'Study',
  },
  {
    command: '/compare',
    usage: '/compare React vs Next.js',
    description: 'Side-by-side structured comparison table & decision guide',
    tag: 'Visual',
  },
  {
    command: '/diagram',
    usage: '/diagram [system or flow]',
    description: 'Generate a live HTML/CSS flowchart ready for Canvas',
    tag: 'Visual',
  },
  {
    command: '/review',
    usage: '/review [code or text]',
    description: 'Quick architecture, edge-case & clarity review checklist',
    tag: 'Dev',
  },
  {
    command: '/wiki',
    usage: '/wiki [topic]',
    description: 'Live Wikipedia knowledge summary with source link',
    tag: 'Live',
  },
  {
    command: '/define',
    usage: '/define [word]',
    description: 'Dictionary definitions, phonetics & usage examples',
    tag: 'Live',
  },
  {
    command: '/weather',
    usage: '/weather [city]',
    description: 'Live temperature, sky condition, humidity & wind speed',
    tag: 'Live',
  },
];

export interface SmartFollowUp {
  label: string;
  prompt: string;
}

export function getSmartFollowUps(content: string, language: LanguageMode): SmartFollowUp[] {
  const lower = content.toLowerCase();

  if (
    lower.includes('```auramind-sketch') ||
    lower.includes('```auramind-board') ||
    lower.includes('```auramind-typing')
  ) {
    return [
      { label: 'Next Typing Drill', prompt: '/typing next' },
      { label: 'Draw Pixel Rocket', prompt: '/draw Cyber Rocket' },
      { label: 'New Action Board', prompt: '/board DSA Exam Prep' },
    ];
  }

  if (
    lower.includes('```auramind-memory') ||
    lower.includes('```auramind-gradient') ||
    lower.includes('```auramind-breathe')
  ) {
    return [
      { label: 'Pocket Synth Beat', prompt: '/music Lo-Fi Coding Chill' },
      { label: 'Build Neon Gradient', prompt: '/gradient Cyber Sunset Glow' },
      { label: 'Spot Code Bugs', prompt: '/game 0' },
    ];
  }

  if (lower.includes('```auramind-music') || lower.includes('```auramind-palette')) {
    return [
      { label: 'Generate Synth Art', prompt: '/art Aurora Neon Pulse' },
      { label: 'Explore Color System', prompt: '/palette Minimalist Editorial' },
      { label: 'Play Bug Hunter', prompt: '/game 0' },
    ];
  }

  if (lower.includes('```auramind-chart') || lower.includes('```auramind-game')) {
    return [
      { label: 'Next Bug Hunt Round', prompt: '/game next' },
      { label: 'Visualize Study Data', prompt: '/chart Study Retention' },
      { label: 'Generate Mind-Map', prompt: '/mindmap Clean Code Habits' },
    ];
  }

  if (lower.includes('```auramind-mindmap')) {
    return [
      { label: 'Start Quiz on Topic', prompt: '/quiz' },
      { label: 'Dual-Persona View', prompt: '/arena Core Principles vs Trade-offs' },
      { label: 'Generate Related Art', prompt: '/art Neural Constellation' },
    ];
  }

  if (lower.includes('```auramind-art') || lower.includes('```auramind-story')) {
    return [
      { label: 'Generate Cyber City Art', prompt: '/art Neon Cyberpunk Skyline' },
      { label: 'Mind-Map Ideas', prompt: '/mindmap Creative Storytelling' },
      { label: 'Switch to Debate', prompt: '/debate Human Creativity vs Generative AI' },
    ];
  }

  if (lower.includes('```auramind-arena')) {
    return [
      { label: 'Visualize Mind-Map', prompt: '/mindmap System Trade-offs' },
      { label: 'Convert to Flashcards', prompt: '/flashcards' },
      { label: 'Start Interactive Story', prompt: '/story Future Developer Odyssey' },
    ];
  }

  if (lower.includes('```')) {
    return [
      { label: 'Explain line by line', prompt: 'Explain the code above step by step simply.' },
      { label: 'Common pitfalls', prompt: 'What edge cases or common mistakes should I avoid here?' },
      {
        label: language === 'hinglish' ? 'Hinglish summary' : 'Interactive Quiz',
        prompt:
          language === 'hinglish'
            ? 'Is concept ko Hinglish mein short bullets mein samjhao.'
            : '/quiz react',
      },
    ];
  }

  if (lower.includes('step-by-step solution') || lower.includes('unit conversion')) {
    return [
      { label: 'Similar practice problem', prompt: 'Give me a similar practice problem like this.' },
      { label: 'Why does this work?', prompt: 'Explain the intuition behind this formula simply.' },
      { label: 'DSA Flashcards', prompt: '/flashcards dsa' },
    ];
  }

  if (lower.includes('weather:') || lower.includes('wikipedia:') || lower.includes('temperature:')) {
    return [
      { label: 'Key takeaways', prompt: 'Summarize this into 3 quick bullet takeaways.' },
      { label: 'Make Flashcards', prompt: '/flashcards ai' },
      { label: 'Compare topics', prompt: '/compare AI vs Machine Learning' },
    ];
  }

  if (lower.includes('roadmap') || lower.includes('study') || lower.includes('flashcards')) {
    return [
      { label: 'Start Quiz Now', prompt: '/quiz dsa' },
      { label: 'Flip Flashcards', prompt: '/flashcards dsa' },
      { label: 'Visualize Flow', prompt: '/diagram RAG AI Pipeline' },
    ];
  }

  return [
    { label: 'Give real example', prompt: 'Can you share a practical real-world example of that?' },
    { label: 'Quiz me', prompt: '/quiz' },
    { label: 'Build interactive UI', prompt: '/diagram AI Chat Flow' },
  ];
}

export interface StreamAIParams {
  prompt: string;
  history: ChatMessage[];
  providerSettings: ProviderSettings;
  twin: TwinConfig;
  knowledgeBase: KnowledgeEntry[];
  attachedDocs: DocumentItem[];
  language: LanguageMode;
  complexity: ComplexityMode;
  personality: PersonalityMode;
  onToken: (partialText: string) => void;
  signal?: AbortSignal;
}

export interface StreamAIResult {
  content: string;
  kbMatches: KnowledgeMatch[];
  modelUsed: string;
}

function findMatchingDocSnippets(query: string, docs: DocumentItem[]): string[] {
  const tokens = query
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2);

  const findings: string[] = [];
  for (const doc of docs) {
    const lines = doc.textContent
      .split(/\r?\n|(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 12);

    const scored = lines
      .map((line) => {
        const lower = line.toLowerCase();
        const hits = tokens.reduce((acc, t) => acc + (lower.includes(t) ? 1 : 0), 0);
        return { line, hits };
      })
      .filter((item) => item.hits > 0)
      .sort((a, b) => b.hits - a.hits)
      .slice(0, 3);

    if (scored.length > 0) {
      findings.push(
        `**From \`${doc.name}\`:**\n${scored.map((s) => `> ${s.line}`).join('\n')}`,
      );
    } else {
      findings.push(`**Summary of \`${doc.name}\`:**\n${summarizeDocumentLocally(doc, 3)}`);
    }
  }
  return findings;
}

function isHinglishText(text: string, language: LanguageMode): boolean {
  return (
    language === 'hinglish' ||
    /\b(kaise|kaisa|kaisi|kya|haal|bhai|yaar|dost|tum|aap|naam|shukriya|dhanyawad|badhiya|theek|kuch|batao|samjhao|chahiye|karo|krdo|mein|hai|hoon|mausam|tarikh|sunao|chal|raha|mujhe|roadmap)\b/i.test(
      text,
    )
  );
}

function pickByTurn(options: string[], turnCount: number): string {
  return options[turnCount % options.length] ?? options[0];
}

interface SessionMemory {
  userName?: string;
  learningGoal?: string;
  city?: string;
}

function extractSessionMemory(history: ChatMessage[]): SessionMemory {
  const mem: SessionMemory = {};
  for (const msg of history) {
    if (msg.role !== 'user') continue;
    const t = msg.content.trim();
    const nameMatch =
      t.match(/\b(?:my name is|i am|i'm|call me)\s+([A-Za-z][A-Za-z]{1,20})\b/i) ??
      t.match(/\bmera naam\s+([A-Za-z][A-Za-z]{1,20})(?:\s+hai)?\b/i);
    if (nameMatch && !/^(fine|good|great|bored|here|learning|studying|looking|new|ready)$/i.test(nameMatch[1])) {
      mem.userName = nameMatch[1];
    }

    const goalMatch = t.match(/\b(?:i am learning|i'm learning|preparing for|studying)\s+([^.!?\n]{2,40})/i);
    if (goalMatch) {
      mem.learningGoal = goalMatch[1].trim();
    }

    const cityMatch = t.match(/\b(?:i live in|i am from|i'm from)\s+([A-Za-z\s]{2,28})/i);
    if (cityMatch) {
      mem.city = cityMatch[1].trim();
    }
  }
  return mem;
}

function buildCompareResponse(rawTopic: string): string {
  const clean = rawTopic.replace(/\?+$/, '').trim();
  const vsParts = clean.split(/\s+(?:vs\.?|versus|and|or)\s+/i).map((s) => s.trim()).filter(Boolean);
  const left = vsParts[0] || 'Option A';
  const right = vsParts[1] || 'Option B';
  const key = `${left.toLowerCase()}::${right.toLowerCase()}`;

  if (key.includes('sql') && key.includes('nosql')) {
    return `### Comparison: SQL vs NoSQL\n\n| Feature | SQL (Relational) | NoSQL (Non-Relational) |\n| :--- | :--- | :--- |\n| **Data Model** | Fixed tables & rows | Documents, key-value, graphs, columns |\n| **Schema** | Strict upfront schema | Flexible dynamic fields |\n| **Scaling** | Vertical primarily (sharding extra) | Horizontal out-of-the-box |\n| **Transactions** | Full ACID guarantees | BASE / tunable consistency |\n| **Best For** | Banking, ERP, complex joins | Real-time feeds, catalogs, rapid iteration |\n\n**Rule of Thumb:** Pick **PostgreSQL/MySQL** when relationships & data integrity lead; pick **MongoDB/Redis** when schema velocity or horizontal caching leads.`;
  }

  if (key.includes('react') && key.includes('next')) {
    return `### Comparison: React (SPA/Vite) vs Next.js\n\n| Dimension | React + Vite | Next.js |\n| :--- | :--- | :--- |\n| **Rendering** | Client-side CSR | SSR, SSG, RSC + Client |\n| **SEO** | Basic without pre-render | Built-in server HTML & metadata |\n| **Routing** | Bring your own (React Router) | File-system App Router |\n| **Deployment** | Static CDN / GitHub Pages anywhere | Node/Edge hosting (or static export) |\n| **Ideal For** | Interactive apps, dashboards, tools | Content sites, SaaS landing + full-stack apps |`;
  }

  if (key.includes('python') && (key.includes('javascript') || key.includes('js'))) {
    return `### Comparison: Python vs JavaScript\n\n| Criteria | Python | JavaScript / TypeScript |\n| :--- | :--- | :--- |\n| **Primary Ecosystem** | AI/ML, Data Science, Automation, Backend | Web Frontends, Node APIs, Cross-platform |\n| **Execution** | Interpreted / C-extensions (NumPy) | Event-loop V8 JIT (browser & server) |\n| **Typing** | Dynamic + optional type hints | Dynamic JS / Strict compile-time TypeScript |\n| **Learning Curve** | Very clean indentation syntax | Slightly quirkier async & DOM model |`;
  }

  return `### Structured Comparison: ${left} vs ${right}\n\n| Dimension | ${left} | ${right} |\n| :--- | :--- | :--- |\n| **Core Strength** | Optimized for structured workflows & clarity in ${left} | Tailored flexibility & ecosystem strengths in ${right} |\n| **Learning Curve** | Fast onboarding for standard use cases | Pays off once scaling project requirements |\n| **Best Fit** | Teams prioritizing speed-to-value & simplicity | Teams needing specialized performance or extensibility |\n| **Trade-off** | May need extra glue when crossing boundaries | Slightly higher initial setup complexity |\n\n**Decision Tip:** Choose **${left}** if you want rapid iteration today; pick **${right}** when long-term architecture demands its strengths.`;
}

function buildDiagramResponse(topic: string): string {
  const safeTitle = (topic.trim() || 'AuraMind System Flow').replace(/[<>&]/g, '');
  const html = `<div class="flow-wrap">
  <div class="flow-badge">Visual Flowchart</div>
  <h2>${safeTitle}</h2>
  <div class="flow-track">
    <div class="node start">1. Input & Intent<span>Parse prompt + context</span></div>
    <div class="arrow">↓</div>
    <div class="node mid">2. Context Retrieval<span>Memory · Docs · Knowledge Base</span></div>
    <div class="arrow">↓</div>
    <div class="node mid alt">3. Reasoning Engine<span>Built-in Logic or Live LLM</span></div>
    <div class="arrow">↓</div>
    <div class="node end">4. Interactive Output<span>Markdown · Code Canvas · Study Deck</span></div>
  </div>
</div>`;

  const css = `body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #0b0c0f; color: #f3f4f6; font-family: Inter, system-ui, sans-serif; padding: 20px; }
.flow-wrap { width: min(92vw, 420px); background: #171921; border: 1px solid rgba(255,255,255,0.12); border-radius: 18px; padding: 24px; text-align: center; box-shadow: 0 20px 50px rgba(0,0,0,0.45); }
.flow-badge { display: inline-block; padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: 700; background: rgba(245,158,11,0.16); color: #fbbf24; margin-bottom: 8px; }
h2 { margin: 0 0 18px; font-size: 18px; }
.flow-track { display: flex; flex-direction: column; align-items: center; gap: 8px; }
.node { width: 100%; padding: 12px 14px; border-radius: 12px; background: #12141a; border: 1px solid rgba(255,255,255,0.12); font-weight: 600; font-size: 13.5px; }
.node span { display: block; font-size: 11.5px; font-weight: 400; color: #94a3b8; margin-top: 3px; }
.node.start { border-color: rgba(245,158,11,0.45); }
.node.end { border-color: rgba(16,185,129,0.5); }
.arrow { color: #f59e0b; font-weight: 700; }`;

  return `### Interactive Flowchart: ${safeTitle}\n1. **Input & Intent:** Detect language, slash tools, or question intent.\n2. **Context Grounding:** Inject Knowledge Base hits, session memory, and attached document snippets.\n3. **Execution:** Compute via built-in solver / live explorer or stream from your chosen LLM.\n4. **Render:** Stream formatted Markdown or launch directly in Canvas!\n\n\`\`\`html\n${html}\n\`\`\`\n\n\`\`\`css\n${css}\n\`\`\`\n\nClick **Open in Canvas** below to view and customize this flowchart interactively!`;
}

function buildReviewResponse(payload: string): string {
  const trimmed = payload.trim();
  if (!trimmed) {
    return `### Code & Content Review Ready\nPaste a snippet right after \`/review\` (for example: \`/review const items = data.map(...)\`) and I'll analyze edge cases, readability, and security improvements.`;
  }
  const hasAny = /\bany\b/.test(trimmed);
  const hasConsole = /\bconsole\.log\b/.test(trimmed);
  const hasAsync = /\basync\b|\bfetch\(/.test(trimmed);
  const findings: string[] = [
    hasAny ? '- **Type Safety:** Replace loose `any` annotations with explicit interfaces or `unknown` narrowing.' : '- **Type Discipline:** Keep input/output shapes narrowed explicitly at boundaries.',
    hasAsync ? '- **Async Resilience:** Ensure HTTP status (`response.ok`), error handling, and `AbortSignal` cancellation are covered.' : '- **Control Flow:** Prefer early returns over deep nested conditionals.',
    hasConsole ? '- **Production Hygiene:** Remove debug `console.log` statements or guard behind a logger flag.' : '- **Maintainability:** Extract repeated inline logic into small, testable pure helpers.',
  ];
  return `### Engineering Review Checklist\n${findings.join('\n')}\n\n- **Size Check:** Evaluated ${trimmed.split(/\s+/).length} words / ${trimmed.split(/\r?\n/).length} lines.`;
}

function detectConversationalReply(
  trimmed: string,
  twin: TwinConfig,
  language: LanguageMode,
  turnCount: number,
  history: ChatMessage[],
): string | null {
  const clean = trimmed
    .toLowerCase()
    .replace(/[!.,?~]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!clean) return null;
  const hinglish = isHinglishText(clean, language);
  const name = twin.name || 'Aura';
  const memory = extractSessionMemory(history);

  // Remember user's self-introduction ("My name is Naresh" / "I am learning React")
  const introName =
    trimmed.match(/^(?:hi+|hello+|hey+[,!\s]+)?(?:my name is|call me|mera naam)\s+([A-Za-z][A-Za-z]{1,20})(?:\s+hai)?[.!]*$/i);
  if (introName) {
    const user = introName[1];
    if (language === 'hi') return `नमस्ते **${user}**! 👋 आपसे मिलकर अच्छा लगा — आज किस काम में मदद करूँ?`;
    if (hinglish) return `Nice to meet you **${user}**! 👋 Yaad rakhunga — batao aaj kis cheez pe kaam karein?`;
    return `Nice to meet you, **${user}**! 👋 I'll keep that in mind — what would you like to explore today?`;
  }

  // Recall name / learning goal from earlier messages
  if (/^(what'?s my name|what is my name|who am i|do you remember my name|mera naam kya hai|what am i learning)\??$/i.test(clean)) {
    if (clean.includes('learning') && memory.learningGoal) {
      return `You mentioned earlier that you're focusing on **${memory.learningGoal}**! Want practice questions or a study roadmap on it?`;
    }
    if (memory.userName) {
      if (hinglish) return `Haan bilkul — aapne bataya tha aapka naam **${memory.userName}** hai! 😊`;
      return `Of course — you told me your name is **${memory.userName}**! 😊`;
    }
    return hinglish
      ? `Abhi tak aapne apna naam nahi bataya! Agar aap \`My name is ...\` likhenge toh main is chat mein yaad rakhunga.`
      : `You haven't told me your name yet in this chat! Tell me with \`My name is ...\` and I'll remember it.`;
  }

  // Greetings: hi, hii, hello, hey, namaste, good morning, etc.
  if (
    /^(h+i+|h+e+l+o+|h+e+y+|hlo+|yo+|hola|namaste|namaskar|pranam|salaam|salam|sup|wassup|what'?s up|good\s*(morning|afternoon|evening|night))(\s+(aura|bro|bhai|yaar|dost|friend|there|buddy|[a-z]{2,16}))?$/i.test(
      clean,
    )
  ) {
    if (clean.startsWith('good night') || clean === 'gn') {
      if (language === 'hi') return `शुभ रात्रि! आराम कीजिए, कल फिर बात करते हैं। 🌙`;
      if (hinglish) return `Good night! Aaram karo, kal milte hain. 🌙`;
      return `Good night! Get some good rest and catch you tomorrow.`;
    }
    if (language === 'hi') {
      return pickByTurn(
        [
          `नमस्ते! 👋 कैसे हैं आप? बताइए, आज किस चीज़ में मदद कर सकता हूँ?`,
          `नमस्ते! सब बढ़िया? आज हम किस विषय पर काम करें?`,
        ],
        turnCount,
      );
    }
    if (hinglish) {
      return pickByTurn(
        [
          `Hey! 👋 Badhiya, aap batao kaise ho? Aaj kis cheez mein help chahiye?`,
          `Hello! Sab badhiya chal raha hai — batao aaj kya banana ya samajhna hai?`,
        ],
        turnCount,
      );
    }
    if (twin.communicationStyle === 'concise') {
      return `Hey! 👋 What can I help you with today?`;
    }
    if (twin.communicationStyle === 'playful') {
      return `Hey there! ✨ Good to see you — what are we building or exploring today?`;
    }
    return pickByTurn(
      [
        `Hey! 👋 Good to see you. How's your day going — what can I help you with?`,
        `Hello! Nice to hear from you — what are we working on today?`,
      ],
      turnCount,
    );
  }

  // How are you / casual check-in
  if (
    /^(how are you|how r u|how are u|how'?s it going|how do you do|how have you been|kaise ho|kaisa hai|kaisi ho|kya haal hai|kya haal|sab badhiya|aur batao|kya chal raha hai|all good|i'?m (good|fine|great)|main (theek|badhiya) hoon)(\s+(bhai|yaar|bro|aura))?$/i.test(
      clean,
    )
  ) {
    if (language === 'hi') {
      return `मैं बिल्कुल ठीक हूँ, पूछने के लिए शुक्रिया! 😊 आप कैसे हैं, और आज किस विषय पर काम करना है?`;
    }
    if (hinglish) {
      return pickByTurn(
        [
          `Main bilkul badhiya hoon, shukriya puchhne ke liye! 😊 Aap kaise ho? Batao aaj kis cheez pe kaam karein?`,
          `Sab mast chal raha hai! Aap batao, aaj koi coding, study ya quick sawaal hai?`,
        ],
        turnCount,
      );
    }
    return pickByTurn(
      [
        `Doing great, thanks for asking! 😊 How about you — anything specific on your mind today?`,
        `All good on my end! Ready whenever you are — what would you like to dive into?`,
      ],
      turnCount,
    );
  }

  // Current Date & Time
  if (
    /^(what time is it|current time|time now|what'?s the time|today'?s date|what date is it|what day is it|aaj kya date hai|aaj kaunsi tarikh hai|kya time hua hai)$/i.test(
      clean,
    )
  ) {
    const now = new Date();
    const formatted = now.toLocaleString(language === 'hi' ? 'hi-IN' : 'en-IN', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
    if (language === 'hi') return `अभी आपके सिस्टम के अनुसार **${formatted}** हो रहे हैं।`;
    if (hinglish) return `Abhi aapke device ke hisaab se **${formatted}** ho rahe hain.`;
    return `Right now it's **${formatted}** (your local device time).`;
  }

  // Jokes / Motivation / Light conversation
  if (
    /^(tell me a joke|make me laugh|say something funny|joke|ek joke sunao|koi joke sunao|bore ho raha hoon|i'?m bored)$/i.test(
      clean,
    )
  ) {
    if (language === 'hi') {
      return pickByTurn(
        [
          `प्रोग्रामर अपनी पत्नी से: "जाकर दुकान से एक ब्रेड ले आओ, और अगर अंडे मिलें तो 6 ले आना।" वह 6 ब्रेड लेकर वापस आया क्योंकि अंडे मिल गए थे! 😄`,
          `CSS डेवलपर को डिनर पसंद क्यों नहीं आया? क्योंकि टेबल का अलाइनमेंट ठीक नहीं बैठ रहा था! 😄`,
        ],
        turnCount,
      );
    }
    if (hinglish) {
      return pickByTurn(
        [
          `Ek developer ne coffee pi aur kaha: "Bina semicolon ke toh subah bhi compile nahi hoti!" 😄 Aur batao, koi coding topic ya puzzle try karein?`,
          `Programmer se kisi ne puchha: "Duniya ki sabse badi jhoot kya hai?" Usne kaha: "Ye bug bas 2 minute mein fix ho jaega!" 😄`,
        ],
        turnCount,
      );
    }
    return pickByTurn(
      [
        `Why do programmers prefer dark mode? Because light attracts bugs! 😄 Want another one, or should we build something cool?`,
        `A SQL query walks into a bar, sees two tables, and asks: "Mind if I join you?" 😄`,
      ],
      turnCount,
    );
  }

  if (/^(motivate me|need motivation|give me a quote|inspire me|quote of the day)$/i.test(clean)) {
    if (language === 'hi') {
      return `छोटे लेकिन लगातार कदम ही बड़े बदलाव लाते हैं। आज बस एक काम पूरा कीजिए — वही आत्मविश्वास कल की रफ़्तार बनेगा। ✨`;
    }
    if (hinglish) {
      return `Consistency perfection se zyada powerful hoti hai. Aaj bas 25 minute pure focus se ek chhota goal complete karo — momentum apne aap banega! ✨`;
    }
    return `"Small consistent steps beat occasional bursts of perfection." Pick one meaningful task for the next 25 minutes and start — momentum follows action. ✨`;
  }

  // Identity / Realness check
  if (
    /^(who are you|what are you|what'?s your name|what is your name|introduce yourself|are you human|are you real|are you fake|who made you|tum kaun ho|aap kaun ho|tera naam kya hai|apna naam batao)$/i.test(
      clean,
    )
  ) {
    if (language === 'hi') {
      return `मैं **${name}** हूँ — आपका AI असिस्टेंट। मैं इंसान नहीं बल्कि एक स्मार्ट असिस्टेंट हूँ जो बातचीत, पढ़ाई, कोडिंग, गणित और डॉक्यूमेंट समझने में आपकी मदद कर सकता है।`;
    }
    if (hinglish) {
      return `Main **${name}** hoon, aapka AI assistant! Insaan toh nahi hoon, par natural conversation, study plans, coding test karne, math solve karne aur live info dhoondhne mein aapki poori help kar sakta hoon.`;
    }
    return `I'm **${name}** — ${twin.tagline}. I'm an AI assistant here to chat naturally, help debug or build code, break down uploaded documents, solve math step by step, and fetch live knowledge whenever you ask.`;
  }

  // Thanks / positive acknowledgment
  if (
    /^(thanks|thank you|thank u|thx|ty|tysm|shukriya|dhanyawad|ok+|okay|hmm+|cool|nice|great|awesome|perfect|got it|samajh gaya|badhiya|sahi hai|mast|superb|good job|love this|you'?re smart)(\s+(bro|bhai|aura|yaar))?$/i.test(
      clean,
    )
  ) {
    if (language === 'hi') {
      return `कोई बात नहीं! 😊 जब भी कोई सवाल हो या कुछ नया बनाना हो, बस बता दीजिए।`;
    }
    if (hinglish) {
      return `Anytime! 😊 Jab bhi kuch aur puchhna ho ya kisi topic pe kaam karna ho, bas bol dena.`;
    }
    return `You're welcome! 😊 Let me know anytime if there's something else you'd like to explore.`;
  }

  // Goodbye
  if (/^(bye+|goodbye|see you|see ya|tc|take care|alvida|chalta hoon)$/i.test(clean)) {
    if (language === 'hi') {
      return `अलविदा! अपना ख्याल रखिएगा, फिर मिलते हैं। 👋`;
    }
    if (hinglish) {
      return `Bye! Apna khayal rakhna, jab zaroorat ho tab aa jaana. 👋`;
    }
    return `Take care! Catch you whenever you need a hand. 👋`;
  }

  // Help / What can you do
  if (/^(help|what can you do|kya kar sakte ho|features)$/i.test(clean)) {
    if (language === 'hi') {
      return `आप मुझसे कोई भी सामान्य सवाल पूछ सकते हैं, फ़ाइलें (PDF, DOCX, कोड) अटैच कर सकते हैं, गणित हल करा सकते हैं, **Canvas & Tools** में लाइव HTML/CSS/JS चला सकते हैं, या किसी भी शहर का मौसम और विकिपीडिया जानकारी सीधे पूछ सकते हैं।`;
    }
    if (hinglish) {
      return `Aap mujhse normal baat kar sakte hain, koi concept ya city weather directly puchh sakte hain, PDF/DOCX/code files attach karke Q&A kar sakte hain, math solve kara sakte hain, ya **Canvas & Tools** mein live HTML/CSS/JS chala sakte hain!`;
    }
    return `You can chat with me naturally, ask questions about concepts, weather, or word meanings directly, attach files (PDF, DOCX, CSV, code) for Q&A, solve math equations inline, or open **Canvas & Tools** to run live HTML/CSS/JS.`;
  }

  return null;
}

function buildCuratedTopicResponse(params: {
  trimmed: string;
  twin: TwinConfig;
  language: LanguageMode;
  complexity: ComplexityMode;
}): string | null {
  const { trimmed, twin, language, complexity } = params;
  const lower = trimmed.toLowerCase();
  const hinglish = isHinglishText(lower, language);

  // 1. DSA / Web Development / Study Roadmap
  if (/\b(roadmap|study plan|dsa|web development|coding plan|interview prep)\b/i.test(lower)) {
    if (language === 'hi') {
      return `### 4-सप्ताह का प्रैक्टिकल DSA और Web Dev रोडमैप\n- **सप्ताह 1:** HTML, CSS Flexbox/Grid + JavaScript बेसिक्स (Arrays, Loops, Functions)। रोज़ 2 आसान समस्याएँ हल करें।\n- **सप्ताह 2:** DOM Manipulation, Async/Await, Fetch API + Linked List और Stack/Queue।\n- **सप्ताह 3:** React Components, Hooks, State + Recursion और Binary Search।\n- **सप्ताह 4:** 1 छोटा पोर्टफोलियो प्रोजेक्ट लाइव डिप्लॉय करें और Trees/Hashing के 15 सवाल दोहराएं।\n\nअगर चाहें तो मैं रोज़ का 2-घंटे का टाइमटेबल भी बना दूँ!`;
    }
    if (hinglish) {
      return `### Practical 4-Week DSA & Web Dev Roadmap\n- **Week 1 (Foundations):** HTML5, CSS Flexbox/Grid aur JS fundamentals (\`map\`, \`filter\`, closures) + Arrays & Strings ke 15 basic questions.\n- **Week 2 (Interactive Frontend + Core DS):** DOM, Fetch API, \`async/await\` + Two Pointers, Sliding Window aur Hashing practice.\n- **Week 3 (React + Logic Building):** React Components, State/Props, Hooks + Recursion, Stack/Queue aur Binary Search.\n- **Week 4 (Build & Deploy):** 1 real mini-project GitHub Pages par deploy karo + daily 2 Trees/DP revision problems.\n\n**Daily Tip:** 45 min DSA + 60 min building — passive video tutorials kam aur code zyada likho!`;
    }
    return `### Practical 4-Week DSA & Web Development Roadmap\n- **Week 1:** Core HTML/CSS + JavaScript/TypeScript fundamentals alongside Arrays, Hashing, and Two Pointers.\n- **Week 2:** Async APIs, React state & hooks alongside Stacks, Queues, and Sliding Window.\n- **Week 3:** Component architecture & testing alongside Recursion, Trees, and Binary Search.\n- **Week 4:** Build and deploy one polished portfolio project and review 20 mixed interview problems.\n\nWant me to tailor this to your daily available hours?`;
  }

  // 2. Artificial Intelligence Overview (supports Hindi & English starter card)
  if (
    lower.includes('artificial intelligence') ||
    lower.includes('कृत्रिम बुद्धिमत्ता') ||
    /\bwhat is ai\b|\bai kya hai\b|\bexplain ai\b|\bmachine learning\b/i.test(lower)
  ) {
    if (language === 'hi' || /कृत्रिम बुद्धिमत्ता/.test(trimmed)) {
      return `### कृत्रिम बुद्धिमत्ता (Artificial Intelligence) क्या है?\n**AI** ऐसी तकनीक है जिससे कंप्यूटर और सॉफ्टवेयर इंसानों की तरह सोचना, सीखना और निर्णय लेना सीखते हैं।\n\n**यह छात्रों की मदद कैसे करती है?**\n- **कठिन विषय सरल बनाना:** कोई भी लंबा अध्याय आसान उदाहरणों में समझ सकते हैं।\n- **कोडिंग और गणित:** स्टेप-बाय-स्टेप समाधान और कोड डिबगिंग में तुरंत मदद मिलती है।\n- **नोट्स और प्रैक्टिस:** अपने नोट्स या PDF अपलोड करके तुरंत मुख्य बिंदु और सारांश निकाल सकते हैं।\n- **समय की बचत:** रिवीज़न प्लान, क्विज़ और रिसर्च तेज़ हो जाती है।\n\nबस ध्यान रखें कि AI को **सीखने के साथी** की तरह इस्तेमाल करें — जवाब समझने पर ध्यान दें, सिर्फ़ कॉपी करने पर नहीं!`;
    }
    if (hinglish) {
      return `### Artificial Intelligence (AI) Kya Hai?\nAI ek technology hai jo machines ko patterns seekhne, language samajhne aur smart decisions lene ki ability deti hai.\n\n- **Students ke liye fayde:** Mushkil topics simple analogies mein samajhna, code errors debug karna, PDF notes summarize karna, aur practice quizzes banana.\n- **Examples:** Voice assistants, code copilots, recommendation systems, aur chatbots.\n\nAap **Beginner** ya **Expert** mode upar se switch karke apna pasandida depth bhi choose kar sakte hain!`;
    }
    return complexity === 'beginner'
      ? `### What is Artificial Intelligence?\nArtificial Intelligence (AI) is software trained to recognize patterns, understand language, and solve tasks that normally need human reasoning.\n\n- **How it helps learners:** Breaks down tough concepts step by step, summarizes notes, helps debug code, and speeds up research.\n- **Everyday examples:** Search engines, voice assistants, translation tools, and coding copilots.`
      : `### Artificial Intelligence — Technical Overview\nModern AI spans statistical machine learning, deep neural networks, and transformer-based foundation models trained via self-supervised next-token prediction and alignment.\n\n- **Key paradigms:** Supervised learning, representation learning, RAG (Retrieval-Augmented Generation), and tool-augmented agents.`;
  }

  // 3. Creative / YouTube Script / Writing Assistant / Comparisons
  const compareMatch = trimmed.match(/^(?:compare|difference between)\s+(.+)$/i);
  if (compareMatch || /\bvs\.?\b/i.test(trimmed)) {
    return buildCompareResponse(compareMatch ? compareMatch[1] : trimmed);
  }

  if (/\b(diagram|flowchart|architecture)\b/i.test(lower)) {
    return buildDiagramResponse(trimmed.replace(/^(?:draw|create|make|show)\s+(?:a\s+|an\s+)?(?:diagram|flowchart)\s+(?:of|for)?\s*/i, '') || trimmed);
  }

  if (/\b(build|create|make)\s+(?:a\s+|an\s+)?(?:calculator|todo|timer|pomodoro|widget)\b/i.test(lower)) {
    const gen = generateCodeLocally(trimmed);
    return `### Interactive Prototype: ${gen.name}\nHere is clean runnable code — click **Open in Canvas** below to interact with it live!\n\n\`\`\`html\n${gen.html}\n\`\`\`\n\n\`\`\`css\n${gen.css}\n\`\`\`\n\n\`\`\`js\n${gen.js}\n\`\`\``;
  }

  if (/\b(youtube|reel|script|email|cover letter|caption|blog)\b/i.test(lower)) {
    if (lower.includes('youtube') || lower.includes('script')) {
      return `### 60-Second YouTube Intro Script (High Retention)\n\n- **[0:00–0:08 · Hook]:** *"Still spending 3 hours rewriting notes, debugging tiny bugs, or staring at a blank screen? What if your workflow had an AI co-pilot working in seconds?"*\n- **[0:08–0:25 · Relatable Problem]:** *"Most people use AI just to ask basic questions — and end up copying generic paragraphs. That misses 90% of its actual power."*\n- **[0:25–0:48 · Value Promise]:** *"In the next few minutes, I'll show you three practical ways AI assistants actually save hours every day: breaking down messy PDFs, debugging real code live, and turning rough ideas into structured plans."*\n- **[0:48–0:60 · Call to Action]:** *"Stick around till the end for the prompt workflow I use daily — hit subscribe if you want smarter tools without the hype. Let's jump right in!"*\n\nWant me to rewrite this in Hinglish, Hindi, or a calmer documentary tone?`;
    }
    if (lower.includes('email')) {
      return `### Clean Professional Email Draft\n**Subject:** Quick Update & Next Steps on [Project/Topic]\n\nHi [Name],\n\nHope you're doing well. I wanted to share a quick update on **[Topic]** and outline the next steps so we stay aligned:\n\n- **Completed:** [Key milestone or item finished]\n- **Next up:** [Upcoming action & target date]\n- **Need from you:** [Any quick approval or input]\n\nLet me know if you'd like to adjust anything or hop on a brief call.\n\nBest regards,  \n[Your Name]`;
    }
  }

  // 4. Programming / Code Guidance (async/await, recursion, SQL, React, CSS)
  if (
    /\b(async|await|promise|typescript|code|python|javascript|html|css|sql|react|recursion|debug|function)\b/i.test(
      lower,
    )
  ) {
    if (lower.includes('async') || lower.includes('await') || lower.includes('typescript')) {
      return `### Common \`async/await\` Pitfalls in TypeScript (and Clean Fixes)\n\n1. **Forgetting \`response.ok\` on \`fetch\`:** \`fetch()\` only rejects on network failures — HTTP 404/500 still resolves!\n2. **Sequential instead of parallel \`await\`:** Running independent requests one-by-one wastes latency when \`Promise.all\` works.\n3. **Swallowing \`AbortError\` or typing \`catch (err)\` unsafely:** Narrow errors cleanly as \`unknown\`.\n\n\`\`\`ts\nexport async function loadDashboard(signal?: AbortSignal) {\n  try {\n    const [userRes, statsRes] = await Promise.all([\n      fetch('/api/user', { signal }),\n      fetch('/api/stats', { signal }),\n    ]);\n\n    if (!userRes.ok || !statsRes.ok) {\n      throw new Error(\`HTTP error: \${userRes.status} / \${statsRes.status}\`);\n    }\n\n    return {\n      user: (await userRes.json()) as { name: string },\n      stats: (await statsRes.json()) as { count: number },\n    };\n  } catch (err: unknown) {\n    if (err instanceof Error && err.name === 'AbortError') return null;\n    throw err instanceof Error ? err : new Error('Unexpected fetch failure');\n  }\n}\n\`\`\`\nTip: Click **Canvas & Tools** to test live JS snippets right in the sandbox.`;
    }
    if (lower.includes('recursion')) {
      return complexity === 'beginner'
        ? `### Understanding Recursion Simply\nThink of recursion like opening nested Russian dolls: each doll opens a smaller one until you reach the tiniest doll (the **base case**), then you close them back up!\n\n\`\`\`python\ndef countdown(n):\n    if n <= 0:          # Base case: stops recursion\n        print("Done!")\n        return\n    print(n)\n    countdown(n - 1)    # Recursive step\n\ncountdown(3)\n\`\`\``
        : `### Recursion — Call Stack & Complexity\nA recursive function divides a problem into smaller self-similar subproblems until reaching a terminating base case ($O(d)$ stack space for recursion depth $d$).\n\n\`\`\`python\ndef factorial(n: int) -> int:\n    if n < 0:\n        raise ValueError("n must be non-negative")\n    return 1 if n <= 1 else n * factorial(n - 1)\n\`\`\``;
    }
    if (lower.includes('sql')) {
      return `### SQL Query Pattern\n\`\`\`sql\nSELECT u.name, COUNT(o.id) AS total_orders, COALESCE(SUM(o.amount), 0) AS total_spent\nFROM users u\nLEFT JOIN orders o ON o.user_id = u.id\nGROUP BY u.id, u.name\nORDER BY total_spent DESC;\n\`\`\`\n- Use \`LEFT JOIN\` so users with zero orders still appear.\n- Add an index on \`orders(user_id)\` for fast joins.`;
    }
    if (lower.includes('react')) {
      return `### Clean React Pattern (${complexity === 'beginner' ? 'Beginner' : 'Expert'})\nKeep state minimal and derive values instead of duplicating state:\n\n\`\`\`tsx\nimport { useMemo, useState } from 'react';\n\nexport function SearchList({ items }: { items: string[] }) {\n  const [query, setQuery] = useState('');\n  const visible = useMemo(\n    () => items.filter((item) => item.toLowerCase().includes(query.trim().toLowerCase())),\n    [items, query],\n  );\n  return <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Filter..." />;\n}\n\`\`\``;
    }
    return `### ${twin.name} Coding Helper (${complexity === 'beginner' ? 'Beginner' : 'Expert'})\nHere is a clean TypeScript starter pattern addressing your prompt:\n\n\`\`\`ts\nexport async function fetchWithFallback<T>(url: string, fallback: T): Promise<T> {\n  try {\n    const response = await fetch(url);\n    if (!response.ok) throw new Error(\`HTTP \${response.status}\`);\n    return (await response.json()) as T;\n  } catch (error) {\n    console.warn('Request failed, using fallback:', error);\n    return fallback;\n  }\n}\n\`\`\`\nOpen **Canvas & Tools** anytime to prototype HTML/CSS/JS interactively.`;
  }

  return null;
}

async function tryNaturalLiveLookup(
  trimmed: string,
  language: LanguageMode,
  signal?: AbortSignal,
): Promise<{ content: string; modelUsed: string } | null> {
  // Natural weather query (e.g. "weather in Delhi", "Delhi weather", "Delhi ka mausam")
  const wxMatch =
    trimmed.match(
      /^(?:what'?s\s+the\s+|how'?s\s+the\s+|check\s+)?weather\s+(?:in|for|at|of)\s+([a-zA-Z\s,.-]{2,40})\??$/i,
    ) ??
    trimmed.match(/^([a-zA-Z\s.-]{2,32})\s+(?:weather|mausam|temperature)\??$/i) ??
    trimmed.match(/^([a-zA-Z\s.-]{2,32})\s+ka\s+mausam(?:\s+kaisa\s+hai)?\??$/i);

  if (wxMatch) {
    const city = wxMatch[1].trim();
    const res = await lookupWeather(city, signal);
    if (res.data) {
      const d = res.data;
      const intro =
        language === 'hi'
          ? `**${d.location}** का मौजूदा मौसम:`
          : isHinglishText(trimmed, language)
            ? `Abhi **${d.location}** ka mausam kuch aisa hai:`
            : `Here's the current weather in **${d.location}${d.country ? `, ${d.country}` : ''}**:`;
      return {
        content: `${intro}\n- **Temperature:** ${d.temperatureC}°C\n- **Condition:** ${d.condition}\n- **Wind:** ${d.windKmh} km/h${d.humidity !== undefined ? `\n- **Humidity:** ${d.humidity}%` : ''}\n\n[Source: Open-Meteo](${d.sourceUrl})`,
        modelUsed: 'AuraMind Live Weather',
      };
    }
  }

  // Natural dictionary definition query
  const dictMatch =
    trimmed.match(/^(?:define|meaning\s+of)\s+([a-zA-Z-]{2,32})\??$/i) ??
    trimmed.match(/^what\s+(?:does|is\s+the\s+meaning\s+of)\s+([a-zA-Z-]{2,32})(?:\s+mean)?\??$/i);

  if (dictMatch) {
    const word = dictMatch[1].trim();
    const res = await lookupDictionary(word, signal);
    if (res.data) {
      const defs = res.data.meanings
        .slice(0, 2)
        .map(
          (m) =>
            `**${m.partOfSpeech}**\n${m.definitions
              .slice(0, 2)
              .map((d) => `- ${d.definition}${d.example ? ` _("${d.example}")_` : ''}`)
              .join('\n')}`,
        )
        .join('\n\n');
      return {
        content: `**${res.data.word}**${res.data.phonetic ? ` (${res.data.phonetic})` : ''}\n\n${defs}\n\n[Dictionary Source](${res.data.sourceUrl})`,
        modelUsed: 'AuraMind Dictionary',
      };
    }
  }

  // Natural conceptual/entity question -> Live Wikipedia summary
  const wikiMatch =
    trimmed.match(
      /^(?:what\s+is|what\s+are|who\s+is|who\s+was|explain|tell\s+me\s+about|about)\s+(?:a\s+|an\s+|the\s+)?(.{2,60})\??$/i,
    ) ?? trimmed.match(/^(.{2,50})\s+(?:kya\s+hai|kaun\s+hai)\??$/i);

  if (wikiMatch) {
    const topic = wikiMatch[1].replace(/\?+$/, '').trim();
    const res = await lookupWikipedia(topic, signal);
    if (res.data) {
      return {
        content: `### ${res.data.title}\n${res.data.description ? `_${res.data.description}_\n\n` : ''}${res.data.extract}\n\n[Read more on Wikipedia](${res.data.url})`,
        modelUsed: 'AuraMind Live Knowledge',
      };
    }
  }

  return null;
}

function buildBuiltinResponse(params: {
  prompt: string;
  history: ChatMessage[];
  twin: TwinConfig;
  matchedEntries: KnowledgeEntry[];
  attachedDocs: DocumentItem[];
  language: LanguageMode;
  complexity: ComplexityMode;
  personality: PersonalityMode;
}): string | null {
  const { prompt, history, twin, matchedEntries, attachedDocs, language, complexity, personality } =
    params;
  const trimmed = prompt.trim();
  const lower = trimmed.toLowerCase();

  // 0. Natural human conversational replies for greetings, memory, small talk, jokes, time, thanks, identity, and help
  if (attachedDocs.length === 0 && matchedEntries.length === 0) {
    const conversational = detectConversationalReply(trimmed, twin, language, history.length, history);
    if (conversational) {
      return conversational;
    }
  }

  const parts: string[] = [];

  // 1. Check FAQs
  const faqHit = twin.faqs.find((f) => {
    const qWords = f.question.toLowerCase().split(/\s+/).filter((w) => w.length > 3);
    const hits = qWords.filter((w) => lower.includes(w)).length;
    return hits >= 2;
  });

  if (faqHit) {
    parts.push(`**${twin.name} Twin FAQ:**\n${faqHit.answer}`);
  }

  // 2. Knowledge Base Matches
  if (matchedEntries.length > 0) {
    const kbFormatted = matchedEntries
      .map((k) => `### ${k.topic}\n${k.response}`)
      .join('\n\n');
    parts.push(kbFormatted);
  }

  // 3. Attached Document Context
  if (attachedDocs.length > 0) {
    const docSnippets = findMatchingDocSnippets(trimmed, attachedDocs);
    if (docSnippets.length > 0) {
      parts.push(`### Document Insights (${attachedDocs.length} attached)\n${docSnippets.join('\n\n')}`);
    }
  }

  // 4. Unit Conversion Detection (e.g., "convert 100 F to C", "500 mb in gb", or "2 GB to MB")
  const unitMatch = trimmed.match(
    /^(?:convert\s+)?(-?\d+(?:\.\d+)?)\s*([a-zA-Z°/]+)\s+(?:to|in|into)\s+([a-zA-Z°/]+)\s*\??$/i,
  );
  if (unitMatch) {
    const [, rawVal, fromU, toU] = unitMatch;
    const cleanFrom = normalizeUnitAlias(fromU);
    const cleanTo = normalizeUnitAlias(toU);
    try {
      const converted = convertUnitValue(Number(rawVal), cleanFrom, cleanTo);
      parts.push(
        `### Unit Conversion\n**${rawVal} ${cleanFrom}** = \`${converted.formatted} ${cleanTo}\``,
      );
    } catch {
      // Fall through to regular math/chat handling
    }
  }

  // 5. Math Detection (equations, arithmetic, percentages, derivatives)
  const cleanedMathCandidate = extractMathCandidate(trimmed);
  const looksLikeMath =
    /[0-9].*[+\-*/^=]/.test(cleanedMathCandidate) ||
    /%/.test(cleanedMathCandidate) ||
    /^(increase|decrease)\s+-?\d/i.test(cleanedMathCandidate) ||
    /^d\/d[a-z]\s*\(/i.test(cleanedMathCandidate) ||
    /\b(sqrt|sin|cos|tan|log)\s*\(/i.test(cleanedMathCandidate);

  if (looksLikeMath) {
    const mathRes = solveMathProblem(cleanedMathCandidate);
    if (mathRes.kind !== 'error') {
      const extraNote = lower.includes('quadratic formula')
        ? `\n\n**Quadratic Formula:** $x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$ for $ax^2 + bx + c = 0$.`
        : '';
      parts.push(
        `### Step-by-Step Solution\n**Result:** \`${mathRes.result}\`\n\n${mathRes.steps.map((s) => `- ${s}`).join('\n')}${extraNote}`,
      );
    }
  }

  // 6. Curated Programming, Roadmap, AI Overview & Creative Helpers
  if (parts.length === 0) {
    const curated = buildCuratedTopicResponse({ trimmed, twin, language, complexity });
    if (curated) {
      parts.push(curated);
    }
  }

  if (parts.length > 0) {
    return parts.join('\n\n');
  }

  void personality;
  return null;
}

function extractMathCandidate(raw: string): string {
  return raw
    .replace(
      /^(?:please\s+)?(?:solve|calculate|compute|evaluate|find|simplify|differentiate|derive|what\s+is)(?:\s+(?:the\s+)?(?:equation|expression|derivative\s+of))?\s+/i,
      '',
    )
    .replace(
      /\s+(?:step\s+by\s+step|with\s+steps|in\s+detail|for\s+me|and\s+(?:explain|show).*|please).*$/i,
      '',
    )
    .replace(/[?.!]+$/, '')
    .trim();
}

function buildFinalBuiltinFallback(
  trimmed: string,
  language: LanguageMode,
  personality: PersonalityMode,
): string {
  const lower = trimmed.toLowerCase();
  if (language === 'hi') {
    return `मैं अभी बिल्ट-इन इंजन पर चल रहा हूँ, इसलिए **"${trimmed}"** पर विस्तार से जनरेटिव जवाब देने के लिए आप **Settings → AI Engine** में Gemini या OpenAI key जोड़ सकते हैं — या \`/wiki ${trimmed}\` से त्वरित जानकारी देख सकते हैं।`;
  }
  if (isHinglishText(lower, language)) {
    return `Achha point hai! Main abhi built-in local engine par hoon — agar aapko **"${trimmed}"** par deep custom answer chahiye toh **Settings → AI Engine** mein Gemini/OpenAI key connect karein, ya \`/wiki ${trimmed}\` try karein.`;
  }
  const opener =
    personality === 'teacher'
      ? `Great question about **"${trimmed}"**!`
      : personality === 'developer'
        ? `Looking into **"${trimmed}"**.`
        : `Got it — **"${trimmed}"**.`;

  return `${opener} Right now I'm using the built-in engine without an external LLM key, so open-ended essays on niche topics aren't generated here. You can add a Gemini, OpenAI, OpenRouter, or local Ollama model in **Settings**, or attach a file so I can analyze it directly.`;
}

async function streamTextGradually(
  fullText: string,
  onToken: (partial: string) => void,
  signal?: AbortSignal,
): Promise<string> {
  const chunks = fullText.match(/\S+\s*/g) ?? [fullText];
  const batchSize = Math.max(3, Math.ceil(chunks.length / 24));
  let acc = '';

  for (let i = 0; i < chunks.length; i += batchSize) {
    if (signal?.aborted) break;
    acc += chunks.slice(i, i + batchSize).join('');
    onToken(acc);
    if (i + batchSize < chunks.length) {
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
  }
  onToken(acc);
  return acc;
}

async function streamGemini(
  entry: ProviderEntry,
  systemPrompt: string,
  history: ChatMessage[],
  prompt: string,
  onToken: (partial: string) => void,
  signal?: AbortSignal,
): Promise<string> {
  if (!entry.apiKey.trim()) {
    throw new Error('Google Gemini API key is required. Add your key in AI Engine Settings.');
  }

  const base = entry.baseUrl.replace(/\/$/, '');
  const url = `${base}/models/${encodeURIComponent(entry.model)}:streamGenerateContent?alt=sse&key=${encodeURIComponent(entry.apiKey.trim())}`;

  const contents = [
    ...history.slice(-10).map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    })),
    { role: 'user', parts: [{ text: prompt }] },
  ];

  const resp = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal,
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents,
      generationConfig: {
        temperature: entry.temperature,
        maxOutputTokens: entry.maxTokens,
      },
    }),
  });

  if (!resp.ok) {
    const errText = await resp.text().catch(() => '');
    throw new Error(`Gemini API error (${resp.status}): ${errText || resp.statusText}`);
  }

  if (!resp.body) {
    throw new Error('Streaming response body unavailable from Gemini API.');
  }

  const reader = resp.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let fullText = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('data:')) continue;
      const payload = trimmed.slice(5).trim();
      if (!payload || payload === '[DONE]') continue;
      try {
        const parsed = JSON.parse(payload) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const delta = parsed.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '';
        if (delta) {
          fullText += delta;
          onToken(fullText);
        }
      } catch {
        // Ignore partial SSE JSON chunks
      }
    }
  }

  return fullText || '(Empty response returned by Gemini.)';
}

async function streamOpenAICompatible(
  entry: ProviderEntry,
  systemPrompt: string,
  history: ChatMessage[],
  prompt: string,
  onToken: (partial: string) => void,
  signal?: AbortSignal,
): Promise<string> {
  if (entry.requiresKey && !entry.apiKey.trim()) {
    throw new Error(`${entry.label} API key is required. Configure it in AI Engine Settings.`);
  }

  const base = entry.baseUrl.replace(/\/$/, '');
  const url = `${base}/chat/completions`;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (entry.apiKey.trim()) {
    headers.Authorization = `Bearer ${entry.apiKey.trim()}`;
  }

  const messages = [
    { role: 'system', content: systemPrompt },
    ...history.slice(-10).map((m) => ({ role: m.role, content: m.content })),
    { role: 'user', content: prompt },
  ];

  const resp = await fetch(url, {
    method: 'POST',
    headers,
    signal,
    body: JSON.stringify({
      model: entry.model,
      messages,
      temperature: entry.temperature,
      max_tokens: entry.maxTokens,
      stream: true,
    }),
  });

  if (!resp.ok) {
    const errText = await resp.text().catch(() => '');
    throw new Error(`${entry.label} error (${resp.status}): ${errText || resp.statusText}`);
  }

  if (!resp.body) {
    throw new Error(`No stream body returned by ${entry.label}.`);
  }

  const reader = resp.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let fullText = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('data:')) continue;
      const payload = trimmed.slice(5).trim();
      if (!payload || payload === '[DONE]') continue;
      try {
        const parsed = JSON.parse(payload) as {
          choices?: Array<{ delta?: { content?: string }; message?: { content?: string } }>;
        };
        const delta = parsed.choices?.[0]?.delta?.content ?? parsed.choices?.[0]?.message?.content ?? '';
        if (delta) {
          fullText += delta;
          onToken(fullText);
        }
      } catch {
        // Ignore partial SSE JSON chunks
      }
    }
  }

  return fullText || `(Empty response returned by ${entry.label}.)`;
}

async function streamAnthropic(
  entry: ProviderEntry,
  systemPrompt: string,
  history: ChatMessage[],
  prompt: string,
  onToken: (partial: string) => void,
  signal?: AbortSignal,
): Promise<string> {
  if (!entry.apiKey.trim()) {
    throw new Error('Anthropic API key is required. Configure it in AI Engine Settings.');
  }

  const base = entry.baseUrl.replace(/\/$/, '');
  const resp = await fetch(`${base}/messages`, {
    method: 'POST',
    signal,
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': entry.apiKey.trim(),
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: entry.model,
      system: systemPrompt,
      max_tokens: entry.maxTokens,
      temperature: entry.temperature,
      stream: true,
      messages: [
        ...history.slice(-10).map((m) => ({ role: m.role, content: m.content })),
        { role: 'user', content: prompt },
      ],
    }),
  });

  if (!resp.ok) {
    const errText = await resp.text().catch(() => '');
    throw new Error(`Anthropic error (${resp.status}): ${errText || resp.statusText}`);
  }

  if (!resp.body) {
    throw new Error('No stream body returned by Anthropic.');
  }

  const reader = resp.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let fullText = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('data:')) continue;
      const payload = trimmed.slice(5).trim();
      if (!payload) continue;
      try {
        const parsed = JSON.parse(payload) as {
          type?: string;
          delta?: { type?: string; text?: string };
        };
        if (parsed.type === 'content_block_delta' && parsed.delta?.text) {
          fullText += parsed.delta.text;
          onToken(fullText);
        }
      } catch {
        // Ignore non-JSON lines
      }
    }
  }

  return fullText || '(Empty response returned by Anthropic.)';
}

export async function streamAuraMindResponse(params: StreamAIParams): Promise<StreamAIResult> {
  const {
    prompt,
    history,
    providerSettings,
    twin,
    knowledgeBase,
    attachedDocs,
    language,
    complexity,
    personality,
    onToken,
    signal,
  } = params;

  // Handle interactive workspace & creative slash commands
  const trimmedPrompt = prompt.trim();
  const creativeCmd = trimmedPrompt.match(
    /^\/(mindmap|art|imagine|story|arena|debate|chart|game|music|beat|palette|memory|gradient|breathe|draw|sketch|board|kanban|typing)(?:\s+([\s\S]*))?$/i,
  );
  if (creativeCmd) {
    const cmd = creativeCmd[1].toLowerCase();
    const arg = (creativeCmd[2] ?? '').trim();
    let md = '';

    if (cmd === 'mindmap') {
      const spec = generateMindMapSpec(arg, attachedDocs);
      md = `Here is your interactive concept mind-map for **${spec.center}** — click any node or chip to dive deeper:\n\n\`\`\`auramind-mindmap\n${JSON.stringify(spec)}\n\`\`\``;
    } else if (cmd === 'art' || cmd === 'imagine') {
      const spec = generateArtSpec(arg || 'Obsidian Amber Constellation');
      md = `Generated custom vector artwork for **"${spec.prompt}"** — shuffle seed, remix inside **Creative Lab**, or download SVG/PNG:\n\n\`\`\`auramind-art\n${JSON.stringify(spec)}\n\`\`\``;
    } else if (cmd === 'draw' || cmd === 'sketch') {
      const sk = generateSketchSpec(arg || 'Aura Pixel Bot');
      md = `Interactive 16×16 **Pixel Draw Studio** ready for **${sk.title}** — click or drag to paint, toggle Mirror symmetry, and export SVG/PNG:\n\n\`\`\`auramind-sketch\n${JSON.stringify(sk)}\n\`\`\``;
    } else if (cmd === 'board' || cmd === 'kanban') {
      const brd = generateBoardSpec(arg, attachedDocs);
      md = `Interactive **Sprint Board** for **${brd.title}** — move tasks across columns or add your own:\n\n\`\`\`auramind-board\n${JSON.stringify(brd)}\n\`\`\``;
    } else if (cmd === 'typing') {
      const roundOffset =
        arg && !Number.isNaN(Number(arg))
          ? Number(arg)
          : arg.toLowerCase() === 'next'
            ? history.filter((m) => m.role === 'assistant').length
            : 0;
      const typ = generateTypingChallenge(roundOffset);
      md = `Test your speed on **${typ.title}** (${typ.language}) — start typing in the box below:\n\n\`\`\`auramind-typing\n${JSON.stringify(typ)}\n\`\`\``;
    } else if (cmd === 'story') {
      const turn = generateStoryTurn(arg || 'Signal from Kepler-442');
      md = `\`\`\`auramind-story\n${JSON.stringify(turn)}\n\`\`\``;
    } else if (cmd === 'music' || cmd === 'beat') {
      const seq = generateMusicPattern(arg || 'Lo-Fi Coding Chill');
      md = `Interactive 8-step synth pattern ready for **${seq.title}** — click cells to compose your own groove and press **Play Beat**:\n\n\`\`\`auramind-music\n${JSON.stringify(seq)}\n\`\`\``;
    } else if (cmd === 'palette') {
      const pal = generateColorPalette(arg || 'Obsidian Gold UI');
      md = `Custom UI palette for **${pal.title}** — click any color swatch to copy its Hex code or export CSS variables:\n\n\`\`\`auramind-palette\n${JSON.stringify(pal)}\n\`\`\``;
    } else if (cmd === 'memory') {
      const mem = generateMemoryGameSpec(arg || 'Tech & AI Stack');
      md = `Interactive **Memory Match** ready for **${mem.title}** — flip two tiles at a time to match all 6 pairs:\n\n\`\`\`auramind-memory\n${JSON.stringify(mem)}\n\`\`\``;
    } else if (cmd === 'gradient') {
      const grad = generateGradientSpec(arg || 'Obsidian Amber Glow');
      md = `Interactive CSS **Gradient Studio** for **${grad.title}** — tweak colors & angle live and copy CSS:\n\n\`\`\`auramind-gradient\n${JSON.stringify(grad)}\n\`\`\``;
    } else if (cmd === 'breathe') {
      const br = generateBreatheSpec(arg || 'Calm Study Rhythm');
      md = `Take a mindful pause with **${br.title}** — click **Start Session** below to follow the animated focus orb:\n\n\`\`\`auramind-breathe\n${JSON.stringify(br)}\n\`\`\``;
    } else if (cmd === 'chart') {
      const chart = generateChartSpec(arg, attachedDocs);
      md = `Visualizing **${chart.title}** — switch between Bar, Line, and Donut modes or export SVG/PNG:\n\n\`\`\`auramind-chart\n${JSON.stringify(chart)}\n\`\`\``;
    } else if (cmd === 'game') {
      const roundOffset =
        arg && !Number.isNaN(Number(arg))
          ? Number(arg)
          : arg.toLowerCase() === 'next'
            ? history.filter((m) => m.role === 'assistant').length
            : 0;
      const challenge = generateBugHuntChallenge(roundOffset);
      md = `Can you spot the buggy line in this **${challenge.language}** snippet? Click the suspect line below:\n\n\`\`\`auramind-game\n${JSON.stringify(challenge)}\n\`\`\``;
    } else {
      const arena = generateArenaComparison(
        arg || 'Should developers prioritize fundamentals or AI tooling?',
        cmd === 'debate' ? 'debate' : 'arena',
      );
      md = `\`\`\`auramind-arena\n${JSON.stringify(arena)}\n\`\`\``;
    }

    const streamed = await streamTextGradually(md, onToken, signal);
    return {
      content: streamed,
      kbMatches: [],
      modelUsed: 'AuraMind Creative Engine',
    };
  }

  // Handle interactive workspace slash commands (/quiz, /flashcards, /compare, /diagram, /review)
  const powerCmd = trimmedPrompt.match(/^\/(quiz|flashcards|compare|diagram|review)(?:\s+([\s\S]*))?$/i);
  if (powerCmd) {
    const cmd = powerCmd[1].toLowerCase();
    const arg = (powerCmd[2] ?? '').trim();
    let md = '';

    if (cmd === 'quiz') {
      const deck =
        attachedDocs.length > 0 ? buildStudyDeckFromDocument(attachedDocs[0]) : matchStudyDeck(arg || 'dsa');
      const qs = deck.questions
        .slice(0, 3)
        .map(
          (q, idx) =>
            `**Q${idx + 1}. ${q.question}**\n${q.options.map((opt, oi) => `- ${String.fromCharCode(65 + oi)}) ${opt}`).join('\n')}\n> _Answer: ${q.options[q.correctIndex]} — ${q.explanation}_`,
        )
        .join('\n\n');
      md = `### Interactive Quiz Preview: ${deck.title}\n${qs}\n\nWant clickable scoring & streak tracking? Open **Canvas & Tools → Study & Quiz** anytime!`;
    } else if (cmd === 'flashcards') {
      const deck =
        attachedDocs.length > 0 ? buildStudyDeckFromDocument(attachedDocs[0]) : matchStudyDeck(arg || 'react');
      const flashSpec = {
        title: deck.title,
        topic: deck.topic,
        cards: deck.cards.slice(0, 6).map((c) => ({ front: c.front, back: c.back, tag: c.tag })),
      };
      md = `### Flashcard Deck: ${deck.title}\nClick the card below to flip between prompt and answer, or launch **Study & Quiz Studio**:\n\n\`\`\`auramind-flashcards\n${JSON.stringify(flashSpec)}\n\`\`\``;
    } else if (cmd === 'compare') {
      md = buildCompareResponse(arg || 'React vs Next.js');
    } else if (cmd === 'diagram') {
      md = buildDiagramResponse(arg || 'AuraMind AI Pipeline');
    } else {
      md = buildReviewResponse(arg);
    }

    const streamed = await streamTextGradually(md, onToken, signal);
    return {
      content: streamed,
      kbMatches: [],
      modelUsed: 'AuraMind Studio Command',
    };
  }

  // Handle instant slash explorer commands straight inside chat (/wiki, /define, /weather)
  const slashMatch = trimmedPrompt.match(/^\/(wiki|define|weather)\s+(.+)$/i);
  if (slashMatch) {
    const [, cmd, query] = slashMatch;
    const lowerCmd = cmd.toLowerCase();
    let md = '';

    if (lowerCmd === 'wiki') {
      const res = await lookupWikipedia(query, signal);
      md = res.data
        ? `### Wikipedia: ${res.data.title}\n${res.data.description ? `_${res.data.description}_\n\n` : ''}${res.data.extract}\n\n[Read full article](${res.data.url})`
        : `**Live Explorer Notice:** ${res.error ?? 'Wikipedia lookup unavailable.'}`;
    } else if (lowerCmd === 'define') {
      const res = await lookupDictionary(query, signal);
      if (res.data) {
        const defs = res.data.meanings
          .map(
            (m) =>
              `**${m.partOfSpeech}**\n${m.definitions
                .map((d) => `- ${d.definition}${d.example ? ` _("${d.example}")_` : ''}`)
                .join('\n')}`,
          )
          .join('\n\n');
        md = `### Dictionary: ${res.data.word}${res.data.phonetic ? ` (${res.data.phonetic})` : ''}\n${defs}\n\n[Dictionary Source](${res.data.sourceUrl})`;
      } else {
        md = `**Live Explorer Notice:** ${res.error ?? 'Dictionary lookup unavailable.'}`;
      }
    } else {
      const res = await lookupWeather(query, signal);
      md = res.data
        ? `### Weather: ${res.data.location}${res.data.country ? `, ${res.data.country}` : ''}\n- **Temperature:** ${res.data.temperatureC}°C\n- **Condition:** ${res.data.condition}\n- **Wind:** ${res.data.windKmh} km/h${res.data.humidity !== undefined ? `\n- **Humidity:** ${res.data.humidity}%` : ''}\n\n[Source: Open-Meteo](${res.data.sourceUrl})`
        : `**Live Explorer Notice:** ${res.error ?? 'Weather lookup unavailable.'}`;
    }

    const streamed = await streamTextGradually(md, onToken, signal);
    return {
      content: streamed,
      kbMatches: [],
      modelUsed: 'AuraMind Live Explorer',
    };
  }

  const { matches, matchedEntries } = retrieveKnowledgeMatches(prompt, knowledgeBase, 3);
  const activeEntry = providerSettings.providers[providerSettings.activeProvider];

  if (activeEntry.id === 'builtin') {
    const builtText = buildBuiltinResponse({
      prompt,
      history,
      twin,
      matchedEntries,
      attachedDocs,
      language,
      complexity,
      personality,
    });

    if (builtText !== null) {
      const finalContent = await streamTextGradually(builtText, onToken, signal);
      return {
        content: finalContent,
        kbMatches: matches,
        modelUsed: 'AuraMind Built-in Engine',
      };
    }

    const liveResult = signal?.aborted
      ? null
      : await tryNaturalLiveLookup(prompt.trim(), language, signal);

    if (liveResult) {
      const finalContent = await streamTextGradually(liveResult.content, onToken, signal);
      return {
        content: finalContent,
        kbMatches: matches,
        modelUsed: liveResult.modelUsed,
      };
    }

    const fallbackText = buildFinalBuiltinFallback(prompt.trim(), language, personality);
    const finalContent = await streamTextGradually(fallbackText, onToken, signal);
    return {
      content: finalContent,
      kbMatches: matches,
      modelUsed: 'AuraMind Built-in Engine',
    };
  }

  const systemPrompt = buildAuraSystemPrompt({
    twin,
    language,
    complexity,
    personality,
    matchedKB: matchedEntries,
    attachedDocs,
  });

  let content = '';
  if (activeEntry.id === 'gemini') {
    content = await streamGemini(activeEntry, systemPrompt, history, prompt, onToken, signal);
  } else if (activeEntry.id === 'anthropic') {
    content = await streamAnthropic(activeEntry, systemPrompt, history, prompt, onToken, signal);
  } else {
    content = await streamOpenAICompatible(activeEntry, systemPrompt, history, prompt, onToken, signal);
  }

  return {
    content,
    kbMatches: matches,
    modelUsed: `${activeEntry.label} (${activeEntry.model})`,
  };
}

export async function testProviderConnection(
  entry: ProviderEntry,
): Promise<{ ok: boolean; message: string; latencyMs: number }> {
  const started = performance.now();

  if (entry.id === 'builtin') {
    return {
      ok: true,
      message: 'AuraMind Built-in Engine is active and ready offline (0 external dependencies).',
      latencyMs: Math.round(performance.now() - started),
    };
  }

  if (entry.requiresKey && !entry.apiKey.trim()) {
    return {
      ok: false,
      message: `Missing API key for ${entry.label}. Paste a valid key and save before testing.`,
      latencyMs: Math.round(performance.now() - started),
    };
  }

  try {
    if (entry.id === 'gemini') {
      const base = entry.baseUrl.replace(/\/$/, '');
      const url = `${base}/models/${encodeURIComponent(entry.model)}:generateContent?key=${encodeURIComponent(entry.apiKey.trim())}`;
      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: 'Reply with "OK" only.' }] }],
          generationConfig: { maxOutputTokens: 16 },
        }),
      });
      const latencyMs = Math.round(performance.now() - started);
      if (!resp.ok) {
        const msg = await resp.text().catch(() => resp.statusText);
        return { ok: false, message: `Gemini rejected request (${resp.status}): ${msg.slice(0, 180)}`, latencyMs };
      }
      return { ok: true, message: `Connected to Google Gemini (${entry.model}) successfully.`, latencyMs };
    }

    if (entry.id === 'anthropic') {
      const base = entry.baseUrl.replace(/\/$/, '');
      const resp = await fetch(`${base}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': entry.apiKey.trim(),
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify({
          model: entry.model,
          max_tokens: 16,
          messages: [{ role: 'user', content: 'Reply with OK.' }],
        }),
      });
      const latencyMs = Math.round(performance.now() - started);
      if (!resp.ok) {
        const msg = await resp.text().catch(() => resp.statusText);
        return { ok: false, message: `Anthropic error (${resp.status}): ${msg.slice(0, 180)}`, latencyMs };
      }
      return { ok: true, message: `Connected to Anthropic (${entry.model}) successfully.`, latencyMs };
    }

    const base = entry.baseUrl.replace(/\/$/, '');
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (entry.apiKey.trim()) headers.Authorization = `Bearer ${entry.apiKey.trim()}`;

    const resp = await fetch(`${base}/chat/completions`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: entry.model,
        max_tokens: 16,
        messages: [{ role: 'user', content: 'Reply with OK.' }],
      }),
    });
    const latencyMs = Math.round(performance.now() - started);
    if (!resp.ok) {
      const msg = await resp.text().catch(() => resp.statusText);
      return { ok: false, message: `${entry.label} error (${resp.status}): ${msg.slice(0, 180)}`, latencyMs };
    }
    return { ok: true, message: `Connected to ${entry.label} (${entry.model}) successfully.`, latencyMs };
  } catch (err) {
    const latencyMs = Math.round(performance.now() - started);
    return {
      ok: false,
      message:
        err instanceof Error
          ? `Network/CORS error reaching ${entry.label}: ${err.message}`
          : `Failed to reach ${entry.label}.`,
      latencyMs,
    };
  }
}

export function enhanceUserPrompt(raw: string): string {
  const clean = raw.trim();
  if (!clean) return '';
  const lower = clean.toLowerCase();

  if (/\b(build|create|make|design)\b/i.test(lower)) {
    return `${clean} — provide responsive layout, accessible semantic HTML, clean modular CSS using dark ambient styling, and interactive JavaScript with edge-case handling.`;
  }
  if (/\b(explain|what is|how does|samjhao|kya hai)\b/i.test(lower)) {
    return `${clean} — break this down with an intuitive real-world analogy first, then key mechanisms, a practical example, and common pitfalls to avoid.`;
  }
  if (/\b(code|debug|fix|optimize|refactor|sql|react|python|typescript)\b/i.test(lower)) {
    return `${clean} — include clean strongly-typed code, explain time/space trade-offs, and highlight boundary edge cases cleanly.`;
  }
  if (/\b(study|roadmap|learn|prepare|exam)\b/i.test(lower)) {
    return `${clean} — structure into a realistic week-by-week action plan with daily time blocks, hands-on mini-projects, and self-test milestones.`;
  }
  return `${clean} — give a clear, structured, accurate breakdown with concrete examples and actionable next steps.`;
}

export function generateCodeLocally(prompt: string): {
  name: string;
  html: string;
  css: string;
  js: string;
} {
  const lower = prompt.toLowerCase();

  if (lower.includes('todo') || lower.includes('task')) {
    return {
      name: 'Interactive Todo Widget',
      html: `<div class="todo-app">
  <h2>Daily Focus Tasks</h2>
  <form id="todoForm" class="row">
    <input id="todoInput" type="text" placeholder="Add a task..." required />
    <button type="submit">Add</button>
  </form>
  <ul id="todoList"></ul>
</div>`,
      css: `body { font-family: Inter, sans-serif; background: #0f172a; color: #f8fafc; display: grid; place-items: center; min-height: 100vh; margin: 0; }
.todo-app { width: min(92vw, 380px); background: #1e293b; padding: 24px; border-radius: 16px; border: 1px solid #334155; }
.row { display: flex; gap: 8px; margin-bottom: 16px; }
input { flex: 1; padding: 10px 12px; border-radius: 8px; border: 1px solid #475569; background: #0f172a; color: white; }
button { padding: 10px 16px; border-radius: 8px; border: none; background: #6366f1; color: white; font-weight: 600; cursor: pointer; }
ul { list-style: none; padding: 0; margin: 0; display: grid; gap: 8px; }
li { display: flex; justify-content: space-between; align-items: center; padding: 10px 12px; background: #0f172a; border-radius: 8px; cursor: pointer; }
li.done { text-decoration: line-through; opacity: 0.6; }`,
      js: `const form = document.getElementById('todoForm');
const input = document.getElementById('todoInput');
const list = document.getElementById('todoList');

form?.addEventListener('submit', (e) => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text) return;
  const li = document.createElement('li');
  li.textContent = text;
  li.addEventListener('click', () => li.classList.toggle('done'));
  list?.appendChild(li);
  input.value = '';
  console.log('Added task:', text);
});`,
    };
  }

  if (lower.includes('timer') || lower.includes('pomodoro') || lower.includes('clock')) {
    return {
      name: 'Pomodoro Study Timer',
      html: `<div class="timer-card">
  <span class="tag">Focus Session</span>
  <div id="display" class="time">25:00</div>
  <div class="controls">
    <button id="startBtn">Start</button>
    <button id="resetBtn" class="secondary">Reset</button>
  </div>
</div>`,
      css: `body { margin: 0; min-height: 100vh; display: grid; place-items: center; font-family: Inter, sans-serif; background: #090d16; color: #f8fafc; }
.timer-card { text-align: center; padding: 32px; border-radius: 20px; background: #111827; border: 1px solid #1f2937; width: 300px; }
.tag { font-size: 12px; color: #34d399; text-transform: uppercase; letter-spacing: 0.08em; font-weight: 700; }
.time { font-size: 52px; font-weight: 700; margin: 16px 0; font-variant-numeric: tabular-nums; }
.controls { display: flex; gap: 10px; justify-content: center; }
button { padding: 10px 18px; border-radius: 10px; border: none; background: #10b981; color: #052e16; font-weight: 700; cursor: pointer; }
button.secondary { background: #1f2937; color: #e2e8f0; }`,
      js: `let seconds = 25 * 60;
let intervalId = null;
const display = document.getElementById('display');
const startBtn = document.getElementById('startBtn');
const resetBtn = document.getElementById('resetBtn');

function render() {
  const m = String(Math.floor(seconds / 60)).padStart(2, '0');
  const s = String(seconds % 60).padStart(2, '0');
  if (display) display.textContent = \`\${m}:\${s}\`;
}

startBtn?.addEventListener('click', () => {
  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
    startBtn.textContent = 'Start';
    return;
  }
  startBtn.textContent = 'Pause';
  intervalId = setInterval(() => {
    if (seconds > 0) seconds -= 1;
    render();
  }, 1000);
});

resetBtn?.addEventListener('click', () => {
  if (intervalId) clearInterval(intervalId);
  intervalId = null;
  seconds = 25 * 60;
  if (startBtn) startBtn.textContent = 'Start';
  render();
});`,
    };
  }

  if (lower.includes('snake')) {
    return {
      name: 'Neon Snake Mini-Game',
      html: `<div class="game-wrap">
  <div class="hud"><span>Neon Snake</span><span id="score">Score: 0</span></div>
  <canvas id="board" width="240" height="240"></canvas>
  <button id="restartBtn">Restart</button>
</div>`,
      css: `body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #090b10; color: #f8fafc; font-family: Inter, sans-serif; }
.game-wrap { display: flex; flex-direction: column; align-items: center; gap: 10px; background: #141821; padding: 16px; border-radius: 16px; border: 1px solid rgba(245,158,11,0.35); }
.hud { width: 100%; display: flex; justify-content: space-between; font-weight: 700; font-size: 13px; color: #fbbf24; }
canvas { background: #07090d; border-radius: 10px; border: 1px solid rgba(255,255,255,0.12); }
button { padding: 8px 16px; border-radius: 8px; border: none; background: #f59e0b; color: #09090b; font-weight: 700; cursor: pointer; }`,
      js: `const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const size = 12, cells = 20;
let snake = [{x:10,y:10}], dir = {x:1,y:0}, food = {x:15,y:10}, score = 0;

function reset() {
  snake = [{x:10,y:10}]; dir = {x:1,y:0}; score = 0;
  food = {x: Math.floor(Math.random()*cells), y: Math.floor(Math.random()*cells)};
  scoreEl.textContent = 'Score: 0';
}

window.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowUp' && dir.y === 0) dir = {x:0,y:-1};
  if (e.key === 'ArrowDown' && dir.y === 0) dir = {x:0,y:1};
  if (e.key === 'ArrowLeft' && dir.x === 0) dir = {x:-1,y:0};
  if (e.key === 'ArrowRight' && dir.x === 0) dir = {x:1,y:0};
});

document.getElementById('restartBtn')?.addEventListener('click', reset);

setInterval(() => {
  const head = {x: (snake[0].x + dir.x + cells) % cells, y: (snake[0].y + dir.y + cells) % cells};
  if (snake.some((s) => s.x === head.x && s.y === head.y)) { reset(); return; }
  snake.unshift(head);
  if (head.x === food.x && head.y === food.y) {
    score += 10; scoreEl.textContent = 'Score: ' + score;
    food = {x: Math.floor(Math.random()*cells), y: Math.floor(Math.random()*cells)};
  } else snake.pop();

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#10b981';
  ctx.fillRect(food.x*size, food.y*size, size-1, size-1);
  ctx.fillStyle = '#f59e0b';
  snake.forEach((s) => ctx.fillRect(s.x*size, s.y*size, size-1, size-1));
}, 130);`,
    };
  }

  if (lower.includes('glass') || lower.includes('clock') || lower.includes('card')) {
    return {
      name: 'Glass Ambient Clock',
      html: `<div class="glass-card">
  <span class="pill">LIVE DIGITAL STUDIO</span>
  <div id="clock" class="clock">00:00:00</div>
  <div id="dateLabel" class="sub">Loading date...</div>
</div>`,
      css: `body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: radial-gradient(circle at top right, #f59e0b33, #0b0c0f 65%); font-family: Inter, sans-serif; color: #f8fafc; }
.glass-card { padding: 30px 36px; border-radius: 22px; background: rgba(255,255,255,0.06); backdrop-filter: blur(14px); border: 1px solid rgba(255,255,255,0.16); text-align: center; box-shadow: 0 24px 60px rgba(0,0,0,0.45); }
.pill { font-size: 10px; font-weight: 800; letter-spacing: 0.14em; color: #fbbf24; }
.clock { font-size: 46px; font-weight: 800; margin: 10px 0 4px; font-variant-numeric: tabular-nums; }
.sub { font-size: 13px; color: #cbd5e1; }`,
      js: `function tick() {
  const now = new Date();
  const c = document.getElementById('clock');
  const d = document.getElementById('dateLabel');
  if (c) c.textContent = now.toLocaleTimeString();
  if (d) d.textContent = now.toDateString();
}
tick();
setInterval(tick, 1000);`,
    };
  }

  if (lower.includes('calculator') || lower.includes('calc')) {
    return {
      name: 'Interactive Calculator',
      html: `<div class="calc">
  <input id="calcScreen" readonly value="0" aria-label="Calculator display" />
  <div class="keys" id="calcKeys">
    <button data-k="C" class="op">C</button><button data-k="(" class="op">(</button><button data-k=")" class="op">)</button><button data-k="/" class="op">/</button>
    <button data-k="7">7</button><button data-k="8">8</button><button data-k="9">9</button><button data-k="*" class="op">*</button>
    <button data-k="4">4</button><button data-k="5">5</button><button data-k="6">6</button><button data-k="-" class="op">-</button>
    <button data-k="1">1</button><button data-k="2">2</button><button data-k="3">3</button><button data-k="+" class="op">+</button>
    <button data-k="0" style="grid-column: span 2">0</button><button data-k=".">.</button><button data-k="=" class="eq">=</button>
  </div>
</div>`,
      css: `body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #0b0c0f; font-family: Inter, sans-serif; }
.calc { width: 270px; background: #171921; border: 1px solid rgba(255,255,255,0.12); border-radius: 18px; padding: 16px; box-shadow: 0 18px 40px rgba(0,0,0,0.45); }
#calcScreen { width: 100%; box-sizing: border-box; padding: 12px; font-size: 24px; text-align: right; border-radius: 10px; border: 1px solid rgba(255,255,255,0.1); background: #0b0c0f; color: #f8fafc; margin-bottom: 12px; }
.keys { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
button { padding: 12px; border-radius: 10px; border: none; background: #1e212b; color: #f3f4f6; font-weight: 600; font-size: 15px; cursor: pointer; }
button.op { color: #fbbf24; }
button.eq { background: #f59e0b; color: #09090b; font-weight: 800; }`,
      js: `const screen = document.getElementById('calcScreen');
let expr = '';
document.getElementById('calcKeys')?.addEventListener('click', (e) => {
  const k = e.target.closest('button')?.dataset.k;
  if (!k) return;
  if (k === 'C') { expr = ''; screen.value = '0'; return; }
  if (k === '=') {
    try {
      const cleaned = expr.replace(/[^0-9+\\-*/(). ]/g, '');
      const result = Function('"use strict";return (' + cleaned + ')')();
      expr = String(result);
      screen.value = expr;
    } catch { screen.value = 'Error'; expr = ''; }
    return;
  }
  expr += k;
  screen.value = expr;
});`,
    };
  }

  return {
    name: `AI Generated: ${prompt.slice(0, 28) || 'Interactive Component'}`,
    html: `<section class="panel">
  <h2>${prompt.replace(/[<>&]/g, '') || 'Interactive Aura Component'}</h2>
  <p>Live generated prototype inside AuraMind Code Studio.</p>
  <button id="actionBtn">Run Action</button>
  <div id="status" class="status">Ready</div>
</section>`,
    css: `body { margin: 0; min-height: 100vh; display: grid; place-items: center; font-family: Inter, sans-serif; background: linear-gradient(135deg, #0f172a, #1e1b4b); color: #f8fafc; }
.panel { width: min(90vw, 400px); padding: 28px; border-radius: 18px; background: rgba(15, 23, 42, 0.85); border: 1px solid rgba(148, 163, 184, 0.25); }
button { margin-top: 12px; padding: 10px 18px; border-radius: 10px; border: none; background: #6366f1; color: white; font-weight: 600; cursor: pointer; }
.status { margin-top: 14px; font-size: 13px; color: #a5b4fc; }`,
    js: `let runs = 0;
document.getElementById('actionBtn')?.addEventListener('click', () => {
  runs += 1;
  const el = document.getElementById('status');
  if (el) el.textContent = \`Executed #\${runs} at \${new Date().toLocaleTimeString()}\`;
  console.log('Action triggered:', runs);
});`,
  };
}
