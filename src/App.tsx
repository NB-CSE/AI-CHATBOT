import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Code2,
  Command,
  Download,
  Edit2,
  Eye,
  FolderPlus,
  GraduationCap,
  Menu,
  Moon,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Pin,
  Plus,
  RotateCcw,
  Search,
  Settings,
  Sun,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import { ChatView } from './components/ChatView';

const CommandPaletteModal = lazy(() =>
  import('./components/CommandPaletteModal').then((m) => ({ default: m.CommandPaletteModal })),
);
const SettingsModal = lazy(() =>
  import('./components/SettingsModal').then((m) => ({ default: m.SettingsModal })),
);
const UnifiedWorkspacePanel = lazy(() =>
  import('./components/UnifiedWorkspacePanel').then((m) => ({
    default: m.UnifiedWorkspacePanel,
  })),
);
import {
  createWelcomeConversation,
  DEFAULT_CODE_PROJECT,
  DEFAULT_FOLDERS,
  DEFAULT_KNOWLEDGE_BASE,
  DEFAULT_PREFERENCES,
  DEFAULT_PROVIDER_SETTINGS,
  DEFAULT_TWIN,
} from './data/defaults';
import { streamAuraMindResponse } from './services/aiService';
import { focusAudioEngine, GenerativeArtSpec } from './services/creativeService';
import { clearAllAuraMindStorage, loadState, saveState } from './services/storage';
import {
  AmbientVibe,
  AuraMindBundle,
  ChatFolder,
  ChatMessage,
  CodeProject,
  ComplexityMode,
  Conversation,
  DocumentItem,
  FeedbackRating,
  KnowledgeEntry,
  LanguageMode,
  PersonalityMode,
  ProviderSettings,
  SettingsModalTab,
  ToolPanelTab,
  TwinConfig,
  UIPreferences,
} from './types/auramind';

