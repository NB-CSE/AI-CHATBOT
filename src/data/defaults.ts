import {
  ChatFolder,
  CodeProject,
  Conversation,
  KnowledgeEntry,
  ProviderSettings,
  TwinConfig,
  UIPreferences,
} from '../types/auramind';

export const DEFAULT_TWIN: TwinConfig = {
  name: 'Aura',
  tagline: 'Your Personal AI Twin & Knowledge Companion',
  avatarEmoji: '✨',
  communicationStyle: 'warm',
  systemInstructions:
    'Always be clear, encouraging, structured, and accurate. Adapt depth to Beginner or Expert mode, honor English/Hindi/Hinglish preference, and cite uploaded documents or Knowledge Base entries when used.',
  welcomeMessage:
    'Namaste! I am Aura, your Personal AI Twin. Ask me anything, attach documents for instant insights, test HTML/CSS/JS live in Code Studio, or solve math step by step.',
  faqs: [
    {
      id: 'faq-1',
      question: 'What can AuraMind v2.0 do right now?',
      answer:
        'AuraMind provides AI Chat with streaming & Hindi/English/Hinglish support, a customizable Personal AI Twin + Knowledge Base, Multi-Document Q&A (PDF, DOCX, CSV, JSON, MD, TXT, code), Live Canvas & Code Studio, Step-by-Step Math & Units Assistant, Live Explorer (Wikipedia, Dictionary, Weather), and configurable AI Providers.',
    },
    {
      id: 'faq-2',
      question: 'Do I need an API key to try AuraMind?',
      answer:
        'No! The Built-in Local Intelligence Engine works offline immediately for Knowledge Base Q&A, document analysis, math solving, code generation, and bilingual guidance. Connect Gemini, OpenAI, Anthropic, OpenRouter, or Ollama anytime in Settings.',
    },
    {
      id: 'faq-3',
      question: 'How does my Knowledge Base personalize answers?',
      answer:
        'Every time you ask a question, AuraMind scores your Knowledge Base entries by topic, question, and keywords and injects the best matches directly into the AI context with source badges.',
    },
  ],
};

export const DEFAULT_KNOWLEDGE_BASE: KnowledgeEntry[] = [
  {
    id: 'kb-1',
    topic: 'AuraMind Platform',
    question: 'How do I switch between Beginner Mode and Expert Mode?',
    keywords: ['beginner', 'expert', 'mode', 'difficulty', 'simple', 'advanced'],
    response:
      'Use the Complexity toggle in the top header bar to switch between Beginner Mode (simple analogies, step-by-step clarity) and Expert Mode (concise technical depth, architecture, edge cases).',
    updatedAt: Date.now() - 86400000,
  },
  {
    id: 'kb-2',
    topic: 'Study Techniques',
    question: 'What is the best study technique for retaining technical concepts?',
    keywords: ['study', 'pomodoro', 'active recall', 'spaced repetition', 'notes', 'exam'],
    response:
      'Combine Active Recall (self-quizzing without looking at notes) with Spaced Repetition (reviewing at 1, 3, 7, and 21 days) and 25-minute Pomodoro focus blocks. Upload your notes in Document Assistant to extract summaries and study points automatically.',
    updatedAt: Date.now() - 43200000,
  },
  {
    id: 'kb-3',
    topic: 'Code Studio Workflow',
    question: 'How do I test HTML, CSS, and JavaScript in Live Canvas?',
    keywords: ['code', 'html', 'css', 'javascript', 'canvas', 'preview', 'download'],
    response:
      'Open Live Code Studio from the sidebar, write or AI-generate HTML, CSS, and JS in the three tabs, inspect console logs or syntax errors in real time, and export your project as a standalone HTML file or ZIP bundle.',
    updatedAt: Date.now() - 21600000,
  },
];

export const DEFAULT_FOLDERS: ChatFolder[] = [
  { id: 'folder-general', name: 'General', color: '#6366f1' },
  { id: 'folder-study', name: 'Study & Notes', color: '#10b981' },
  { id: 'folder-coding', name: 'Coding & Dev', color: '#f59e0b' },
  { id: 'folder-docs', name: 'Docs & Research', color: '#ec4899' },
];

export const DEFAULT_PREFERENCES: UIPreferences = {
  theme: 'dark',
  ambientVibe: 'obsidian-gold',
  language: 'en',
  complexity: 'beginner',
  personality: 'balanced',
  focusMode: false,
  highContrast: false,
  largeText: false,
  reduceMotion: false,
  voiceAutoSpeak: false,
};

