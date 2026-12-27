import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookmarkPlus,
  Calculator,
  Check,
  Code2,
  Copy,
  Edit2,
  FileText,
  FolderOpen,
  Globe,
  GraduationCap,
  Mic,
  MicOff,
  Palette,
  Paperclip,
  Plus,
  RefreshCw,
  Send,
  Share2,
  Sparkles,
  Square,
  ThumbsDown,
  ThumbsUp,
  Volume2,
  VolumeX,
  Wand2,
  X,
} from 'lucide-react';
import { SMART_PROMPTS } from '../data/defaults';
import { enhanceUserPrompt, getSmartFollowUps, SLASH_COMMANDS } from '../services/aiService';
import { GenerativeArtSpec, pickSurprisePrompt } from '../services/creativeService';
import { isSupportedDocument, parseUploadedFile } from '../services/documentService';
import {
  ChatFolder,
  ChatMessage,
  Conversation,
  DocumentItem,
  FeedbackRating,
  LanguageMode,
  ToolPanelTab,
  TwinConfig,
} from '../types/auramind';
import {
  ChatArtifactCards,
  extractCreativeArtifacts,
  formatStreamingWithArtifacts,
} from './ChatArtifactCards';
import { MarkdownView } from './MarkdownView';

interface CanvasCodeBlocks {
  html?: string;
  css?: string;
  js?: string;
}