export function App() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [toolPanelOpen, setToolPanelOpen] = useState(false);
  const [toolPanelTab, setToolPanelTab] = useState<ToolPanelTab>('code');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<SettingsModalTab>('providers');
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [focusSeconds, setFocusSeconds] = useState(25 * 60);
  const [focusRunning, setFocusRunning] = useState(false);
  const [focusDoneBanner, setFocusDoneBanner] = useState<string | null>(null);
  const [studyLaunch, setStudyLaunch] = useState<{
    topic?: string;
    mode?: 'flashcards' | 'quiz';
    nonce: number;
  } | null>(null);
  const [studyResetNonce, setStudyResetNonce] = useState(0);
  const [remixArt, setRemixArt] = useState<GenerativeArtSpec | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFolder, setSelectedFolder] = useState<string>('all');
  const [addingFolder, setAddingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');

  const [twin, setTwin] = useState<TwinConfig>(() => loadState('twin', DEFAULT_TWIN));
  const [knowledgeBase, setKnowledgeBase] = useState<KnowledgeEntry[]>(() =>
    loadState('kb', DEFAULT_KNOWLEDGE_BASE),
  );
  const [folders, setFolders] = useState<ChatFolder[]>(() => loadState('folders', DEFAULT_FOLDERS));
  const [conversations, setConversations] = useState<Conversation[]>(() =>
    loadState('conversations', [createWelcomeConversation(DEFAULT_TWIN.welcomeMessage)]),
  );
  const [activeConvId, setActiveConvId] = useState<string>(() =>
    loadState('activeConvId', 'conv-welcome'),
  );
  const [documents, setDocuments] = useState<DocumentItem[]>(() => loadState('documents', []));
  const [codeProject, setCodeProject] = useState<CodeProject>(() =>
    loadState('codeProject', DEFAULT_CODE_PROJECT),
  );
  const [providerSettings, setProviderSettings] = useState<ProviderSettings>(() =>
    loadState('providers', DEFAULT_PROVIDER_SETTINGS),
  );
  const [preferences, setPreferences] = useState<UIPreferences>(() =>
    loadState('preferences_v4', DEFAULT_PREFERENCES),
  );

  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingConvId, setStreamingConvId] = useState<string | null>(null);
  const [streamingText, setStreamingText] = useState('');
  const [chatError, setChatError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const partialStreamRef = useRef('');
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      abortRef.current?.abort();
      focusAudioEngine.stop();
    };
  }, []);

  useEffect(() => saveState('twin', twin), [twin]);
  useEffect(() => saveState('kb', knowledgeBase), [knowledgeBase]);
  useEffect(() => saveState('folders', folders), [folders]);
  useEffect(() => saveState('conversations', conversations), [conversations]);
  useEffect(() => saveState('activeConvId', activeConvId), [activeConvId]);
  useEffect(() => saveState('documents', documents), [documents]);
  useEffect(() => saveState('codeProject', codeProject), [codeProject]);
  useEffect(() => saveState('providers', providerSettings), [providerSettings]);
  useEffect(() => saveState('preferences_v4', preferences), [preferences]);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', preferences.theme);
    root.setAttribute('data-vibe', preferences.ambientVibe ?? 'obsidian-gold');
    root.setAttribute(
      'data-mode',
      toolPanelOpen ? (toolPanelTab === 'code' ? 'coder' : toolPanelTab) : 'default',
    );
    root.setAttribute('data-contrast', preferences.highContrast ? 'high' : 'normal');
    root.setAttribute('data-large-text', String(preferences.largeText));
    root.setAttribute('data-reduce-motion', String(preferences.reduceMotion));
  }, [preferences, toolPanelOpen, toolPanelTab]);

  const activeConv =
    conversations.find((c) => c.id === activeConvId) ?? conversations[0];

  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return conversations
      .filter((c) => selectedFolder === 'all' || c.folderId === selectedFolder)
      .filter((c) => {
        if (!q) return true;
        return (
          c.title.toLowerCase().includes(q) ||
          c.messages.some((m) => m.content.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        const pinDiff = (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0);
        return pinDiff !== 0 ? pinDiff : b.updatedAt - a.updatedAt;
      });
  }, [conversations, selectedFolder, searchQuery]);

  const runAssistantTurn = async (
    convId: string,
    promptText: string,
    historyForAI: ChatMessage[],
    attachedDocIds: string[],
  ) => {
    setChatError(null);
    setIsStreaming(true);
    setStreamingConvId(convId);
    setStreamingText('');
    partialStreamRef.current = '';

    const controller = new AbortController();
    abortRef.current = controller;
    const attachedDocs = documents.filter((d) => attachedDocIds.includes(d.id));

    const appendAssistantMsg = (content: string, modelUsed: string, kbMatches = [] as ChatMessage['kbMatches']) => {
      const assistantMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content,
        createdAt: Date.now(),
        kbMatches,
        modelUsed,
        feedback: null,
      };
      setConversations((prev) =>
        prev.map((c) =>
          c.id === convId
            ? {
                ...c,
                updatedAt: Date.now(),
                messages: [...c.messages, assistantMsg],
              }
            : c,
        ),
      );
    };

    try {
      const result = await streamAuraMindResponse({
        prompt: promptText,
        history: historyForAI,
        providerSettings,
        twin,
        knowledgeBase,
        attachedDocs,
        language: preferences.language,
        complexity: preferences.complexity,
        personality: preferences.personality,
        onToken: (partial) => {
          partialStreamRef.current = partial;
          if (mountedRef.current) setStreamingText(partial);
        },
        signal: controller.signal,
      });

      if (!mountedRef.current) return;
      if (controller.signal.aborted) {
        if (partialStreamRef.current.trim()) {
          appendAssistantMsg(partialStreamRef.current.trim(), `${result.modelUsed} · Stopped`);
        }
        return;
      }

      appendAssistantMsg(result.content, result.modelUsed, result.kbMatches);
    } catch (err) {
      if (!mountedRef.current) return;
      if ((err as Error).name === 'AbortError') {
        if (partialStreamRef.current.trim()) {
          appendAssistantMsg(partialStreamRef.current.trim(), `${twin.name} · Stopped`);
        }
      } else {
        setChatError(err instanceof Error ? err.message : 'Failed to generate AI response.');
      }
    } finally {
      if (mountedRef.current) {
        setIsStreaming(false);
        setStreamingConvId(null);
        setStreamingText('');
      }
      partialStreamRef.current = '';
      abortRef.current = null;
    }
  };

  const handleSendMessage = (
    promptText: string,
    overrideConv?: Conversation,
    overrideDocIds?: string[],
  ) => {
    const conv = overrideConv ?? activeConv;
    const targetId = conv.id;
    const docIds = overrideDocIds ?? conv.attachedDocIds;
    const attachedNames = documents
      .filter((d) => docIds.includes(d.id))
      .map((d) => d.name);

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: promptText,
      createdAt: Date.now(),
      attachedDocNames: attachedNames.length > 0 ? attachedNames : undefined,
    };

    const nextTitle =
      conv.messages.length <= 1 &&
      (conv.title.startsWith('Welcome') || conv.title.startsWith('New Chat'))
        ? promptText.slice(0, 38)
        : conv.title;

    const updatedHistory = [...conv.messages, userMsg];
    setConversations((prev) =>
      prev.map((c) =>
        c.id === targetId
          ? {
              ...c,
              title: nextTitle,
              updatedAt: Date.now(),
              attachedDocIds: docIds,
              messages: updatedHistory,
            }
          : c,
      ),
    );

    window.speechSynthesis?.cancel();
    void runAssistantTurn(targetId, promptText, conv.messages, docIds);
  };

  const handleRegenerateMessage = (assistantMsgId: string) => {
    const msgs = activeConv.messages;
    const idx = msgs.findIndex((m) => m.id === assistantMsgId);
    if (idx <= 0) return;

    const precedingUser = [...msgs.slice(0, idx)].reverse().find((m) => m.role === 'user');
    if (!precedingUser) return;

    const truncated = msgs.slice(0, idx);
    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConv.id ? { ...c, messages: truncated, updatedAt: Date.now() } : c,
      ),
    );

    window.speechSynthesis?.cancel();
    void runAssistantTurn(
      activeConv.id,
      precedingUser.content,
      truncated.slice(0, -1),
      activeConv.attachedDocIds,
    );
  };

  const handleEditAndResendMessage = (msgId: string, updatedContent: string) => {
    const idx = activeConv.messages.findIndex((m) => m.id === msgId);
    if (idx < 0) return;

    const priorHistory = activeConv.messages.slice(0, idx);
    const updatedUserMsg: ChatMessage = {
      ...activeConv.messages[idx],
      content: updatedContent,
      createdAt: Date.now(),
    };
    const nextMessages = [...priorHistory, updatedUserMsg];

    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConv.id
          ? {
              ...c,
              title: idx <= 1 ? updatedContent.slice(0, 38) : c.title,
              messages: nextMessages,
              updatedAt: Date.now(),
            }
          : c,
      ),
    );

    window.speechSynthesis?.cancel();
    void runAssistantTurn(activeConv.id, updatedContent, priorHistory, activeConv.attachedDocIds);
  };

  const createNewConversation = (
    folderId = 'folder-general',
    attachDocIds: string[] = [],
  ): Conversation => {
    window.speechSynthesis?.cancel();
    const id = crypto.randomUUID();
    const now = Date.now();
    const conv: Conversation = {
      id,
      title: `New Chat ${conversations.length + 1}`,
      folderId,
      createdAt: now,
      updatedAt: now,
      attachedDocIds: attachDocIds,
      messages: [
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: twin.welcomeMessage,
          createdAt: now,
          modelUsed: `${twin.name} Twin`,
        },
      ],
    };
    setConversations((prev) => [conv, ...prev]);
    setActiveConvId(id);
    return conv;
  };

  const handleDeleteConversation = (id: string) => {
    if (conversations.length <= 1) {
      const fresh = createWelcomeConversation(twin.welcomeMessage);
      setConversations([fresh]);
      setActiveConvId(fresh.id);
      return;
    }
    const remaining = conversations.filter((c) => c.id !== id);
    setConversations(remaining);
    if (activeConvId === id && remaining[0]) {
      setActiveConvId(remaining[0].id);
    }
  };

  const handleImportBundle = (bundle: Partial<AuraMindBundle>) => {
    if (bundle.twin) {
      setTwin({
        ...DEFAULT_TWIN,
        ...bundle.twin,
        faqs: Array.isArray(bundle.twin.faqs) ? bundle.twin.faqs : DEFAULT_TWIN.faqs,
      });
    }
    if (Array.isArray(bundle.knowledgeBase)) {
      setKnowledgeBase(bundle.knowledgeBase);
    }
    if (bundle.preferences) {
      setPreferences({ ...DEFAULT_PREFERENCES, ...bundle.preferences });
    }
    if (bundle.providerSettings?.providers) {
      const mergedProviders = { ...DEFAULT_PROVIDER_SETTINGS.providers };
      for (const id of Object.keys(mergedProviders) as Array<keyof typeof mergedProviders>) {
        if (bundle.providerSettings.providers[id]) {
          mergedProviders[id] = {
            ...mergedProviders[id],
            ...bundle.providerSettings.providers[id],
          };
        }
      }
      setProviderSettings({
        activeProvider: bundle.providerSettings.activeProvider ?? DEFAULT_PROVIDER_SETTINGS.activeProvider,
        providers: mergedProviders,
      });
    }
  };

  const handleDeleteCustomFolder = (folderId: string) => {
    setFolders((prev) => prev.filter((f) => f.id !== folderId));
    setConversations((prev) =>
      prev.map((c) => (c.folderId === folderId ? { ...c, folderId: 'folder-general' } : c)),
    );
    if (selectedFolder === folderId) {
      setSelectedFolder('all');
    }
  };

  const handleResetAll = () => {
    clearAllAuraMindStorage();
    window.speechSynthesis?.cancel();
    focusAudioEngine.stop();
    setStudyResetNonce((n) => n + 1);
    setTwin(DEFAULT_TWIN);
    setKnowledgeBase(DEFAULT_KNOWLEDGE_BASE);
    setFolders(DEFAULT_FOLDERS);
    setDocuments([]);
    setCodeProject(DEFAULT_CODE_PROJECT);
    setProviderSettings(DEFAULT_PROVIDER_SETTINGS);
    setPreferences(DEFAULT_PREFERENCES);
    const fresh = createWelcomeConversation(DEFAULT_TWIN.welcomeMessage);
    setConversations([fresh]);
    setActiveConvId(fresh.id);
  };

  const handleExportChatMarkdown = () => {
    const lines = [
      `# ${activeConv.title}`,
      `_Exported from AuraMind (${twin.name}) on ${new Date().toLocaleString()}_`,
      '',
      ...activeConv.messages.map((m) => {
        const speaker = m.role === 'user' ? 'You' : twin.name;
        return `### ${speaker}\n\n${m.content}\n`;
      }),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeConv.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'auramind-chat'}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleOpenCodeInCanvas = (blocks: { html?: string; css?: string; js?: string }) => {
    setCodeProject((p) => ({
      ...p,
      html: blocks.html ?? p.html,
      css: blocks.css ?? p.css,
      js: blocks.js ?? (blocks.html ? '' : p.js),
      updatedAt: Date.now(),
    }));
    setToolPanelTab('code');
    setToolPanelOpen(true);
  };

  const handleTogglePin = (convId: string) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === convId ? { ...c, pinned: !c.pinned } : c)),
    );
  };

  const handleSaveReplyToBrain = (assistantMsgId: string) => {
    const idx = activeConv.messages.findIndex((m) => m.id === assistantMsgId);
    if (idx < 0) return;
    const reply = activeConv.messages[idx];
    const prevUser = [...activeConv.messages.slice(0, idx)].reverse().find((m) => m.role === 'user');
    const questionText = prevUser?.content?.trim() || activeConv.title;
    const rawKeywords = questionText
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 3)
      .slice(0, 5);

    const newEntry: KnowledgeEntry = {
      id: `kb-${crypto.randomUUID().slice(0, 8)}`,
      topic: activeConv.title.slice(0, 34) || 'Saved Insight',
      question: questionText.slice(0, 140),
      keywords: rawKeywords.length > 0 ? rawKeywords : ['saved', 'chat'],
      response: reply.content.slice(0, 1400),
      updatedAt: Date.now(),
    };

    setKnowledgeBase((prev) => [newEntry, ...prev]);
  };

  const activeProvider = providerSettings.providers[providerSettings.activeProvider];
  const defaultFolderIds = useMemo(() => new Set(DEFAULT_FOLDERS.map((f) => f.id)), []);

  useEffect(() => {
    if (!focusRunning) return;
    const timer = window.setInterval(() => {
      setFocusSeconds((prev) => {
        if (prev <= 1) {
          setFocusRunning(false);
          focusAudioEngine.playBell();
          setFocusDoneBanner('Pomodoro focus session complete! Great work — take a short break.');
          return 25 * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [focusRunning]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((p) => !p);
      } else if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'o') {
        e.preventDefault();
        createNewConversation(selectedFolder === 'all' ? 'folder-general' : selectedFolder);
      } else if (e.key === 'Escape' && !settingsOpen && !paletteOpen) {
        if (mobileDrawerOpen) setMobileDrawerOpen(false);
        else if (toolPanelOpen) setToolPanelOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedFolder, settingsOpen, paletteOpen, mobileDrawerOpen, toolPanelOpen, conversations.length]);

  return (
    <div className="gpt-shell">
      <div className="ambient-bg" aria-hidden="true">
        <div className="ambient-glow glow-a" />
        <div className="ambient-glow glow-b" />
        <div className="dot-pattern" />
      </div>
      {mobileDrawerOpen && (
        <div
          className="mobile-drawer-backdrop"
          aria-hidden="true"
          onClick={() => setMobileDrawerOpen(false)}
        />
      )}
      {!preferences.focusMode && (
        <aside
          className={`gpt-sidebar ${!sidebarOpen ? 'collapsed' : ''} ${mobileDrawerOpen ? 'mobile-open' : ''}`}
          aria-label="Conversation history"
        >
          <div className="gpt-sidebar-top">
            <div className="brand-logo">
              <div className="brand-mark">A</div>
              <span className="brand-title">AuraMind</span>
            </div>
            <div style={{ display: 'flex', gap: 4 }}>
              <button
                type="button"
                className="icon-btn btn-sm"
                aria-label="New chat"
                title="New chat"
                onClick={() => {
                  createNewConversation(selectedFolder === 'all' ? 'folder-general' : selectedFolder);
                  setMobileDrawerOpen(false);
                }}
              >
                <Plus size={15} />
              </button>
              <button
                type="button"
                className="icon-btn btn-sm mobile-only"
                aria-label="Close sidebar"
                onClick={() => setMobileDrawerOpen(false)}
              >
                <X size={15} />
              </button>
            </div>
          </div>

          <div style={{ position: 'relative' }}>
            <Search
              size={14}
              style={{
                position: 'absolute',
                left: 10,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
              }}
            />
            <input
              aria-label="Search conversations"
              className="input"
              style={{ paddingLeft: 30, fontSize: 12.5 }}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search chats..."
            />
          </div>

          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', alignItems: 'center' }}>
            <button
              type="button"
              className={`smart-chip ${selectedFolder === 'all' ? 'btn-primary' : ''}`}
              onClick={() => setSelectedFolder('all')}
            >
              All
            </button>
            {folders.map((folder) => {
              const isCustom = !defaultFolderIds.has(folder.id);
              return (
                <span key={folder.id} className="folder-chip-wrap">
                  <button
                    type="button"
                    className={`smart-chip ${selectedFolder === folder.id ? 'btn-primary' : ''}`}
                    onClick={() => setSelectedFolder(folder.id)}
                  >
                    {folder.name.split(' ')[0]}
                  </button>
                  {isCustom && (
                    <button
                      type="button"
                      className="folder-delete-btn"
                      aria-label={`Delete folder ${folder.name}`}
                      title={`Delete ${folder.name}`}
                      onClick={() => handleDeleteCustomFolder(folder.id)}
                    >
                      <X size={10} />
                    </button>
                  )}
                </span>
              );
            })}
            <button
              type="button"
              className="smart-chip"
              aria-label="Add chat folder"
              title="Create custom folder"
              onClick={() => setAddingFolder((s) => !s)}
            >
              <FolderPlus size={12} />
            </button>
          </div>

          {addingFolder && (
            <form
              style={{ display: 'flex', gap: 6 }}
              onSubmit={(e) => {
                e.preventDefault();
                const name = newFolderName.trim();
                if (!name) return;
                const nextFolder: ChatFolder = {
                  id: `folder-${crypto.randomUUID().slice(0, 8)}`,
                  name,
                  color: '#f59e0b',
                };
                setFolders((prev) => [...prev, nextFolder]);
                setSelectedFolder(nextFolder.id);
                setNewFolderName('');
                setAddingFolder(false);
              }}
            >
              <input
                aria-label="New folder name"
                className="input"
                style={{ padding: '5px 8px', fontSize: 12.5 }}
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="Folder name..."
                autoFocus
              />
              <button type="submit" className="btn btn-sm btn-primary">
                Add
              </button>
            </form>
          )}

          <div className="gpt-threads-scroll">
            {filteredConversations.map((conv) => {
              const isActive = conv.id === activeConv.id;
              const isEditing = editingId === conv.id;
              return (
                <div
                  key={conv.id}
                  className={`chat-thread-item ${isActive ? 'active' : ''}`}
                >
                  {isEditing ? (
                    <form
                      style={{ display: 'flex', gap: 4, flex: 1 }}
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (editingTitle.trim()) {
                          setConversations((prev) =>
                            prev.map((c) =>
                              c.id === conv.id ? { ...c, title: editingTitle.trim() } : c,
                            ),
                          );
                        }
                        setEditingId(null);
                      }}
                    >
                      <input
                        aria-label="Rename conversation"
                        className="input"
                        style={{ padding: '4px 8px', fontSize: 12.5 }}
                        value={editingTitle}
                        onChange={(e) => setEditingTitle(e.target.value)}
                        autoFocus
                      />
                      <button type="submit" className="btn btn-sm btn-primary" aria-label="Save title">
                        <Check size={12} />
                      </button>
                    </form>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          window.speechSynthesis?.cancel();
                          setActiveConvId(conv.id);
                          setMobileDrawerOpen(false);
                        }}
                        style={{
                          flex: 1,
                          textAlign: 'left',
                          background: 'transparent',
                          border: 'none',
                          padding: 0,
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          style={{
                            fontWeight: 500,
                            fontSize: 13,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {conv.title}
                        </div>
                      </button>

                      <div style={{ display: 'flex', gap: 2 }}>
                        <button
                          type="button"
                          className={`btn btn-sm btn-ghost ${conv.pinned ? 'badge-accent' : ''}`}
                          aria-label={conv.pinned ? `Unpin ${conv.title}` : `Pin ${conv.title}`}
                          title={conv.pinned ? 'Unpin chat' : 'Pin chat'}
                          onClick={() => handleTogglePin(conv.id)}
                        >
                          <Pin size={12} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-ghost"
                          aria-label={`Rename ${conv.title}`}
                          onClick={() => {
                            setEditingId(conv.id);
                            setEditingTitle(conv.title);
                          }}
                        >
                          <Edit2 size={12} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-ghost"
                          aria-label={`Delete ${conv.title}`}
                          onClick={() => handleDeleteConversation(conv.id)}
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <button
              type="button"
              className="btn btn-sm"
              style={{ justifyContent: 'center' }}
              onClick={handleExportChatMarkdown}
            >
              <Download size={13} /> Export Chat (.md)
            </button>
            <button
              type="button"
              className="gpt-sidebar-profile"
              onClick={() => {
                setSettingsTab('twin');
                setSettingsOpen(true);
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
                <span style={{ fontSize: 20 }}>{twin.avatarEmoji}</span>
                <div style={{ overflow: 'hidden' }}>
                  <div style={{ fontWeight: 600, fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {twin.name} · Settings
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {activeProvider.model} · {knowledgeBase.length} KB
                  </div>
                </div>
              </div>
              <Settings size={15} color="var(--text-secondary)" />
            </button>
          </div>
        </aside>
      )}

      <div className="gpt-main-wrapper">
        <header className="gpt-topbar">
          <div className="gpt-topbar-left">
            {!preferences.focusMode && (
              <>
                <button
                  type="button"
                  className="icon-btn btn-sm mobile-only"
                  aria-label="Open conversations"
                  onClick={() => setMobileDrawerOpen(true)}
                >
                  <Menu size={16} />
                </button>
                <button
                  type="button"
                  className="icon-btn btn-sm"
                  aria-label={sidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
                  onClick={() => setSidebarOpen((s) => !s)}
                >
                  {sidebarOpen ? <PanelLeftClose size={15} /> : <PanelLeftOpen size={15} />}
                </button>
              </>
            )}

            <button
              type="button"
              className="pill-select"
              onClick={() => {
                setSettingsTab('providers');
                setSettingsOpen(true);
              }}
              title="Configure AI Provider, Twin & Knowledge Base"
            >
              <span
                className={`status-dot ${activeProvider.id === 'builtin' ? 'builtin' : 'live'}`}
                aria-hidden="true"
              />
              <span>{twin.avatarEmoji}</span>
              <strong>{twin.name}</strong>
              <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>
                · {activeProvider.id === 'builtin' ? 'Built-in' : activeProvider.model}
              </span>
            </button>

            <select
              aria-label="Language mode"
              className="pill-select"
              value={preferences.language}
              onChange={(e) =>
                setPreferences((p) => ({ ...p, language: e.target.value as LanguageMode }))
              }
            >
              <option value="en">EN</option>
              <option value="hi">हिंदी</option>
              <option value="hinglish">Hinglish</option>
            </select>

            <select
              aria-label="Complexity mode"
              className="pill-select"
              value={preferences.complexity}
              onChange={(e) =>
                setPreferences((p) => ({ ...p, complexity: e.target.value as ComplexityMode }))
              }
            >
              <option value="beginner">Beginner</option>
              <option value="expert">Expert</option>
            </select>

            <select
              aria-label="AI personality mode"
              className="pill-select"
              value={preferences.personality}
              onChange={(e) =>
                setPreferences((p) => ({ ...p, personality: e.target.value as PersonalityMode }))
              }
            >
              <option value="balanced">Balanced</option>
              <option value="teacher">Teacher</option>
              <option value="developer">Developer</option>
              <option value="researcher">Researcher</option>
              <option value="writer">Writer</option>
            </select>
          </div>

          <div className="gpt-topbar-right">
            <button
              type="button"
              className="icon-btn btn-sm"
              aria-label="Open Command Palette"
              title="Command Palette (Ctrl+K)"
              onClick={() => setPaletteOpen(true)}
            >
              <Command size={14} /> <span>K</span>
            </button>

            <button
              type="button"
              className={`icon-btn btn-sm ${focusRunning ? 'active' : ''}`}
              aria-label="Toggle focus timer"
              title={focusRunning ? 'Pause 25-min Focus Timer' : 'Start 25-min Focus Timer'}
              onClick={() => {
                setFocusDoneBanner(null);
                setFocusRunning((r) => !r);
              }}
            >
              <Timer size={14} />
              {(focusRunning || focusSeconds !== 25 * 60) && (
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>
                  {String(Math.floor(focusSeconds / 60)).padStart(2, '0')}:
                  {String(focusSeconds % 60).padStart(2, '0')}
                </span>
              )}
            </button>

            {(focusRunning || focusSeconds !== 25 * 60) && (
              <button
                type="button"
                className="icon-btn btn-sm"
                aria-label="Reset focus timer"
                title="Reset Focus Timer to 25:00"
                onClick={() => {
                  setFocusRunning(false);
                  setFocusSeconds(25 * 60);
                  setFocusDoneBanner(null);
                }}
              >
                <RotateCcw size={13} />
              </button>
            )}

            <button
              type="button"
              className={`icon-btn btn-sm ${toolPanelOpen && toolPanelTab === 'create' ? 'active' : ''}`}
              aria-label="Open Creative Lab"
              onClick={() => {
                if (toolPanelOpen && toolPanelTab === 'create') setToolPanelOpen(false);
                else {
                  setToolPanelTab('create');
                  setToolPanelOpen(true);
                }
              }}
              title="Open Creative Lab & Focus Soundscape"
            >
              <Palette size={15} /> Create
            </button>

            <button
              type="button"
              className={`icon-btn btn-sm ${toolPanelOpen && toolPanelTab === 'study' ? 'active' : ''}`}
              aria-label="Open Study & Quiz Studio"
              onClick={() => {
                if (toolPanelOpen && toolPanelTab === 'study') setToolPanelOpen(false);
                else {
                  setToolPanelTab('study');
                  setToolPanelOpen(true);
                }
              }}
              title="Open Study & Quiz Studio"
            >
              <GraduationCap size={15} /> Study
            </button>

            <button
              type="button"
              className={`icon-btn btn-sm ${toolPanelOpen && toolPanelTab !== 'study' && toolPanelTab !== 'create' ? 'active' : ''}`}
              onClick={() => {
                if (toolPanelOpen && toolPanelTab !== 'study' && toolPanelTab !== 'create') {
                  setToolPanelOpen(false);
                } else {
                  setToolPanelTab('code');
                  setToolPanelOpen(true);
                }
              }}
            >
              <Code2 size={15} /> Canvas & Tools
            </button>

            <button
              type="button"
              className={`icon-btn btn-sm ${preferences.focusMode ? 'active' : ''}`}
              onClick={() => setPreferences((p) => ({ ...p, focusMode: !p.focusMode }))}
              title="Toggle Focus Mode"
            >
              <Eye size={15} />
            </button>

            <button
              type="button"
              className="icon-btn btn-sm"
              aria-label="Open Settings"
              onClick={() => {
                setSettingsTab('providers');
                setSettingsOpen(true);
              }}
            >
              <Settings size={15} />
            </button>

            <button
              type="button"
              className="icon-btn btn-sm"
              aria-label="Switch ambient vibe"
              title={`Ambient Vibe: ${preferences.ambientVibe ?? 'obsidian-gold'} (click to cycle)`}
              onClick={() => {
                const order: AmbientVibe[] = [
                  'obsidian-gold',
                  'emerald-matrix',
                  'cyber-cyan',
                  'rose-aurora',
                ];
                const curr = preferences.ambientVibe ?? 'obsidian-gold';
                const next = order[(order.indexOf(curr) + 1) % order.length];
                setPreferences((p) => ({ ...p, ambientVibe: next, theme: 'dark' }));
              }}
            >
              <span className="status-dot live" style={{ background: 'var(--accent)' }} /> Vibe
            </button>

            <button
              type="button"
              className="icon-btn btn-sm"
              aria-label="Toggle dark or light theme"
              onClick={() =>
                setPreferences((p) => ({
                  ...p,
                  theme: p.theme === 'dark' ? 'light' : 'dark',
                }))
              }
            >
              {preferences.theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
            </button>
          </div>
        </header>

        {focusDoneBanner && (
          <div className="status-banner success" style={{ margin: '8px 16px 0', justifyContent: 'space-between' }}>
            <span>🎉 {focusDoneBanner}</span>
            <button
              type="button"
              className="btn btn-sm btn-ghost"
              aria-label="Dismiss timer notification"
              onClick={() => setFocusDoneBanner(null)}
            >
              <X size={13} />
            </button>
          </div>
        )}

        <div className="gpt-body-split">
          <ChatView
            activeConv={activeConv}
            folders={folders}
            documents={documents}
            twin={twin}
            language={preferences.language}
            voiceAutoSpeak={preferences.voiceAutoSpeak}
            isStreaming={isStreaming && streamingConvId === activeConv.id}
            streamingText={streamingConvId === activeConv.id ? streamingText : ''}
            errorMessage={chatError}
            onChangeConversationFolder={(id, folderId) =>
              setConversations((prev) =>
                prev.map((c) => (c.id === id ? { ...c, folderId } : c)),
              )
            }
            onToggleAttachedDoc={(convId, docId) =>
              setConversations((prev) =>
                prev.map((c) => {
                  if (c.id !== convId) return c;
                  const exists = c.attachedDocIds.includes(docId);
                  return {
                    ...c,
                    attachedDocIds: exists
                      ? c.attachedDocIds.filter((x) => x !== docId)
                      : [...c.attachedDocIds, docId],
                  };
                }),
              )
            }
            onAddDocuments={(newDocs) => setDocuments((prev) => [...newDocs, ...prev])}
            onOpenToolPanel={(tab) => {
              setToolPanelTab(tab);
              setToolPanelOpen(true);
            }}
            onOpenCodeInCanvas={handleOpenCodeInCanvas}
            onOpenStudyAction={(mode, topic) => {
              setStudyLaunch({ mode, topic, nonce: Date.now() });
              setToolPanelTab('study');
              setToolPanelOpen(true);
            }}
            onRemixArt={(art) => {
              setRemixArt({ ...art });
              setToolPanelTab('create');
              setToolPanelOpen(true);
            }}
            onSendMessage={(prompt) => handleSendMessage(prompt)}
            onEditAndResendMessage={handleEditAndResendMessage}
            onSaveReplyToBrain={handleSaveReplyToBrain}
            onRegenerateMessage={handleRegenerateMessage}
            onRateMessage={(msgId, rating: FeedbackRating) =>
              setConversations((prev) =>
                prev.map((c) =>
                  c.id === activeConv.id
                    ? {
                        ...c,
                        messages: c.messages.map((m) =>
                          m.id === msgId ? { ...m, feedback: rating } : m,
                        ),
                      }
                    : c,
                ),
              )
            }
            onStopStreaming={() => abortRef.current?.abort()}
          />

          <Suspense fallback={null}>
            {toolPanelOpen && (
              <UnifiedWorkspacePanel
                open={toolPanelOpen}
                activeTab={toolPanelTab}
                onChangeTab={setToolPanelTab}
                onClose={() => setToolPanelOpen(false)}
                codeProject={codeProject}
                onUpdateCodeProject={setCodeProject}
                documents={documents}
                onAddDocuments={(newDocs) => setDocuments((prev) => [...newDocs, ...prev])}
                onDeleteDocument={(id) => {
                  setDocuments((prev) => prev.filter((d) => d.id !== id));
                  setConversations((prev) =>
                    prev.map((c) =>
                      c.attachedDocIds.includes(id)
                        ? { ...c, attachedDocIds: c.attachedDocIds.filter((docId) => docId !== id) }
                        : c,
                    ),
                  );
                }}
                onAskDocsInChat={(docIds, starterPrompt) => {
                  const newConv = createNewConversation('folder-docs', docIds);
                  setToolPanelOpen(false);
                  handleSendMessage(starterPrompt, newConv, docIds);
                }}
                onAskStudyInChat={(prompt) => {
                  setToolPanelOpen(false);
                  handleSendMessage(prompt);
                }}
                studyLaunch={studyLaunch}
                studyResetSignal={studyResetNonce}
                remixArt={remixArt}
                providerSettings={providerSettings}
                twin={twin}
                knowledgeBase={knowledgeBase}
                language={preferences.language}
                complexity={preferences.complexity}
                personality={preferences.personality}
              />
            )}
          </Suspense>
        </div>
      </div>

      <Suspense fallback={null}>
        {settingsOpen && (
          <SettingsModal
            open={settingsOpen}
            activeTab={settingsTab}
            onChangeTab={setSettingsTab}
            onClose={() => setSettingsOpen(false)}
            twin={twin}
            knowledgeBase={knowledgeBase}
            providerSettings={providerSettings}
            preferences={preferences}
            onUpdateTwin={setTwin}
            onSaveKnowledge={setKnowledgeBase}
            onUpdateProviders={setProviderSettings}
            onUpdatePreferences={setPreferences}
            onImportBundle={handleImportBundle}
            onResetAll={handleResetAll}
            onTestTwinInChat={() => createNewConversation('folder-general')}
          />
        )}
      </Suspense>

      <Suspense fallback={null}>
        {paletteOpen && (
          <CommandPaletteModal
            open={paletteOpen}
            onClose={() => setPaletteOpen(false)}
            theme={preferences.theme}
            focusTimerRunning={focusRunning}
            conversations={filteredConversations}
            onNewChat={() =>
              createNewConversation(selectedFolder === 'all' ? 'folder-general' : selectedFolder)
            }
            onSelectConversation={(id) => {
              window.speechSynthesis?.cancel();
              setActiveConvId(id);
              setMobileDrawerOpen(false);
            }}
            onOpenTool={(tab) => {
              setToolPanelTab(tab);
              setToolPanelOpen(true);
            }}
            onOpenSettings={() => {
              setSettingsTab('providers');
              setSettingsOpen(true);
            }}
            onToggleTheme={() =>
              setPreferences((p) => ({
                ...p,
                theme: p.theme === 'dark' ? 'light' : 'dark',
              }))
            }
            onToggleFocusTimer={() => setFocusRunning((r) => !r)}
            onSendPrompt={(prompt) => handleSendMessage(prompt)}
          />
        )}
      </Suspense>
    </div>
  );
}

export default App;