export const DEFAULT_PROVIDER_SETTINGS: ProviderSettings = {
  activeProvider: 'builtin',
  providers: {
    builtin: {
      id: 'builtin',
      label: 'AuraMind Built-in Engine (Offline Ready)',
      apiKey: '',
      baseUrl: 'local://auramind-v2',
      model: 'auramind-hybrid-v2',
      availableModels: ['auramind-hybrid-v2'],
      temperature: 0.7,
      maxTokens: 2048,
      requiresKey: false,
    },
    gemini: {
      id: 'gemini',
      label: 'Google Gemini',
      apiKey: '',
      baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
      model: 'gemini-2.5-flash',
      availableModels: ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.0-flash'],
      temperature: 0.7,
      maxTokens: 4096,
      requiresKey: true,
    },
    openai: {
      id: 'openai',
      label: 'OpenAI',
      apiKey: '',
      baseUrl: 'https://api.openai.com/v1',
      model: 'gpt-4o-mini',
      availableModels: ['gpt-4o-mini', 'gpt-4o', 'o3-mini'],
      temperature: 0.7,
      maxTokens: 4096,
      requiresKey: true,
    },
    anthropic: {
      id: 'anthropic',
      label: 'Anthropic Claude',
      apiKey: '',
      baseUrl: 'https://api.anthropic.com/v1',
      model: 'claude-sonnet-4-20250514',
      availableModels: ['claude-sonnet-4-20250514', 'claude-3-5-haiku-20241022'],
      temperature: 0.7,
      maxTokens: 4096,
      requiresKey: true,
    },
    openrouter: {
      id: 'openrouter',
      label: 'OpenRouter',
      apiKey: '',
      baseUrl: 'https://openrouter.ai/api/v1',
      model: 'google/gemini-2.5-flash',
      availableModels: [
        'google/gemini-2.5-flash',
        'openai/gpt-4o-mini',
        'anthropic/claude-3.5-sonnet',
        'meta-llama/llama-3.3-70b-instruct',
      ],
      temperature: 0.7,
      maxTokens: 4096,
      requiresKey: true,
    },
    ollama: {
      id: 'ollama',
      label: 'Ollama (Local Server)',
      apiKey: '',
      baseUrl: 'http://localhost:11434/v1',
      model: 'llama3.2',
      availableModels: ['llama3.2', 'qwen2.5-coder', 'mistral', 'gemma2'],
      temperature: 0.7,
      maxTokens: 2048,
      requiresKey: false,
    },
    custom: {
      id: 'custom',
      label: 'Custom OpenAI-Compatible API',
      apiKey: '',
      baseUrl: 'https://api.groq.com/openai/v1',
      model: 'llama-3.3-70b-versatile',
      availableModels: ['llama-3.3-70b-versatile', 'mixtral-8x7b-32768'],
      temperature: 0.7,
      maxTokens: 4096,
      requiresKey: true,
    },
  },
};

export const DEFAULT_CODE_PROJECT: CodeProject = {
  id: 'proj-starter',
  name: 'Interactive Aura Pulse Card',
  html: `<div class="card">
  <span class="badge">AuraMind Canvas</span>
  <h1>Interactive Counter & Theme</h1>
  <p>Edit HTML, CSS, or JavaScript to test live changes immediately.</p>
  <div class="actions">
    <button id="incBtn">Clicks: <strong id="count">0</strong></button>
    <button id="pulseBtn" class="ghost">Toggle Glow</button>
  </div>
</div>`,
  css: `body {
  margin: 0;
  min-height: 100vh;
  display: grid;
  place-items: center;
  font-family: Inter, system-ui, sans-serif;
  background: radial-gradient(circle at top right, rgba(245, 158, 11, 0.14), #0b0c0f 65%);
  color: #f3f4f6;
}

.card {
  width: min(90vw, 380px);
  padding: 28px;
  border-radius: 20px;
  background: #171921;
  border: 1px solid rgba(255, 255, 255, 0.12);
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.5);
  transition: box-shadow 0.3s ease, transform 0.3s ease, border-color 0.3s ease;
}

.card.glow {
  border-color: rgba(245, 158, 11, 0.65);
  box-shadow: 0 0 42px rgba(245, 158, 11, 0.3);
  transform: translateY(-2px);
}

.badge {
  display: inline-block;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
  background: rgba(245, 158, 11, 0.16);
  color: #fbbf24;
}

h1 { font-size: 20px; margin: 14px 0 8px; }
p { font-size: 14px; color: #cbd5e1; line-height: 1.5; }

.actions { display: flex; gap: 10px; margin-top: 18px; }

button {
  padding: 10px 16px;
  border-radius: 10px;
  border: none;
  background: #f59e0b;
  color: #09090b;
  font-weight: 700;
  cursor: pointer;
}

button.ghost {
  background: transparent;
  color: #f3f4f6;
  border: 1px solid rgba(255, 255, 255, 0.22);
}`,
  js: `let count = 0;
const countEl = document.getElementById('count');
const cardEl = document.querySelector('.card');

document.getElementById('incBtn')?.addEventListener('click', () => {
  count += 1;
  if (countEl) countEl.textContent = String(count);
  console.log('Counter updated to:', count);
});

document.getElementById('pulseBtn')?.addEventListener('click', () => {
  cardEl?.classList.toggle('glow');
  console.log('Glow toggled');
});`,
  updatedAt: Date.now(),
};

