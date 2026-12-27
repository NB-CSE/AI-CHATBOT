import { useEffect, useMemo, useState } from 'react';
import {
  Calculator,
  Code2,
  FileText,
  Globe,
  GraduationCap,
  MessageSquarePlus,
  Moon,
  Palette,
  Search,
  Settings,
  Sparkles,
  Sun,
  Timer,
  X,
} from 'lucide-react';
import { Conversation, ToolPanelTab } from '../types/auramind';

export interface PaletteAction {
  id: string;
  label: string;
  category: 'Action' | 'Tool' | 'Prompt' | 'Conversation';
  hint?: string;
  icon: React.ReactNode;
  run: () => void;
}

interface CommandPaletteModalProps {
  open: boolean;
  onClose: () => void;
  theme: 'dark' | 'light';
  focusTimerRunning: boolean;
  conversations: Conversation[];
  onNewChat: () => void;
  onSelectConversation: (id: string) => void;
  onOpenTool: (tab: ToolPanelTab) => void;
  onOpenSettings: () => void;
  onToggleTheme: () => void;
  onToggleFocusTimer: () => void;
  onSendPrompt: (prompt: string) => void;
}

export function CommandPaletteModal({
  open,
  onClose,
  theme,
  focusTimerRunning,
  conversations,
  onNewChat,
  onSelectConversation,
  onOpenTool,
  onOpenSettings,
  onToggleTheme,
  onToggleFocusTimer,
  onSendPrompt,
}: CommandPaletteModalProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
    }
  }, [open]);

  const allItems: PaletteAction[] = useMemo(() => {
    const base: PaletteAction[] = [
      {
        id: 'act-new-chat',
        label: 'New Chat Conversation',
        category: 'Action',
        hint: 'Ctrl+Shift+O',
        icon: <MessageSquarePlus size={15} />,
        run: onNewChat,
      },
      {
        id: 'tool-code',
        label: 'Open Live Code Canvas',
        category: 'Tool',
        hint: 'HTML / CSS / JS',
        icon: <Code2 size={15} />,
        run: () => onOpenTool('code'),
      },
      {
        id: 'tool-create',
        label: 'Open Creative Lab & Focus Synth',
        category: 'Tool',
        hint: 'Art / MindMap / Audio',
        icon: <Palette size={15} />,
        run: () => onOpenTool('create'),
      },
      {
        id: 'tool-study',
        label: 'Open Study & Quiz Studio',
        category: 'Tool',
        hint: 'Flashcards & Quiz',
        icon: <GraduationCap size={15} />,
        run: () => onOpenTool('study'),
      },
      {
        id: 'tool-docs',
        label: 'Open Document Assistant',
        category: 'Tool',
        hint: 'PDF / DOCX / Code',
        icon: <FileText size={15} />,
        run: () => onOpenTool('docs'),
      },
      {
        id: 'tool-math',
        label: 'Open Math & Unit Converter',
        category: 'Tool',
        hint: 'Algebra & SI',
        icon: <Calculator size={15} />,
        run: () => onOpenTool('math'),
      },
      {
        id: 'tool-explorer',
        label: 'Open Live Explorer',
        category: 'Tool',
        hint: 'Wiki / Dict / Weather',
        icon: <Globe size={15} />,
        run: () => onOpenTool('explorer'),
      },
      {
        id: 'act-timer',
        label: focusTimerRunning ? 'Pause Pomodoro Focus Timer' : 'Start 25-Min Focus Timer',
        category: 'Action',
        hint: 'Study Timer',
        icon: <Timer size={15} />,
        run: onToggleFocusTimer,
      },
      {
        id: 'act-theme',
        label: theme === 'dark' ? 'Switch to Warm Light Theme' : 'Switch to Dark Ambient Theme',
        category: 'Action',
        hint: 'Appearance',
        icon: theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />,
        run: onToggleTheme,
      },
      {
        id: 'act-settings',
        label: 'Open AI Engine & Twin Settings',
        category: 'Action',
        hint: 'Providers & KB',
        icon: <Settings size={15} />,
        run: onOpenSettings,
      },
      {
        id: 'prompt-mindmap',
        label: 'Run /mindmap Artificial Intelligence',
        category: 'Prompt',
        hint: 'Interactive Map',
        icon: <Sparkles size={15} />,
        run: () => onSendPrompt('/mindmap Artificial Intelligence'),
      },
      {
        id: 'prompt-art',
        label: 'Run /art Neon Cyberpunk Skyline',
        category: 'Prompt',
        hint: 'Vector Art',
        icon: <Sparkles size={15} />,
        run: () => onSendPrompt('/art Neon Cyberpunk Skyline'),
      },
      {
        id: 'prompt-story',
        label: 'Start /story interactive adventure',
        category: 'Prompt',
        hint: 'Branching Story',
        icon: <Sparkles size={15} />,
        run: () => onSendPrompt('/story Signal from Kepler-442'),
      },
      {
        id: 'prompt-chart',
        label: 'Run /chart interactive data visualizer',
        category: 'Prompt',
        hint: 'Bar/Line/Donut',
        icon: <Sparkles size={15} />,
        run: () => onSendPrompt('/chart Study Retention'),
      },
      {
        id: 'prompt-music',
        label: 'Launch /music Pocket Synth sequencer',
        category: 'Prompt',
        hint: 'Web Audio Synth',
        icon: <Sparkles size={15} />,
        run: () => onSendPrompt('/music Lo-Fi Coding Chill'),
      },
      {
        id: 'prompt-palette',
        label: 'Generate /palette UI color system',
        category: 'Prompt',
        hint: 'Hex & CSS Vars',
        icon: <Sparkles size={15} />,
        run: () => onSendPrompt('/palette Cyberpunk Dark UI'),
      },
      {
        id: 'prompt-draw',
        label: 'Open /draw 16x16 pixel art canvas',
        category: 'Prompt',
        hint: 'Pixel Draw',
        icon: <Sparkles size={15} />,
        run: () => onSendPrompt('/draw Cyber Pixel Rocket'),
      },
      {
        id: 'prompt-board',
        label: 'Create /board interactive Kanban sprint',
        category: 'Prompt',
        hint: 'Kanban Board',
        icon: <Sparkles size={15} />,
        run: () => onSendPrompt('/board Hackathon Launch'),
      },
      {
        id: 'prompt-typing',
        label: 'Start /typing WPM code speed drill',
        category: 'Prompt',
        hint: 'Speed Typing',
        icon: <Sparkles size={15} />,
        run: () => onSendPrompt('/typing 0'),
      },
      {
        id: 'prompt-gradient',
        label: 'Launch /gradient live CSS gradient studio',
        category: 'Prompt',
        hint: 'CSS Generator',
        icon: <Sparkles size={15} />,
        run: () => onSendPrompt('/gradient Cyber Sunset Glow'),
      },
      {
        id: 'prompt-memory',
        label: 'Play /memory match pair challenge',
        category: 'Prompt',
        hint: 'Pair Game',
        icon: <Sparkles size={15} />,
        run: () => onSendPrompt('/memory Space Discovery'),
      },
      {
        id: 'prompt-breathe',
        label: 'Start /breathe calm focus orb',
        category: 'Prompt',
        hint: 'Relaxation',
        icon: <Sparkles size={15} />,
        run: () => onSendPrompt('/breathe Calm Study Focus'),
      },
      {
        id: 'prompt-flashcards',
        label: 'Launch /flashcards interactive flip deck',
        category: 'Prompt',
        hint: 'Flip Cards',
        icon: <Sparkles size={15} />,
        run: () => onSendPrompt('/flashcards react'),
      },
      {
        id: 'prompt-game',
        label: 'Play /game Code Bug Hunter',
        category: 'Prompt',
        hint: 'Mini-Game',
        icon: <Sparkles size={15} />,
        run: () => onSendPrompt('/game 0'),
      },
      {
        id: 'prompt-quiz',
        label: 'Run /quiz dsa right in chat',
        category: 'Prompt',
        hint: 'Instant Quiz',
        icon: <Sparkles size={15} />,
        run: () => onSendPrompt('/quiz dsa'),
      },
      {
        id: 'prompt-diagram',
        label: 'Generate /diagram RAG AI Pipeline',
        category: 'Prompt',
        hint: 'Visual Flowchart',
        icon: <Sparkles size={15} />,
        run: () => onSendPrompt('/diagram RAG AI Pipeline'),
      },
      {
        id: 'prompt-compare',
        label: 'Run /compare React vs Next.js',
        category: 'Prompt',
        hint: 'Matrix',
        icon: <Sparkles size={15} />,
        run: () => onSendPrompt('/compare React vs Next.js'),
      },
    ];

    const threadItems: PaletteAction[] = conversations.slice(0, 8).map((c) => ({
      id: `conv-${c.id}`,
      label: c.title,
      category: 'Conversation',
      hint: `${c.messages.length} msgs`,
      icon: <Search size={14} />,
      run: () => onSelectConversation(c.id),
    }));

    return [...base, ...threadItems];
  }, [
    conversations,
    focusTimerRunning,
    theme,
    onNewChat,
    onOpenSettings,
    onOpenTool,
    onSelectConversation,
    onSendPrompt,
    onToggleFocusTimer,
    onToggleTheme,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems;
    return allItems.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        (item.hint?.toLowerCase().includes(q) ?? false),
    );
  }, [allItems, query]);

  if (!open) return null;

  const safeIdx = Math.min(activeIndex, Math.max(filtered.length - 1, 0));

  const execute = (item?: PaletteAction) => {
    if (!item) return;
    onClose();
    item.run();
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Command Palette"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="cmd-palette-shell">
        <div className="cmd-palette-input-row">
          <Search size={16} color="var(--text-muted)" />
          <input
            aria-label="Search commands or conversations"
            className="cmd-palette-input"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose();
              else if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIndex((i) => Math.min(i + 1, Math.max(filtered.length - 1, 0)));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIndex((i) => Math.max(i - 1, 0));
              } else if (e.key === 'Enter' && filtered[safeIdx]) {
                e.preventDefault();
                execute(filtered[safeIdx]);
              }
            }}
            placeholder="Type a command, tool, /prompt, or chat title..."
            autoFocus
          />
          <button type="button" className="icon-btn btn-sm" aria-label="Close palette" onClick={onClose}>
            <X size={14} />
          </button>
        </div>

        <div className="cmd-palette-list">
          {filtered.length === 0 ? (
            <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
              No matching commands or chats.
            </div>
          ) : (
            filtered.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                className={`cmd-palette-item ${idx === safeIdx ? 'active' : ''}`}
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => execute(item)}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
                  {item.icon}
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {item.label}
                  </span>
                </span>
                <span className="badge" style={{ fontSize: 11 }}>
                  {item.hint ?? item.category}
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
