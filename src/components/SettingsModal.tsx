import { useEffect } from 'react';
import { Accessibility, Bot, BookOpen, Cpu, X } from 'lucide-react';
import {
  AuraMindBundle,
  ComplexityMode,
  KnowledgeEntry,
  LanguageMode,
  PersonalityMode,
  ProviderSettings,
  SettingsModalTab,
  TwinConfig,
  UIPreferences,
} from '../types/auramind';
import { KnowledgeBaseView } from './KnowledgeBaseView';
import { SettingsView } from './SettingsView';
import { TwinView } from './TwinView';

interface SettingsModalProps {
  open: boolean;
  activeTab: SettingsModalTab;
  onChangeTab: (tab: SettingsModalTab) => void;
  onClose: () => void;
  twin: TwinConfig;
  knowledgeBase: KnowledgeEntry[];
  providerSettings: ProviderSettings;
  preferences: UIPreferences;
  onUpdateTwin: (next: TwinConfig) => void;
  onSaveKnowledge: (next: KnowledgeEntry[]) => void;
  onUpdateProviders: (next: ProviderSettings) => void;
  onUpdatePreferences: (next: UIPreferences) => void;
  onImportBundle: (bundle: Partial<AuraMindBundle>) => void;
  onResetAll: () => void;
  onTestTwinInChat: () => void;
}

export function SettingsModal({
  open,
  activeTab,
  onChangeTab,
  onClose,
  twin,
  knowledgeBase,
  providerSettings,
  preferences,
  onUpdateTwin,
  onSaveKnowledge,
  onUpdateProviders,
  onUpdatePreferences,
  onImportBundle,
  onResetAll,
  onTestTwinInChat,
}: SettingsModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const tabs: Array<{ id: SettingsModalTab; label: string; icon: React.ReactNode }> = [
    { id: 'providers', label: 'AI Engine', icon: <Cpu size={15} /> },
    { id: 'twin', label: 'Personal AI Twin', icon: <Bot size={15} /> },
    { id: 'knowledge', label: 'Knowledge Base', icon: <BookOpen size={15} /> },
    { id: 'preferences', label: 'Modes & Accessibility', icon: <Accessibility size={15} /> },
  ];

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="AuraMind Settings"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-shell">
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div className="brand-mark" style={{ width: 30, height: 30, fontSize: 14 }}>
              A
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 15 }}>AuraMind Settings & Studio</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                Configure your AI provider, Personal AI Twin, Knowledge Base, and accessibility
              </div>
            </div>
          </div>
          <button
            type="button"
            className="icon-btn"
            aria-label="Close settings"
            onClick={onClose}
          >
            <X size={16} />
          </button>
        </div>

        <div className="modal-tabs" role="tablist">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              className={`modal-tab-btn ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => onChangeTab(tab.id)}
            >
              {tab.icon} {tab.label}
            </button>
          ))}
        </div>

        <div className="modal-body">
          {activeTab === 'providers' && (
            <SettingsView
              providerSettings={providerSettings}
              twin={twin}
              knowledgeBase={knowledgeBase}
              preferences={preferences}
              onUpdateProviders={onUpdateProviders}
              onImportBundle={onImportBundle}
              onResetAll={onResetAll}
            />
          )}

          {activeTab === 'twin' && (
            <TwinView
              twin={twin}
              onUpdateTwin={onUpdateTwin}
              onTestInChat={() => {
                onTestTwinInChat();
                onClose();
              }}
            />
          )}

          {activeTab === 'knowledge' && (
            <KnowledgeBaseView entries={knowledgeBase} onSaveEntries={onSaveKnowledge} />
          )}

          {activeTab === 'preferences' && (
            <div style={{ maxWidth: 720, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="card">
                <h3 style={{ marginTop: 0 }}>Assistant Modes & Language</h3>
                <div className="grid-3">
                  <div className="field">
                    <label htmlFor="pref-lang">Language</label>
                    <select
                      id="pref-lang"
                      className="select"
                      value={preferences.language}
                      onChange={(e) =>
                        onUpdatePreferences({
                          ...preferences,
                          language: e.target.value as LanguageMode,
                        })
                      }
                    >
                      <option value="en">English</option>
                      <option value="hi">हिंदी (Hindi)</option>
                      <option value="hinglish">Hinglish</option>
                    </select>
                  </div>

                  <div className="field">
                    <label htmlFor="pref-complexity">Explanation Depth</label>
                    <select
                      id="pref-complexity"
                      className="select"
                      value={preferences.complexity}
                      onChange={(e) =>
                        onUpdatePreferences({
                          ...preferences,
                          complexity: e.target.value as ComplexityMode,
                        })
                      }
                    >
                      <option value="beginner">Beginner Mode</option>
                      <option value="expert">Expert Mode</option>
                    </select>
                  </div>

                  <div className="field">
                    <label htmlFor="pref-personality">Personality Mode</label>
                    <select
                      id="pref-personality"
                      className="select"
                      value={preferences.personality}
                      onChange={(e) =>
                        onUpdatePreferences({
                          ...preferences,
                          personality: e.target.value as PersonalityMode,
                        })
                      }
                    >
                      <option value="balanced">Balanced AI</option>
                      <option value="teacher">Teacher Mode</option>
                      <option value="developer">Developer Mode</option>
                      <option value="researcher">Researcher Mode</option>
                      <option value="writer">Writer Mode</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="card">
                <h3 style={{ marginTop: 0 }}>Appearance & Accessibility</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <input
                      type="checkbox"
                      checked={preferences.theme === 'dark'}
                      onChange={(e) =>
                        onUpdatePreferences({
                          ...preferences,
                          theme: e.target.checked ? 'dark' : 'light',
                        })
                      }
                    />
                    Dark Ambient Theme (uncheck for Warm Light Theme)
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <input
                      type="checkbox"
                      checked={preferences.highContrast}
                      onChange={(e) =>
                        onUpdatePreferences({ ...preferences, highContrast: e.target.checked })
                      }
                    />
                    High Contrast Borders & Text
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <input
                      type="checkbox"
                      checked={preferences.largeText}
                      onChange={(e) =>
                        onUpdatePreferences({ ...preferences, largeText: e.target.checked })
                      }
                    />
                    Larger Readable Font Size
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <input
                      type="checkbox"
                      checked={preferences.reduceMotion}
                      onChange={(e) =>
                        onUpdatePreferences({ ...preferences, reduceMotion: e.target.checked })
                      }
                    />
                    Reduce Motion & Animations
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <input
                      type="checkbox"
                      checked={preferences.voiceAutoSpeak}
                      onChange={(e) =>
                        onUpdatePreferences({ ...preferences, voiceAutoSpeak: e.target.checked })
                      }
                    />
                    Auto-speak AI replies aloud
                  </label>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
