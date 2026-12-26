import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Download,
  ExternalLink,
  FileArchive,
  Play,
  Sparkles,
  Terminal,
  Wand2,
} from 'lucide-react';
import { generateCodeLocally, streamAuraMindResponse } from '../services/aiService';
import {
  CodeProject,
  ComplexityMode,
  KnowledgeEntry,
  LanguageMode,
  PersonalityMode,
  ProviderSettings,
  TwinConfig,
} from '../types/auramind';
import { MarkdownView } from './MarkdownView';

interface CodeStudioViewProps {
  project: CodeProject;
  providerSettings: ProviderSettings;
  twin: TwinConfig;
  knowledgeBase: KnowledgeEntry[];
  language: LanguageMode;
  complexity: ComplexityMode;
  personality: PersonalityMode;
  onUpdateProject: (next: CodeProject) => void;
}

type CodeTab = 'html' | 'css' | 'js';

export function CodeStudioView({
  project,
  providerSettings,
  twin,
  knowledgeBase,
  language,
  complexity,
  personality,
  onUpdateProject,
}: CodeStudioViewProps) {
  const [activeTab, setActiveTab] = useState<CodeTab>('html');
  const [aiPrompt, setAiPrompt] = useState('');
  const [explanation, setExplanation] = useState('');
  const [consoleLogs, setConsoleLogs] = useState<string[]>([]);
  const [runCounter, setRunCounter] = useState(0);
  const [aiBusy, setAiBusy] = useState(false);

  // Static JS syntax check without executing user JS in parent context
  const syntaxError = useMemo(() => {
    if (!project.js.trim()) return null;
    try {
      new Function(project.js);
      return null;
    } catch (err) {
      return err instanceof Error ? err.message : 'JavaScript syntax error detected.';
    }
  }, [project.js]);

  useEffect(() => {
    const handler = (event: MessageEvent) => {
      if (event.data && event.data.__auramind_console) {
        const { level, message } = event.data as { level: string; message: string };
        setConsoleLogs((prev) => [...prev.slice(-40), `[${level}] ${message}`]);
      }
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, []);

  const srcDoc = useMemo(() => {
    const safeJs = project.js.replace(/<\/script>/gi, '<\\/script>');
    return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <style>${project.css}</style>
</head>
<body>
  ${project.html}
  <script>
    (function() {
      const send = (level, args) => {
        try {
          parent.postMessage({
            __auramind_console: true,
            level,
            message: Array.from(args).map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' ')
          }, '*');
        } catch {}
      };
      const origLog = console.log;
      console.log = function() { send('log', arguments); origLog.apply(console, arguments); };
      console.info = function() { send('info', arguments); };
      console.warn = function() { send('warn', arguments); };
      console.error = function() { send('error', arguments); };
      window.addEventListener('error', function(e) {
        send('runtime-error', [e.message + ' (line ' + e.lineno + ')']);
      });
    })();
  </script>
  <script>${safeJs}</script>
</body>
</html>`;
  }, [project.html, project.css, project.js, runCounter]);

  const handleGenerateCode = async () => {
    const prompt = aiPrompt.trim();
    if (!prompt) return;
    setAiBusy(true);
    setExplanation('');

    const activeProvider = providerSettings.providers[providerSettings.activeProvider];
    if (activeProvider.id === 'builtin') {
      const generated = generateCodeLocally(prompt);
      onUpdateProject({
        ...project,
        name: generated.name,
        html: generated.html,
        css: generated.css,
        js: generated.js,
        updatedAt: Date.now(),
      });
      setExplanation(`Generated **${generated.name}** locally. Edit any tab or inspect the live preview!`);
      setAiBusy(false);
      return;
    }

    try {
      const instruction = `Generate a compact HTML, CSS, and JavaScript widget for: "${prompt}". Reply strictly using three fenced code blocks labeled html, css, and js.`;
      const res = await streamAuraMindResponse({
        prompt: instruction,
        history: [],
        providerSettings,
        twin,
        knowledgeBase,
        attachedDocs: [],
        language,
        complexity,
        personality,
        onToken: () => {},
      });

      const htmlMatch = res.content.match(/```html\s*([\s\S]*?)```/i);
      const cssMatch = res.content.match(/```css\s*([\s\S]*?)```/i);
      const jsMatch = res.content.match(/```(?:js|javascript)\s*([\s\S]*?)```/i);

      if (htmlMatch || cssMatch || jsMatch) {
        onUpdateProject({
          ...project,
          name: prompt.slice(0, 36),
          html: htmlMatch?.[1]?.trim() ?? project.html,
          css: cssMatch?.[1]?.trim() ?? project.css,
          js: jsMatch?.[1]?.trim() ?? project.js,
          updatedAt: Date.now(),
        });
        setExplanation(`Generated code with ${res.modelUsed}.`);
      } else {
        setExplanation(res.content);
      }
    } catch (err) {
      setExplanation(
        `AI code generation error: ${err instanceof Error ? err.message : 'Unknown error'}`,
      );
    } finally {
      setAiBusy(false);
    }
  };

  const handleExplainCode = async () => {
    setAiBusy(true);
    const activeProvider = providerSettings.providers[providerSettings.activeProvider];

    if (activeProvider.id === 'builtin') {
      const jsLines = project.js.split(/\r?\n/).filter((l) => l.trim());
      const lineNotes = jsLines
        .slice(0, 12)
        .map((line, i) => `- **Line ${i + 1}:** \`${line.trim()}\` — ${describeJsLine(line)}`)
        .join('\n');

      const diag = syntaxError
        ? `\n\n### Detected JavaScript Error\n- **Issue:** \`${syntaxError}\`\n- **Fix Tip:** Check for missing brackets, unclosed quotes, or trailing commas near the reported token.`
        : '\n\n### Diagnostics\n- No JavaScript syntax errors detected.';

      setExplanation(
        `### Line-by-Line Code Explanation (${project.name})\n- **HTML:** ${project.html.split(/\r?\n/).length} lines defining DOM structure\n- **CSS:** ${project.css.split(/\r?\n/).length} lines styling layout and visual polish\n\n#### JavaScript Breakdown\n${lineNotes || '- (Empty JS)'}${diag}`,
      );
      setAiBusy(false);
      return;
    }

    try {
      const prompt = `Explain this HTML/CSS/JS project line by line (${complexity} level)${syntaxError ? ` and explain how to fix this error: ${syntaxError}` : ''}:\n\nHTML:\n\`\`\`html\n${project.html}\n\`\`\`\nCSS:\n\`\`\`css\n${project.css}\n\`\`\`\nJS:\n\`\`\`js\n${project.js}\n\`\`\``;
      const res = await streamAuraMindResponse({
        prompt,
        history: [],
        providerSettings,
        twin,
        knowledgeBase,
        attachedDocs: [],
        language,
        complexity,
        personality,
        onToken: setExplanation,
      });
      setExplanation(res.content);
    } catch (err) {
      setExplanation(err instanceof Error ? err.message : 'Failed to explain code.');
    } finally {
      setAiBusy(false);
    }
  };

  const openPreviewInNewTab = () => {
    const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${project.name}</title>
  <style>\n${project.css}\n  </style>
</head>
<body>
${project.html}
  <script>\n${project.js.replace(/<\/script>/gi, '<\\/script>')}\n  </script>
</body>
</html>`;
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank', 'noopener,noreferrer');
    window.setTimeout(() => URL.revokeObjectURL(url), 10000);
  };

  const downloadHtmlBundle = () => {
    const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${project.name}</title>
  <style>\n${project.css}\n  </style>
</head>
<body>
${project.html}
  <script>\n${project.js}\n  </script>
</body>
</html>`;
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'auramind-project'}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadZipBundle = async () => {
    const { default: JSZip } = await import('jszip');
    const zip = new JSZip();
    zip.file(
      'index.html',
      `<!doctype html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8" />\n  <title>${project.name}</title>\n  <link rel="stylesheet" href="styles.css" />\n</head>\n<body>\n${project.html}\n  <script src="script.js"></script>\n</body>\n</html>`,
    );
    zip.file('styles.css', project.css);
    zip.file('script.js', project.js);
    zip.file('README.md', `# ${project.name}\n\nExported from AuraMind Live Canvas & Code Studio.\n`);

    const blob = await zip.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'auramind-project'}.zip`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ maxWidth: 1260, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">Live Canvas & Code Studio</h1>
          <p className="page-subtitle">
            Edit HTML, CSS, and JavaScript with instant live preview, error diagnosis, AI generation, and downloadable project files.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn" onClick={() => setRunCounter((c) => c + 1)}>
            <Play size={14} /> Run Preview
          </button>
          <button type="button" className="btn" onClick={openPreviewInNewTab}>
            <ExternalLink size={14} /> Popout Tab
          </button>
          <button type="button" className="btn" onClick={handleExplainCode} disabled={aiBusy}>
            <Sparkles size={14} /> Explain Code
          </button>
          <button type="button" className="btn" onClick={downloadHtmlBundle}>
            <Download size={14} /> Download HTML
          </button>
          <button type="button" className="btn btn-primary" onClick={() => void downloadZipBundle()}>
            <FileArchive size={14} /> Download ZIP
          </button>
        </div>
      </div>

      <div className="card" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleGenerateCode();
          }}
          style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}
        >
          <input
            className="input"
            style={{ flex: 1, minWidth: 220 }}
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            placeholder="Describe a UI widget to generate with AI (e.g., Pomodoro timer, calculator, todo list)..."
          />
          <button
            type="submit"
            className="btn btn-primary"
            disabled={aiBusy || !aiPrompt.trim()}
          >
            <Wand2 size={15} /> {aiBusy ? 'Working...' : 'Generate with AI'}
          </button>
        </form>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
          <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>Quick Templates:</span>
          {[
            { label: 'Calculator', prompt: 'calculator app' },
            { label: 'Pomodoro Timer', prompt: 'pomodoro timer' },
            { label: 'Todo List', prompt: 'todo task list' },
            { label: 'Neon Snake Game', prompt: 'snake game' },
            { label: 'Glass Clock', prompt: 'glass clock card' },
          ].map((tpl) => (
            <button
              key={tpl.label}
              type="button"
              className="smart-chip"
              onClick={() => {
                const generated = generateCodeLocally(tpl.prompt);
                setConsoleLogs([]);
                onUpdateProject({
                  ...project,
                  name: generated.name,
                  html: generated.html,
                  css: generated.css,
                  js: generated.js,
                  updatedAt: Date.now(),
                });
                setRunCounter((c) => c + 1);
              }}
            >
              {tpl.label}
            </button>
          ))}
        </div>
      </div>

      {syntaxError && (
        <div className="status-banner error" style={{ marginBottom: 0 }}>
          <AlertTriangle size={16} />
          <span>
            <strong>JavaScript Syntax Issue:</strong> {syntaxError}
          </span>
        </div>
      )}

      <div className="code-studio-grid">
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <div style={{ display: 'flex', gap: 6 }}>
              {(['html', 'css', 'js'] as CodeTab[]).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  className={`btn btn-sm ${activeTab === tab ? 'btn-primary' : ''}`}
                  onClick={() => setActiveTab(tab)}
                >
                  {tab.toUpperCase()}
                </button>
              ))}
            </div>
            <input
              aria-label="Project name"
              className="input"
              style={{ maxWidth: 220, padding: '5px 10px', fontSize: 12.5 }}
              value={project.name}
              onChange={(e) => onUpdateProject({ ...project, name: e.target.value })}
            />
          </div>

          <textarea
            aria-label={`${activeTab.toUpperCase()} code editor`}
            className="code-editor-area"
            value={project[activeTab]}
            onChange={(e) =>
              onUpdateProject({
                ...project,
                [activeTab]: e.target.value,
                updatedAt: Date.now(),
              })
            }
            spellCheck={false}
          />
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <span style={{ fontWeight: 700, fontSize: 14 }}>Live Sandbox Preview</span>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setConsoleLogs([])}
            >
              Clear Console
            </button>
          </div>
          <iframe
            key={runCounter}
            title="AuraMind Live Code Preview"
            className="preview-iframe"
            sandbox="allow-scripts"
            srcDoc={srcDoc}
          />
          <div className="console-panel">
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4, color: '#94a3b8' }}>
              <Terminal size={12} /> Console Output ({consoleLogs.length})
            </div>
            {consoleLogs.length === 0 ? (
              <div style={{ color: '#64748b' }}>Interact with the preview to see console logs or errors.</div>
            ) : (
              consoleLogs.map((log, idx) => <div key={idx}>{log}</div>)
            )}
          </div>
        </div>
      </div>

      {explanation && (
        <div className="card">
          <MarkdownView content={explanation} />
        </div>
      )}
    </div>
  );
}

function describeJsLine(line: string): string {
  const t = line.trim();
  if (t.startsWith('let ') || t.startsWith('const ') || t.startsWith('var ')) {
    return 'Declares a variable or DOM reference';
  }
  if (t.includes('addEventListener')) return 'Registers an interactive DOM event listener';
  if (t.includes('document.getElementById') || t.includes('querySelector')) {
    return 'Selects an element from the HTML document';
  }
  if (t.includes('console.log')) return 'Prints diagnostic state to the preview console';
  if (t.startsWith('function ') || t.includes('=>')) return 'Defines or invokes a callback function';
  return 'Updates application state or UI';
}
