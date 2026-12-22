import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Cpu,
  Download,
  Eye,
  EyeOff,
  RotateCcw,
  Upload,
  Wifi,
  XCircle,
} from 'lucide-react';
import { DEFAULT_PROVIDER_SETTINGS } from '../data/defaults';
import { testProviderConnection } from '../services/aiService';
import {
  AuraMindBundle,
  KnowledgeEntry,
  ProviderId,
  ProviderSettings,
  TwinConfig,
  UIPreferences,
} from '../types/auramind';

interface SettingsViewProps {
  providerSettings: ProviderSettings;
  twin: TwinConfig;
  knowledgeBase: KnowledgeEntry[];
  preferences: UIPreferences;
  onUpdateProviders: (next: ProviderSettings) => void;
  onImportBundle: (bundle: Partial<AuraMindBundle>) => void;
  onResetAll: () => void;
}

export function SettingsView({
  providerSettings,
  twin,
  knowledgeBase,
  preferences,
  onUpdateProviders,
  onImportBundle,
  onResetAll,
}: SettingsViewProps) {
  const [showKey, setShowKey] = useState(false);
  const [includeKeysOnExport, setIncludeKeysOnExport] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    message: string;
    latencyMs: number;
  } | null>(null);
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!confirmReset) return;
    const t = window.setTimeout(() => setConfirmReset(false), 5000);
    return () => window.clearTimeout(t);
  }, [confirmReset]);

  const activeId = providerSettings.activeProvider;
  const activeEntry = providerSettings.providers[activeId];

  const updateActiveProvider = (patch: Partial<typeof activeEntry>) => {
    onUpdateProviders({
      ...providerSettings,
      providers: {
        ...providerSettings.providers,
        [activeId]: { ...activeEntry, ...patch },
      },
    });
  };

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    const res = await testProviderConnection(activeEntry);
    setTestResult(res);
    setTesting(false);
  };

  const handleExport = () => {
    const safeProviders = { ...providerSettings.providers };
    if (!includeKeysOnExport) {
      for (const id of Object.keys(safeProviders) as ProviderId[]) {
        safeProviders[id] = { ...safeProviders[id], apiKey: '' };
      }
    }

    const bundle: AuraMindBundle = {
      version: '2.0.0',
      exportedAt: Date.now(),
      twin,
      knowledgeBase,
      preferences,
      providerSettings: {
        activeProvider: providerSettings.activeProvider,
        providers: safeProviders,
      },
    };

    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `auramind-config-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<AuraMindBundle>;
      onImportBundle(parsed);
      setImportStatus(`Imported configuration from "${file.name}" successfully.`);
    } catch (err) {
      setImportStatus(
        err instanceof Error ? `Failed to import config: ${err.message}` : 'Invalid JSON config file.',
      );
    }
    e.target.value = '';
  };

  return (
    <div style={{ maxWidth: 1020, margin: '0 auto' }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">AI Engine & Provider Settings</h1>
          <p className="page-subtitle">
            Configure AI providers, models, local API keys, connection diagnostics, and configuration backups.
          </p>
        </div>
        <button
          type="button"
          className="btn"
          onClick={() => onUpdateProviders(DEFAULT_PROVIDER_SETTINGS)}
        >
          <RotateCcw size={15} /> Reset Providers
        </button>
      </div>

      <div className="grid-2">
        <div className="card">
          <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Cpu size={18} /> Active AI Provider
          </h3>

          <div className="field">
            <label htmlFor="provider-select">Select Provider</label>
            <select
              id="provider-select"
              className="select"
              value={activeId}
              onChange={(e) => {
                setTestResult(null);
                onUpdateProviders({
                  ...providerSettings,
                  activeProvider: e.target.value as ProviderId,
                });
              }}
            >
              {Object.values(providerSettings.providers).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="model-select">Preset Model</label>
            <select
              id="model-select"
              className="select"
              value={
                activeEntry.availableModels.includes(activeEntry.model)
                  ? activeEntry.model
                  : '__custom__'
              }
              onChange={(e) => {
                if (e.target.value !== '__custom__') {
                  updateActiveProvider({ model: e.target.value });
                }
              }}
            >
              {activeEntry.availableModels.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
              <option value="__custom__">Custom Model Name</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="model-override">Model Identifier</label>
            <input
              id="model-override"
              className="input"
              value={activeEntry.model}
              onChange={(e) => updateActiveProvider({ model: e.target.value })}
            />
          </div>

          <div className="field">
            <label htmlFor="base-url">API Base URL</label>
            <input
              id="base-url"
              className="input"
              value={activeEntry.baseUrl}
              disabled={activeId === 'builtin'}
              onChange={(e) => updateActiveProvider({ baseUrl: e.target.value })}
            />
          </div>

          {activeId !== 'builtin' && (
            <div className="field">
              <label htmlFor="api-key">API Key (Stored locally in your browser)</label>
              <div style={{ display: 'flex', gap: 6 }}>
                <input
                  id="api-key"
                  type={showKey ? 'text' : 'password'}
                  className="input"
                  value={activeEntry.apiKey}
                  onChange={(e) => updateActiveProvider({ apiKey: e.target.value })}
                  placeholder={activeEntry.requiresKey ? 'Paste your API key...' : 'Optional for local Ollama'}
                />
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => setShowKey((s) => !s)}
                  aria-label={showKey ? 'Hide API key' : 'Show API key'}
                >
                  {showKey ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>
          )}

          <div className="grid-2">
            <div className="field">
              <label htmlFor="temp-range">Temperature ({activeEntry.temperature})</label>
              <input
                id="temp-range"
                type="range"
                min="0"
                max="1.5"
                step="0.1"
                value={activeEntry.temperature}
                onChange={(e) => updateActiveProvider({ temperature: Number(e.target.value) })}
              />
            </div>
            <div className="field">
              <label htmlFor="max-tokens">Max Tokens ({activeEntry.maxTokens})</label>
              <input
                id="max-tokens"
                type="number"
                className="input"
                min={256}
                max={16384}
                step={256}
                value={activeEntry.maxTokens}
                onChange={(e) => updateActiveProvider({ maxTokens: Number(e.target.value) || 2048 })}
              />
            </div>
          </div>

          <button
            type="button"
            className="btn btn-primary"
            onClick={handleTest}
            disabled={testing}
          >
            <Wifi size={15} /> {testing ? 'Testing Connection...' : 'Test Connection'}
          </button>

          {testResult && (
            <div
              className={`status-banner ${testResult.ok ? 'success' : 'error'}`}
              style={{ marginTop: 12, marginBottom: 0 }}
            >
              {testResult.ok ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
              <div>
                <div>{testResult.message}</div>
                <div style={{ fontSize: 11.5, opacity: 0.85 }}>Latency: {testResult.latencyMs} ms</div>
              </div>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card">
            <h3 style={{ marginTop: 0 }}>Export & Import Configuration</h3>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: -4 }}>
              Back up or transfer your Personal AI Twin, Knowledge Base, Preferences, and Provider settings.
            </p>

            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, marginBottom: 14 }}>
              <input
                type="checkbox"
                checked={includeKeysOnExport}
                onChange={(e) => setIncludeKeysOnExport(e.target.checked)}
              />
              Include stored API keys in exported JSON (leave unchecked when sharing)
            </label>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-primary" onClick={handleExport}>
                <Download size={15} /> Export JSON Config
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload size={15} /> Import JSON Config
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                hidden
                onChange={handleImportFile}
              />
            </div>

            {importStatus && (
              <div className="status-banner success" style={{ marginTop: 12, marginBottom: 0 }}>
                {importStatus}
              </div>
            )}
          </div>

          <div className="card">
            <h3 style={{ marginTop: 0 }}>Security & Quick Provider Tips</h3>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: -4 }}>
              API keys and workspace data remain strictly inside your browser’s <code>localStorage</code> and are sent only to the provider you explicitly select.
            </p>
            <ul style={{ margin: '0 0 14px', paddingLeft: 18, fontSize: 12.5, color: 'var(--text-secondary)' }}>
              <li><strong>Google Gemini / OpenRouter / Groq:</strong> Works directly from the browser with HTTPS CORS enabled.</li>
              <li><strong>Local Ollama:</strong> Start Ollama with <code>OLLAMA_ORIGINS="*" ollama serve</code> so browser requests succeed locally.</li>
            </ul>
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => {
                if (!confirmReset) {
                  setConfirmReset(true);
                  return;
                }
                setConfirmReset(false);
                onResetAll();
              }}
            >
              <RotateCcw size={15} />{' '}
              {confirmReset ? 'Click again to confirm reset' : 'Factory Reset All Local Data'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