interface ChatViewProps {
  activeConv: Conversation;
  folders: ChatFolder[];
  documents: DocumentItem[];
  twin: TwinConfig;
  language: LanguageMode;
  voiceAutoSpeak: boolean;
  isStreaming: boolean;
  streamingText: string;
  errorMessage: string | null;
  onChangeConversationFolder: (id: string, folderId: string) => void;
  onToggleAttachedDoc: (convId: string, docId: string) => void;
  onAddDocuments: (docs: DocumentItem[]) => void;
  onOpenToolPanel: (tab: ToolPanelTab) => void;
  onOpenCodeInCanvas: (blocks: CanvasCodeBlocks) => void;
  onOpenStudyAction?: (mode: 'flashcards' | 'quiz', topic?: string) => void;
  onRemixArt?: (art: GenerativeArtSpec) => void;
  onSendMessage: (prompt: string) => void;
  onEditAndResendMessage?: (msgId: string, updatedContent: string) => void;
  onSaveReplyToBrain?: (assistantMsgId: string) => void;
  onRegenerateMessage: (assistantMsgId: string) => void;
  onRateMessage: (msgId: string, rating: FeedbackRating) => void;
  onStopStreaming: () => void;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function ChatView({
  activeConv,
  folders,
  documents,
  twin,
  language,
  voiceAutoSpeak,
  isStreaming,
  streamingText,
  errorMessage,
  onChangeConversationFolder,
  onToggleAttachedDoc,
  onAddDocuments,
  onOpenToolPanel,
  onOpenCodeInCanvas,
  onOpenStudyAction,
  onRemixArt,
  onSendMessage,
  onEditAndResendMessage,
  onSaveReplyToBrain,
  onRegenerateMessage,
  onRateMessage,
  onStopStreaming,
}: ChatViewProps) {
  const [input, setInput] = useState('');
  const [toolsMenuOpen, setToolsMenuOpen] = useState(false);
  const [slashIndex, setSlashIndex] = useState(0);
  const [slashNavigated, setSlashNavigated] = useState(false);
  const [welcomeTab, setWelcomeTab] = useState<'featured' | 'create' | 'play' | 'study'>('featured');
  const [dragging, setDragging] = useState(false);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [savedBrainId, setSavedBrainId] = useState<string | null>(null);
  const [shareToast, setShareToast] = useState<string | null>(null);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [editingMsgDraft, setEditingMsgDraft] = useState('');

  const slashQuery =
    input.startsWith('/') && !input.includes(' ') && !input.includes('\n')
      ? input.slice(1).toLowerCase()
      : null;

  const slashMatches = useMemo(() => {
    if (slashQuery === null) return [];
    return SLASH_COMMANDS.filter(
      (c) =>
        c.command.slice(1).startsWith(slashQuery) ||
        c.description.toLowerCase().includes(slashQuery),
    );
  }, [slashQuery]);

  const applySlashCommand = (command: string) => {
    setInput(`${command} `);
    setSlashIndex(0);
    setSlashNavigated(false);
    textareaRef.current?.focus();
  };

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const scrollEndRef = useRef<HTMLDivElement>(null);
  const composerRef = useRef<HTMLDivElement>(null);
  const lastSpokenMsgIdRef = useRef<string | null>(null);
  const wasStreamingRef = useRef(false);

  const attachedDocs = documents.filter((d) => activeConv.attachedDocIds.includes(d.id));
  const isFreshConversation =
    activeConv.messages.length <= 1 && activeConv.messages[0]?.role === 'assistant' && !isStreaming;

  useEffect(() => {
    setUploadNotice(null);
    setVoiceNote(null);
    setEditingMsgId(null);
  }, [activeConv.id]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 170)}px`;
  }, [input]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConv.messages.length, streamingText]);

  useEffect(() => {
    if (!toolsMenuOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (composerRef.current && !composerRef.current.contains(event.target as Node)) {
        setToolsMenuOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setToolsMenuOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [toolsMenuOpen]);

  useEffect(() => {
    const finishedTurn = wasStreamingRef.current && !isStreaming;
    wasStreamingRef.current = isStreaming;
    if (!finishedTurn || !voiceAutoSpeak || !('speechSynthesis' in window)) return;

    const latest = activeConv.messages[activeConv.messages.length - 1];
    if (
      latest &&
      latest.role === 'assistant' &&
      activeConv.messages.length > 1 &&
      lastSpokenMsgIdRef.current !== latest.id
    ) {
      lastSpokenMsgIdRef.current = latest.id;
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(latest.content.replace(/[`#*>_]/g, ' '));
      utterance.lang = language === 'hi' ? 'hi-IN' : 'en-IN';
      utterance.onend = () => setSpeakingMsgId(null);
      utterance.onerror = () => setSpeakingMsgId(null);
      setSpeakingMsgId(latest.id);
      window.speechSynthesis.speak(utterance);
    }
  }, [voiceAutoSpeak, isStreaming, activeConv.messages, language]);

  useEffect(() => {
    return () => {
      window.speechSynthesis?.cancel();
      recognitionRef.current?.stop();
    };
  }, []);

  const handleFileUpload = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploadNotice(null);
    const parsed: DocumentItem[] = [];
    const rejected: string[] = [];

    for (const file of Array.from(fileList)) {
      if (!isSupportedDocument(file.name)) {
        rejected.push(file.name);
        continue;
      }
      try {
        parsed.push(await parseUploadedFile(file));
      } catch {
        rejected.push(file.name);
      }
    }

    if (parsed.length > 0) {
      onAddDocuments(parsed);
      parsed.forEach((doc) => {
        if (!activeConv.attachedDocIds.includes(doc.id)) {
          onToggleAttachedDoc(activeConv.id, doc.id);
        }
      });
    }
    if (rejected.length > 0) {
      setUploadNotice(`Unsupported or unreadable file(s): ${rejected.join(', ')}`);
    }
  };

  const handleCopy = async (id: string, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(id);
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1600);
    } catch {
      // Ignore clipboard restriction
    }
  };

  const handleShare = async (msg: ChatMessage) => {
    const payload = `${twin.name} (AuraMind):\n\n${msg.content}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: activeConv.title, text: payload });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(payload);
      setShareToast('Response copied to clipboard for sharing!');
      setTimeout(() => setShareToast(null), 2000);
    } catch {
      setShareToast('Unable to copy response automatically.');
      setTimeout(() => setShareToast(null), 2000);
    }
  };

  const toggleSpeak = (msg: ChatMessage) => {
    if (!('speechSynthesis' in window)) {
      setVoiceNote('Text-to-speech is not supported in this browser.');
      return;
    }
    if (speakingMsgId === msg.id) {
      window.speechSynthesis.cancel();
      setSpeakingMsgId(null);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(msg.content.replace(/[`#*>_]/g, ' '));
    utterance.lang = language === 'hi' ? 'hi-IN' : 'en-IN';
    utterance.onend = () => setSpeakingMsgId(null);
    utterance.onerror = () => setSpeakingMsgId(null);
    setSpeakingMsgId(msg.id);
    window.speechSynthesis.speak(utterance);
  };

  const toggleVoiceInput = () => {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const SpeechCtor =
      (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike }).SpeechRecognition ??
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionLike })
        .webkitSpeechRecognition;

    if (!SpeechCtor) {
      setVoiceNote('Voice-to-text requires Chrome or Edge Web Speech support.');
      return;
    }

    setVoiceNote(null);
    const recognition = new SpeechCtor();
    recognition.lang = language === 'hi' ? 'hi-IN' : 'en-IN';
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map((r) => r[0]?.transcript ?? '')
        .join(' ')
        .trim();
      if (transcript) setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    recognition.onerror = () => {
      setListening(false);
      setVoiceNote('Microphone capture failed or permission was denied.');
    };
    recognition.onend = () => setListening(false);

    recognitionRef.current = recognition;
    setListening(true);
    recognition.start();
  };

  const submitPrompt = () => {
    const trimmed = input.trim();
    if (!trimmed || isStreaming) return;
    setInput('');
    setToolsMenuOpen(false);
    onSendMessage(trimmed);
  };

  const extractCanvasBlocks = (content: string): CanvasCodeBlocks | null => {
    const blocks: CanvasCodeBlocks = {};
    const regex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(content)) !== null) {
      const lang = (match[1] || 'html').toLowerCase();
      const code = match[2].trim();
      if (!code) continue;
      if (lang === 'css') {
        blocks.css = code;
      } else if (lang === 'js' || lang === 'javascript') {
        blocks.js = code;
      } else if (!blocks.html) {
        blocks.html = code;
      }
    }
    return blocks.html || blocks.css || blocks.js ? blocks : null;
  };

  const extractStudyAction = (
    content: string,
  ): { mode: 'flashcards' | 'quiz'; topic?: string } | null => {
    const quizMatch = content.match(/^### Interactive Quiz Preview:\s*(.+)$/m);
    if (quizMatch) return { mode: 'quiz', topic: quizMatch[1].trim() };
    const fcMatch = content.match(/^### Flashcard Deck:\s*(.+)$/m);
    if (fcMatch) return { mode: 'flashcards', topic: fcMatch[1].trim() };
    return null;
  };

  return (
    <div
      className={`gpt-chat-column ${dragging ? 'dragging' : ''}`}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        void handleFileUpload(e.dataTransfer.files);
      }}
    >
      <div className="gpt-messages-scroll">
        {shareToast && (
          <div className="status-banner success" style={{ maxWidth: 780, width: '100%', margin: '0 auto' }}>
            {shareToast}
          </div>
        )}
        {errorMessage && (
          <div className="status-banner error" style={{ maxWidth: 780, width: '100%', margin: '0 auto' }}>
            {errorMessage}
          </div>
        )}
        {uploadNotice && (
          <div className="status-banner error" style={{ maxWidth: 780, width: '100%', margin: '0 auto' }}>
            {uploadNotice}
          </div>
        )}
        {voiceNote && (
          <div className="status-banner error" style={{ maxWidth: 780, width: '100%', margin: '0 auto' }}>
            {voiceNote}
          </div>
        )}

        {isFreshConversation ? (
          <div className="gpt-welcome-hero">
            <div
              style={{
                width: 52,
                height: 52,
                borderRadius: 16,
                background: 'var(--accent-soft)',
                border: '1px solid rgba(245, 158, 11, 0.35)',
                display: 'grid',
                placeItems: 'center',
                fontSize: 26,
              }}
            >
              {twin.avatarEmoji}
            </div>
            <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 26 }}>
              How can {twin.name} help you today?
            </h1>
            <p style={{ margin: 0, color: 'var(--text-secondary)', maxWidth: 560, fontSize: 14 }}>
              {twin.welcomeMessage}
            </p>

            <div className="gpt-starter-grid">
              {SMART_PROMPTS.map((sp) => (
                <button
                  key={sp.id}
                  type="button"
                  className="gpt-starter-card"
                  onClick={() => onSendMessage(sp.prompt)}
                >
                  <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--accent-hover)', marginBottom: 4 }}>
                    {sp.category}
                  </div>
                  <div style={{ fontWeight: 600, fontSize: 13.5 }}>{sp.title}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                    {sp.prompt}
                  </div>
                </button>
              ))}
            </div>

            <div className="welcome-cat-tabs" role="tablist" aria-label="Creative studio categories">
              {[
                { id: 'featured' as const, label: '✨ Featured' },
                { id: 'create' as const, label: '🎨 Create' },
                { id: 'play' as const, label: '🎮 Games & Fun' },
                { id: 'study' as const, label: '📊 Study & Dev' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={welcomeTab === t.id}
                  className={`smart-chip ${welcomeTab === t.id ? 'btn-primary' : ''}`}
                  onClick={() => setWelcomeTab(t.id)}
                >
                  {t.label}
                </button>
              ))}
              <button
                type="button"
                className="smart-chip"
                onClick={() => onSendMessage(pickSurprisePrompt())}
              >
                🎲 Surprise Me
              </button>
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center', marginTop: 2 }}>
              {welcomeTab === 'featured' && (
                <>
                  <button type="button" className="smart-chip" onClick={() => onSendMessage('/draw Cyber Pixel Rocket')}>
                    🖌️ Pixel Draw
                  </button>
                  <button type="button" className="smart-chip" onClick={() => onSendMessage('/music Lo-Fi Coding Chill')}>
                    🎹 Pocket Synth
                  </button>
                  <button type="button" className="smart-chip" onClick={() => onSendMessage('/mindmap Artificial Intelligence')}>
                    🧠 Mind-Map
                  </button>
                  <button type="button" className="smart-chip" onClick={() => onSendMessage('/board Hackathon Launch')}>
                    📋 Sprint Board
                  </button>
                  <button type="button" className="smart-chip" onClick={() => onSendMessage('/art Neon Cyber Horizon')}>
                    🎨 Vector Art
                  </button>
                  <button type="button" className="smart-chip" onClick={() => onOpenToolPanel('code')}>
                    💻 Code Canvas
                  </button>
                </>
              )}

              {welcomeTab === 'create' && (
                <>
                  <button type="button" className="smart-chip" onClick={() => onSendMessage('/art Aurora Over Obsidian Peaks')}>
                    🌌 Aurora Vector Art
                  </button>
                  <button type="button" className="smart-chip" onClick={() => onSendMessage('/draw Cyber Pixel Rocket')}>
                    🖌️ 16×16 Pixel Sketch
                  </button>
                  <button type="button" className="smart-chip" onClick={() => onSendMessage('/palette Cyberpunk Dark UI')}>
                    🎨 Color Palette
                  </button>
                  <button type="button" className="smart-chip" onClick={() => onSendMessage('/gradient Cyber Sunset Glow')}>
                    🌈 Gradient Studio
                  </button>
                  <button type="button" className="smart-chip" onClick={() => onSendMessage('/music Cyberpunk Bass')}>
                    🎹 Synth Sequencer
                  </button>
                </>
              )}

              {welcomeTab === 'play' && (
                <>
                  <button type="button" className="smart-chip" onClick={() => onSendMessage('/game 0')}>
                    🐛 Code Bug Hunter
                  </button>
                  <button type="button" className="smart-chip" onClick={() => onSendMessage('/memory Space Discovery')}>
                    🧩 Memory Match
                  </button>
                  <button type="button" className="smart-chip" onClick={() => onSendMessage('/typing 0')}>
                    ⌨️ Code Speed Typing
                  </button>
                  <button type="button" className="smart-chip" onClick={() => onSendMessage('/story Signal from Kepler-442')}>
                    📖 Interactive Story
                  </button>
                  <button type="button" className="smart-chip" onClick={() => onSendMessage('/breathe Calm Study Focus')}>
                    🫁 Calm Breath Orb
                  </button>
                </>
              )}

              {welcomeTab === 'study' && (
                <>
                  <button
                    type="button"
                    className="smart-chip"
                    onClick={() =>
                      onOpenStudyAction ? onOpenStudyAction('quiz', 'dsa') : onOpenToolPanel('study')
                    }
                  >
                    🎯 Quiz Battle
                  </button>
                  <button type="button" className="smart-chip" onClick={() => onSendMessage('/flashcards react')}>
                    🃏 Flip Flashcards
                  </button>
                  <button type="button" className="smart-chip" onClick={() => onSendMessage('/chart Study Retention')}>
                    📊 Data Visualizer
                  </button>
                  <button type="button" className="smart-chip" onClick={() => onSendMessage('/board DSA Prep Sprint')}>
                    📋 Study Board
                  </button>
                  <button type="button" className="smart-chip" onClick={() => onSendMessage('/compare React vs Next.js')}>
                    ⚖️ Compare Stack
                  </button>
                  <button type="button" className="smart-chip" onClick={() => onSendMessage('/diagram RAG Search Architecture')}>
                    🔀 Architecture Flow
                  </button>
                  <button type="button" className="smart-chip" onClick={() => onSendMessage('/arena Server Components vs SPA')}>
                    ⚔️ Persona Arena
                  </button>
                </>
              )}
            </div>
          </div>
        ) : (
          activeConv.messages.map((msg) => {
            if (msg.role === 'user') {
              const isEditingThis = editingMsgId === msg.id;
              return (
                <div key={msg.id} className="msg-row user">
                  <div className="msg-bubble-user">
                    {msg.attachedDocNames && msg.attachedDocNames.length > 0 && (
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
                        {msg.attachedDocNames.map((name) => (
                          <span key={name} className="badge badge-accent">
                            <Paperclip size={11} /> {name}
                          </span>
                        ))}
                      </div>
                    )}
                    {isEditingThis ? (
                      <form
                        style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 240 }}
                        onSubmit={(e) => {
                          e.preventDefault();
                          const next = editingMsgDraft.trim();
                          if (next && onEditAndResendMessage) {
                            onEditAndResendMessage(msg.id, next);
                          }
                          setEditingMsgId(null);
                        }}
                      >
                        <textarea
                          aria-label="Edit prompt text"
                          className="textarea"
                          style={{ minHeight: 64 }}
                          value={editingMsgDraft}
                          onChange={(e) => setEditingMsgDraft(e.target.value)}
                          autoFocus
                        />
                        <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() => setEditingMsgId(null)}
                          >
                            Cancel
                          </button>
                          <button type="submit" className="btn btn-sm btn-primary">
                            Save & Resend
                          </button>
                        </div>
                      </form>
                    ) : (
                      <MarkdownView content={msg.content} />
                    )}
                  </div>
                  {!isEditingThis && onEditAndResendMessage && !isStreaming && (
                    <div className="msg-user-actions">
                      <button
                        type="button"
                        className="btn btn-sm btn-ghost"
                        aria-label="Edit message"
                        onClick={() => {
                          setEditingMsgId(msg.id);
                          setEditingMsgDraft(msg.content);
                        }}
                      >
                        <Edit2 size={12} /> Edit
                      </button>
                    </div>
                  )}
                </div>
              );
            }

            const artifacts = extractCreativeArtifacts(msg.content);
            const canvasBlocks = extractCanvasBlocks(artifacts.cleanMarkdown);
            const studyAction = extractStudyAction(msg.content);

            return (
              <div key={msg.id} className="msg-row assistant">
                <div className="msg-assistant-wrap">
                  <div className="msg-avatar" aria-hidden="true">
                    {twin.avatarEmoji}
                  </div>
                  <div className="msg-assistant-body">
                    <div className="msg-meta-inline">
                      <strong style={{ color: 'var(--text-primary)' }}>{twin.name}</strong>
                      {msg.modelUsed && <span>· {msg.modelUsed}</span>}
                    </div>

                    {artifacts.cleanMarkdown && <MarkdownView content={artifacts.cleanMarkdown} />}

                    <ChatArtifactCards
                      artifacts={artifacts}
                      disabled={isStreaming}
                      onSendPrompt={onSendMessage}
                      onRemixInCreativeLab={onRemixArt}
                    />

                    {msg.kbMatches && msg.kbMatches.length > 0 && (
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 10 }}>
                        {msg.kbMatches.map((m) => (
                          <span key={m.entryId} className="badge badge-success">
                            KB: {m.topic}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="msg-actions">
                      <button
                        type="button"
                        className="btn btn-sm btn-ghost"
                        onClick={() => void handleCopy(msg.id, msg.content)}
                      >
                        {copiedId === msg.id ? <Check size={12} /> : <Copy size={12} />}
                        {copiedId === msg.id ? 'Copied' : 'Copy'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-ghost"
                        disabled={isStreaming}
                        onClick={() => onRegenerateMessage(msg.id)}
                      >
                        <RefreshCw size={12} /> Regenerate
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-ghost"
                        onClick={() => void handleShare(msg)}
                      >
                        <Share2 size={12} /> Share
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-ghost"
                        onClick={() => toggleSpeak(msg)}
                      >
                        {speakingMsgId === msg.id ? <VolumeX size={12} /> : <Volume2 size={12} />}
                        {speakingMsgId === msg.id ? 'Stop' : 'Speak'}
                      </button>
                      {canvasBlocks && (
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => onOpenCodeInCanvas(canvasBlocks)}
                        >
                          <Code2 size={12} /> Open in Canvas
                        </button>
                      )}
                      {studyAction && onOpenStudyAction && (
                        <button
                          type="button"
                          className="btn btn-sm btn-primary"
                          onClick={() => onOpenStudyAction(studyAction.mode, studyAction.topic)}
                        >
                          <GraduationCap size={12} />{' '}
                          {studyAction.mode === 'quiz' ? 'Start Interactive Quiz' : 'Open Flashcards'}
                        </button>
                      )}
                      {onSaveReplyToBrain && (
                        <button
                          type="button"
                          className="btn btn-sm btn-ghost"
                          title="Save this insight into your Personal Knowledge Base"
                          onClick={() => {
                            onSaveReplyToBrain(msg.id);
                            setSavedBrainId(msg.id);
                            window.setTimeout(
                              () => setSavedBrainId((curr) => (curr === msg.id ? null : curr)),
                              1800,
                            );
                          }}
                        >
                          {savedBrainId === msg.id ? <Check size={12} /> : <BookmarkPlus size={12} />}
                          {savedBrainId === msg.id ? 'Saved!' : 'Save to Brain'}
                        </button>
                      )}
                      <button
                        type="button"
                        aria-label="Rate helpful"
                        className={`btn btn-sm btn-ghost ${msg.feedback === 'up' ? 'badge-accent' : ''}`}
                        onClick={() =>
                          onRateMessage(msg.id, msg.feedback === 'up' ? null : 'up')
                        }
                      >
                        <ThumbsUp size={12} />
                      </button>
                      <button
                        type="button"
                        aria-label="Rate unhelpful"
                        className={`btn btn-sm btn-ghost ${msg.feedback === 'down' ? 'btn-danger' : ''}`}
                        onClick={() =>
                          onRateMessage(msg.id, msg.feedback === 'down' ? null : 'down')
                        }
                      >
                        <ThumbsDown size={12} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}

        {!isFreshConversation &&
          !isStreaming &&
          activeConv.messages[activeConv.messages.length - 1]?.role === 'assistant' && (
            <div className="msg-followups-row">
              {getSmartFollowUps(
                activeConv.messages[activeConv.messages.length - 1].content,
                language,
              ).map((f) => (
                <button
                  key={f.label}
                  type="button"
                  className="smart-chip"
                  onClick={() => onSendMessage(f.prompt)}
                >
                  ✨ {f.label}
                </button>
              ))}
            </div>
          )}

        {isStreaming && (
          <div className="msg-row assistant">
            <div className="msg-assistant-wrap">
              <div className="msg-avatar pulsing">{twin.avatarEmoji}</div>
              <div className="msg-assistant-body">
                <div className="msg-meta-inline">
                  <strong style={{ color: 'var(--text-primary)' }}>{twin.name}</strong>
                  <span className="badge badge-accent">
                    <Sparkles size={11} /> Generating...
                  </span>
                </div>
                <MarkdownView content={formatStreamingWithArtifacts(streamingText || 'Thinking...')} />
              </div>
            </div>
          </div>
        )}

        <div ref={scrollEndRef} />
      </div>

      <div className="gpt-composer-wrap">
        <div className="gpt-composer-pill" ref={composerRef}>
          {slashMatches.length > 0 && (
            <div className="gpt-slash-popover" role="listbox" aria-label="Slash commands">
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', padding: '4px 10px' }}>
                Power Commands (Tab or Click)
              </div>
              {slashMatches.map((cmd, idx) => (
                <button
                  key={cmd.command}
                  type="button"
                  role="option"
                  aria-selected={idx === Math.min(slashIndex, slashMatches.length - 1)}
                  className={`gpt-tool-option ${
                    idx === Math.min(slashIndex, slashMatches.length - 1) ? 'active' : ''
                  }`}
                  onClick={() => applySlashCommand(cmd.command)}
                >
                  <span className="badge badge-accent" style={{ minWidth: 84, justifyContent: 'center' }}>
                    {cmd.command}
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 12.5 }}>{cmd.usage}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                      {cmd.description}
                    </div>
                  </div>
                  <span className="badge">{cmd.tag}</span>
                </button>
              ))}
            </div>
          )}

          {toolsMenuOpen && (
            <div className="gpt-tools-popover" role="menu">
              <button
                type="button"
                className="gpt-tool-option"
                onClick={() => {
                  setToolsMenuOpen(false);
                  fileInputRef.current?.click();
                }}
              >
                <Paperclip size={16} />
                <div>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>Upload File / Document</div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                    PDF, DOCX, TXT, MD, CSV, JSON, Code
                  </div>
                </div>
              </button>

              <button
                type="button"
                className="gpt-tool-option"
                onClick={() => {
                  setToolsMenuOpen(false);
                  onOpenToolPanel('create');
                }}
              >
                <Palette size={16} />
                <div>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>Creative Lab & Soundscape</div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                    Vector art, mind-maps, stories & focus synth
                  </div>
                </div>
              </button>

              <button
                type="button"
                className="gpt-tool-option"
                onClick={() => {
                  setToolsMenuOpen(false);
                  onOpenToolPanel('study');
                }}
              >
                <GraduationCap size={16} />
                <div>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>Study & Quiz Studio</div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                    Interactive flip flashcards & Quiz Battle
                  </div>
                </div>
              </button>

              <button
                type="button"
                className="gpt-tool-option"
                onClick={() => {
                  setToolsMenuOpen(false);
                  onOpenToolPanel('code');
                }}
              >
                <Code2 size={16} />
                <div>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>Live Code Canvas</div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                    HTML, CSS, JS editor & live preview
                  </div>
                </div>
              </button>

              <button
                type="button"
                className="gpt-tool-option"
                onClick={() => {
                  setToolsMenuOpen(false);
                  onOpenToolPanel('math');
                }}
              >
                <Calculator size={16} />
                <div>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>Math & Unit Converter</div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                    Equations, calculus, units & formulas
                  </div>
                </div>
              </button>

              <button
                type="button"
                className="gpt-tool-option"
                onClick={() => {
                  setToolsMenuOpen(false);
                  onOpenToolPanel('explorer');
                }}
              >
                <Globe size={16} />
                <div>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>Live Explorer</div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                    Or type /wiki, /define, /weather here
                  </div>
                </div>
              </button>

              <button
                type="button"
                className="gpt-tool-option"
                onClick={() => {
                  setToolsMenuOpen(false);
                  onOpenToolPanel('docs');
                }}
              >
                <FileText size={16} />
                <div>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>Manage Documents ({documents.length})</div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                    Summarize, study notes, multi-doc Q&A
                  </div>
                </div>
              </button>

              <div
                style={{
                  borderTop: '1px solid var(--border-subtle)',
                  padding: '6px 10px 2px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                }}
              >
                <span style={{ fontSize: 12, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 5 }}>
                  <FolderOpen size={13} /> Folder
                </span>
                <select
                  aria-label="Conversation folder"
                  className="select"
                  style={{ width: 'auto', padding: '4px 8px', fontSize: 12 }}
                  value={activeConv.folderId}
                  onChange={(e) => onChangeConversationFolder(activeConv.id, e.target.value)}
                >
                  {folders.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {attachedDocs.length > 0 && (
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', padding: '2px 4px' }}>
              {attachedDocs.map((doc) => (
                <span key={doc.id} className="badge badge-accent">
                  <Paperclip size={11} /> {doc.name}
                  <button
                    type="button"
                    aria-label={`Detach ${doc.name}`}
                    onClick={() => onToggleAttachedDoc(activeConv.id, doc.id)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      padding: 0,
                      display: 'inline-flex',
                    }}
                  >
                    <X size={12} />
                  </button>
                </span>
              ))}
            </div>
          )}

          <textarea
            ref={textareaRef}
            aria-label="Chat prompt input"
            className="gpt-composer-textarea"
            rows={1}
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              setSlashIndex(0);
              setSlashNavigated(false);
            }}
            onKeyDown={(e) => {
              if (slashMatches.length > 0) {
                if (e.key === 'ArrowDown') {
                  e.preventDefault();
                  setSlashIndex((i) => (i + 1) % slashMatches.length);
                  setSlashNavigated(true);
                  return;
                }
                if (e.key === 'ArrowUp') {
                  e.preventDefault();
                  setSlashIndex((i) => (i - 1 + slashMatches.length) % slashMatches.length);
                  setSlashNavigated(true);
                  return;
                }
                if (e.key === 'Tab') {
                  e.preventDefault();
                  const chosen = slashMatches[Math.min(slashIndex, slashMatches.length - 1)];
                  if (chosen) applySlashCommand(chosen.command);
                  return;
                }
                if (
                  e.key === 'Enter' &&
                  !e.shiftKey &&
                  (slashNavigated || !SLASH_COMMANDS.some((c) => c.command === input.trim()))
                ) {
                  e.preventDefault();
                  const chosen = slashMatches[Math.min(slashIndex, slashMatches.length - 1)];
                  if (chosen) applySlashCommand(chosen.command);
                  return;
                }
                if (e.key === 'Escape') {
                  setInput('');
                  setSlashNavigated(false);
                  return;
                }
              }
              if (e.key === 'ArrowUp' && slashMatches.length === 0 && !input) {
                const lastUser = [...activeConv.messages].reverse().find((m) => m.role === 'user');
                if (lastUser) {
                  e.preventDefault();
                  setInput(lastUser.content);
                }
                return;
              }
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                submitPrompt();
              }
            }}
            placeholder={`Message ${twin.name} — type / for creative commands (/draw, /music, /board, /typing, /game)...`}
          />

          <div className="gpt-composer-bar">
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-sm"
                aria-label="Tools and attachments"
                onClick={() => setToolsMenuOpen((o) => !o)}
              >
                <Plus size={15} /> Tools
              </button>
              <button
                type="button"
                className="btn btn-sm btn-ghost"
                onClick={() => fileInputRef.current?.click()}
                title="Attach PDF, DOCX, TXT, MD, CSV, JSON, or Code"
              >
                <Paperclip size={14} /> Attach
              </button>
              {input.trim().length >= 3 && !input.trim().startsWith('/') && (
                <button
                  type="button"
                  className="btn btn-sm btn-ghost"
                  aria-label="Enhance prompt"
                  title="Expand into a clearer, detailed prompt"
                  onClick={() => {
                    setInput((curr) => enhanceUserPrompt(curr));
                    textareaRef.current?.focus();
                  }}
                >
                  <Wand2 size={14} /> Enhance
                </button>
              )}
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".pdf,.docx,.txt,.md,.csv,.json,.js,.jsx,.ts,.tsx,.py,.java,.cpp,.c,.h,.html,.css,.sql,.xml,.yaml,.yml"
                hidden
                onChange={(e) => {
                  void handleFileUpload(e.target.files);
                  e.target.value = '';
                }}
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              {speakingMsgId && (
                <button
                  type="button"
                  className="btn btn-sm btn-danger"
                  onClick={() => {
                    window.speechSynthesis?.cancel();
                    setSpeakingMsgId(null);
                  }}
                >
                  <VolumeX size={13} /> Stop Audio
                </button>
              )}
              <button
                type="button"
                className={`icon-btn btn-sm ${listening ? 'btn-danger' : ''}`}
                aria-label={listening ? 'Stop voice input' : 'Start voice input'}
                onClick={toggleVoiceInput}
                title="Voice-to-Text"
              >
                {listening ? <MicOff size={15} /> : <Mic size={15} />}
              </button>
              {isStreaming ? (
                <button type="button" className="btn btn-sm btn-danger" onClick={onStopStreaming}>
                  <Square size={14} /> Stop
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  disabled={!input.trim()}
                  onClick={submitPrompt}
                >
                  <Send size={14} /> Send
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
