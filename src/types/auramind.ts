export type WorkspaceView =
  | 'dashboard'
  | 'chat'
  | 'twin'
  | 'docs'
  | 'code'
  | 'math'
  | 'explorer'
  | 'knowledge'
  | 'settings';

export type ToolPanelTab = 'code' | 'docs' | 'study' | 'create' | 'math' | 'explorer';
export type AmbientVibe = 'obsidian-gold' | 'emerald-matrix' | 'cyber-cyan' | 'rose-aurora';
export type SettingsModalTab = 'twin' | 'knowledge' | 'providers' | 'preferences';

export type LanguageMode = 'en' | 'hi' | 'hinglish';
export type ComplexityMode = 'beginner' | 'expert';
export type PersonalityMode = 'balanced' | 'teacher' | 'developer' | 'researcher' | 'writer';

export type ProviderId =
  | 'builtin'
  | 'gemini'
  | 'openai'
  | 'anthropic'
  | 'openrouter'
  | 'ollama'
  | 'custom';

export type FeedbackRating = 'up' | 'down' | null;

export interface KnowledgeMatch {
  entryId: string;
  topic: string;
  question: string;
  score: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: number;
  attachedDocNames?: string[];
  kbMatches?: KnowledgeMatch[];
  feedback?: FeedbackRating;
  modelUsed?: string;
}

export interface ChatFolder {
  id: string;
  name: string;
  color: string;
}

export interface Conversation {
  id: string;
  title: string;
  folderId: string;
  pinned?: boolean;
  createdAt: number;
  updatedAt: number;
  messages: ChatMessage[];
  attachedDocIds: string[];
}

export interface FlashcardItem {
  id: string;
  front: string;
  back: string;
  tag: string;
  mastered?: boolean;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface StudyDeck {
  id: string;
  title: string;
  topic: string;
  cards: FlashcardItem[];
  questions: QuizQuestion[];
}

export interface TwinFAQ {
  id: string;
  question: string;
  answer: string;
}

export interface TwinConfig {
  name: string;
  tagline: string;
  avatarEmoji: string;
  communicationStyle: 'warm' | 'concise' | 'socratic' | 'executive' | 'playful';
  systemInstructions: string;
  welcomeMessage: string;
  faqs: TwinFAQ[];
}

export interface KnowledgeEntry {
  id: string;
  topic: string;
  question: string;
  keywords: string[];
  response: string;
  updatedAt: number;
}

export interface DocumentItem {
  id: string;
  name: string;
  ext: string;
  size: number;
  textContent: string;
  wordCount: number;
  lineCount: number;
  charCount: number;
  uploadedAt: number;
}

export interface CodeProject {
  id: string;
  name: string;
  html: string;
  css: string;
  js: string;
  updatedAt: number;
}

export interface ProviderEntry {
  id: ProviderId;
  label: string;
  apiKey: string;
  baseUrl: string;
  model: string;
  availableModels: string[];
  temperature: number;
  maxTokens: number;
  requiresKey: boolean;
}

export interface ProviderSettings {
  activeProvider: ProviderId;
  providers: Record<ProviderId, ProviderEntry>;
}

export interface UIPreferences {
  theme: 'dark' | 'light';
  ambientVibe?: AmbientVibe;
  language: LanguageMode;
  complexity: ComplexityMode;
  personality: PersonalityMode;
  focusMode: boolean;
  highContrast: boolean;
  largeText: boolean;
  reduceMotion: boolean;
  voiceAutoSpeak: boolean;
}

export interface AuraMindBundle {
  version: string;
  exportedAt: number;
  twin: TwinConfig;
  knowledgeBase: KnowledgeEntry[];
  preferences: UIPreferences;
  providerSettings: ProviderSettings;
}
