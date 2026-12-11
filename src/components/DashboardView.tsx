import {
  BookOpen,
  Bot,
  Calculator,
  Code2,
  Cpu,
  FileText,
  Globe,
  MessageSquare,
  Rocket,
  Sparkles,
} from 'lucide-react';
import { PHASE2_ROADMAP } from '../data/defaults';
import {
  Conversation,
  DocumentItem,
  KnowledgeEntry,
  ProviderSettings,
  TwinConfig,
  UIPreferences,
  WorkspaceView,
} from '../types/auramind';

interface DashboardViewProps {
  twin: TwinConfig;
  conversations: Conversation[];
  documents: DocumentItem[];
  knowledgeBase: KnowledgeEntry[];
  providerSettings: ProviderSettings;
  preferences: UIPreferences;
  onNavigate: (view: WorkspaceView) => void;
  onStartQuickChat: (prompt: string) => void;
}

export function DashboardView({
  twin,
  conversations,
  documents,
  knowledgeBase,
  providerSettings,
  preferences,
  onNavigate,
  onStartQuickChat,
}: DashboardViewProps) {
  const activeProvider = providerSettings.providers[providerSettings.activeProvider];

  const workspaceCards: Array<{
    view: WorkspaceView;
    title: string;
    section: string;
    desc: string;
    icon: React.ReactNode;
    cta: string;
  }> = [
    {
      view: 'chat',
      title: 'AI Chat Interface',
      section: '4.1',
      desc: 'Real-time streaming, folders, Markdown/code, Voice I/O, Hindi, English & Hinglish.',
      icon: <MessageSquare size={20} />,
      cta: 'Open Chat',
    },
    {
      view: 'twin',
      title: 'Personal AI Twin',
      section: '4.2',
      desc: 'Customize assistant name, personality, system instructions, welcome greeting & FAQs.',
      icon: <Bot size={20} />,
      cta: 'Configure Twin',
    },
    {
      view: 'docs',
      title: 'Document Assistant',
      section: '4.3',
      desc: 'Upload PDF, DOCX, TXT, MD, CSV, JSON & code for summaries, notes, and multi-doc Q&A.',
      icon: <FileText size={20} />,
      cta: 'Manage Files',
    },
    {
      view: 'code',
      title: 'Live Canvas & Code Studio',
      section: '4.4',
      desc: 'Interactive HTML/CSS/JS editor, live sandbox preview, error capture & ZIP export.',
      icon: <Code2 size={20} />,
      cta: 'Launch Studio',
    },
    {
      view: 'math',
      title: 'Math & Units Assistant',
      section: '4.5',
      desc: 'Step-by-step algebra, equations, calculus derivatives, unit conversions & formulas.',
      icon: <Calculator size={20} />,
      cta: 'Solve Math',
    },
    {
      view: 'explorer',
      title: 'Live Explorer',
      section: '4.6',
      desc: 'Wikipedia summaries, English dictionary definitions, and live city weather with citations.',
      icon: <Globe size={20} />,
      cta: 'Explore Web',
    },
    {
      view: 'knowledge',
      title: 'Knowledge Base',
      section: '4.7',
      desc: 'Curate custom topics, keywords & answers automatically retrieved into AI chats.',
      icon: <BookOpen size={20} />,
      cta: 'Edit Knowledge',
    },
    {
      view: 'settings',
      title: 'AI Engine & Providers',
      section: '4.8',
      desc: 'Switch Built-in, Gemini, OpenAI, Anthropic, OpenRouter, or Ollama + test connections.',
      icon: <Cpu size={20} />,
      cta: 'Configure Engine',
    },
  ];

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div
        className="card"
        style={{
          background:
            'linear-gradient(135deg, rgba(99, 102, 241, 0.16), rgba(236, 72, 153, 0.08))',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 18,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ maxWidth: 680 }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8, flexWrap: 'wrap' }}>
            <span className="badge badge-accent">
              <Sparkles size={12} /> AuraMind v2.0 Foundation
            </span>
            <span className="badge badge-success">Engine: {activeProvider.label}</span>
            <span className="badge">
              Mode: {preferences.complexity === 'beginner' ? 'Beginner' : 'Expert'} ·{' '}
              {preferences.language.toUpperCase()}
            </span>
          </div>
          <h1 className="page-title" style={{ fontSize: 26 }}>
            {twin.avatarEmoji} Welcome back — meet {twin.name}
          </h1>
          <p className="page-subtitle" style={{ fontSize: 14.5 }}>
            One AI platform. Unlimited possibilities. Smarter solutions for everyone.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onNavigate('chat')}
          >
            <MessageSquare size={16} /> Start Chatting
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => onStartQuickChat('Explain how AuraMind uses my Knowledge Base and Documents.')}
          >
            <Rocket size={16} /> Try Guided Demo
          </button>
        </div>
      </div>

      <div className="grid-4">
        <div className="card">
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Conversations</div>
          <div style={{ fontSize: 26, fontWeight: 700, marginTop: 4 }}>{conversations.length}</div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Organized by folder</div>
        </div>
        <div className="card">
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Uploaded Documents</div>
          <div style={{ fontSize: 26, fontWeight: 700, marginTop: 4 }}>{documents.length}</div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>PDF, DOCX, CSV, JSON, Code</div>
        </div>
        <div className="card">
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Knowledge Entries</div>
          <div style={{ fontSize: 26, fontWeight: 700, marginTop: 4 }}>{knowledgeBase.length}</div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Injected into AI context</div>
        </div>
        <div className="card">
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Active Personality</div>
          <div style={{ fontSize: 20, fontWeight: 700, marginTop: 6, textTransform: 'capitalize' }}>
            {preferences.personality}
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Twin: {twin.name}</div>
        </div>
      </div>

      <div>
        <div className="page-header" style={{ marginBottom: 12 }}>
          <div>
            <h2 className="page-title" style={{ fontSize: 18 }}>
              Core Foundation Modules (PRD Section 4)
            </h2>
            <p className="page-subtitle">
              All eight foundational workspaces are active and connected together.
            </p>
          </div>
        </div>
        <div className="grid-4">
          {workspaceCards.map((item) => (
            <div
              key={item.view}
              className="card"
              style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <span
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 10,
                      display: 'grid',
                      placeItems: 'center',
                      background: 'var(--accent-soft)',
                      color: 'var(--accent-text)',
                    }}
                  >
                    {item.icon}
                  </span>
                  <span className="badge">PRD {item.section}</span>
                </div>
                <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 4 }}>{item.title}</div>
                <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>{item.desc}</div>
              </div>
              <button
                type="button"
                className="btn btn-sm"
                style={{ justifyContent: 'center' }}
                onClick={() => onNavigate(item.view)}
              >
                {item.cta}
              </button>
            </div>
          ))}
        </div>
      </div>

      <div>
        <div className="page-header" style={{ marginBottom: 12 }}>
          <div>
            <h2 className="page-title" style={{ fontSize: 18 }}>
              Upcoming Phased Modules (PRD Sections 5 & 6)
            </h2>
            <p className="page-subtitle">
              Planned expansions built directly on top of this AuraMind v2.0 foundation.
            </p>
          </div>
        </div>
        <div className="grid-4">
          {PHASE2_ROADMAP.map((mod) => (
            <div key={mod.id} className="card" style={{ opacity: 0.9 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span className="badge badge-warning">{mod.phase}</span>
                <span className="badge">PRD {mod.section}</span>
              </div>
              <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>{mod.title}</div>
              <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>{mod.description}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