export function createWelcomeConversation(welcomeMessage: string): Conversation {
  const now = Date.now();
  return {
    id: 'conv-welcome',
    title: 'Welcome to AuraMind v2.0',
    folderId: 'folder-general',
    createdAt: now,
    updatedAt: now,
    attachedDocIds: [],
    messages: [
      {
        id: 'msg-welcome',
        role: 'assistant',
        content: welcomeMessage,
        createdAt: now,
        modelUsed: 'AuraMind Built-in Engine',
      },
    ],
  };
}

export interface SmartPromptItem {
  id: string;
  category: string;
  title: string;
  prompt: string;
}

export const SMART_PROMPTS: SmartPromptItem[] = [
  {
    id: 'sp-1',
    category: 'Student',
    title: 'Explain Recursion Simply',
    prompt: 'Explain recursion with a real-life analogy and a simple Python example.',
  },
  {
    id: 'sp-2',
    category: 'Developer',
    title: 'Debug Async Code',
    prompt: 'Show common async/await error handling pitfalls in TypeScript and how to fix them cleanly.',
  },
  {
    id: 'sp-3',
    category: 'Hinglish',
    title: 'Hinglish Study Plan',
    prompt: 'Mujhe DSA aur Web Development ke liye ek practical 4-week study roadmap Hinglish mein do.',
  },
  {
    id: 'sp-4',
    category: 'Math',
    title: 'Solve Quadratic Equation',
    prompt: 'Solve 2x^2 - 7x + 3 = 0 step by step and explain the quadratic formula.',
  },
  {
    id: 'sp-5',
    category: 'Creator',
    title: 'YouTube Intro Script',
    prompt: 'Write a 60-second energetic YouTube intro script explaining how AI assistants boost productivity.',
  },
  {
    id: 'sp-6',
    category: 'Hindi',
    title: 'AI Overview in Hindi',
    prompt: 'कृत्रिम बुद्धिमत्ता (Artificial Intelligence) क्या है और यह छात्रों की कैसे मदद कर सकती है? सरल हिंदी में समझाएं।',
  },
];

export interface Phase2ModulePreview {
  id: string;
  section: string;
  title: string;
  description: string;
  phase: 'Phase 2' | 'Phase 3';
}

export const PHASE2_ROADMAP: Phase2ModulePreview[] = [
  {
    id: 'study',
    section: '5.1',
    title: 'AI Study Assistant',
    description: 'MCQs, practice tests, flashcards, study schedules & progress tracker.',
    phase: 'Phase 2',
  },
  {
    id: 'coding-mentor',
    section: '5.2',
    title: 'AI Coding Mentor',
    description: 'Multi-language debugging, project scaffolds, SQL helper & coding drills.',
    phase: 'Phase 2',
  },
  {
    id: 'resume',
    section: '5.3',
    title: 'Resume & Career Studio',
    description: 'ATS resume builder, cover letters, mock interviews & LinkedIn optimization.',
    phase: 'Phase 2',
  },
  {
    id: 'research',
    section: '5.4',
    title: 'AI Research Assistant',
    description: 'Multi-source comparison, structured reports & live citation synthesis.',
    phase: 'Phase 2',
  },
  {
    id: 'writing',
    section: '5.5',
    title: 'Writing & Creative Studio',
    description: 'Blogs, Reels/YouTube scripts, grammar polish, tone presets & translations.',
    phase: 'Phase 3',
  },
  {
    id: 'productivity',
    section: '5.7',
    title: 'AI Productivity Hub',
    description: 'Daily task lists, goals, schedules, reminders & daily recaps.',
    phase: 'Phase 3',
  },
  {
    id: 'image-gen',
    section: '5.8',
    title: 'AI Image Generation',
    description: 'Prompt-to-image generator with visual style presets and downloads.',
    phase: 'Phase 3',
  },
  {
    id: 'quiz-battle',
    section: '6.0',
    title: 'AI Quiz Battle & Learning Paths',
    description: 'Gamified quizzes and personalized skill learning roadmaps.',
    phase: 'Phase 3',
  },
];
