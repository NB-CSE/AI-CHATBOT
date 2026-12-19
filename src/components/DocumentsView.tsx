import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  FileText,
  ListChecks,
  MessageSquarePlus,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  extractKeyInformationLocally,
  generateStudyNotesLocally,
  isSupportedDocument,
  parseUploadedFile,
  summarizeDocumentLocally,
} from '../services/documentService';
import { ComplexityMode, DocumentItem } from '../types/auramind';
import { MarkdownView } from './MarkdownView';

interface DocumentsViewProps {
  documents: DocumentItem[];
  complexity: ComplexityMode;
  onAddDocuments: (docs: DocumentItem[]) => void;
  onDeleteDocument: (id: string) => void;
  onAskInChat: (docIds: string[], starterPrompt: string) => void;
}

export function DocumentsView({
  documents,
  complexity,
  onAddDocuments,
  onDeleteDocument,
  onAskInChat,
}: DocumentsViewProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    documents.length > 0 ? [documents[0].id] : [],
  );
  const [activeDocId, setActiveDocId] = useState<string | null>(documents[0]?.id ?? null);
  const [analysisMarkdown, setAnalysisMarkdown] = useState<string>('');
  const [dragging, setDragging] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const validIds = new Set(documents.map((d) => d.id));
    setSelectedIds((prev) => prev.filter((id) => validIds.has(id)));
    setActiveDocId((prev) => (prev && validIds.has(prev) ? prev : documents[0]?.id ?? null));
  }, [documents]);

  const activeDoc = documents.find((d) => d.id === activeDocId) ?? documents[0] ?? null;

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploadError(null);
    setLoadingFiles(true);

    const parsed: DocumentItem[] = [];
    const rejected: string[] = [];

    for (const file of Array.from(fileList)) {
      if (!isSupportedDocument(file.name)) {
        rejected.push(file.name);
        continue;
      }
      try {
        const doc = await parseUploadedFile(file);
        parsed.push(doc);
      } catch (err) {
        rejected.push(
          `${file.name} (${err instanceof Error ? err.message : 'parse failed'})`,
        );
      }
    }

    if (parsed.length > 0) {
      onAddDocuments(parsed);
      setActiveDocId(parsed[0].id);
      setSelectedIds((prev) => [...new Set([...prev, ...parsed.map((d) => d.id)])]);
    }
    if (rejected.length > 0) {
      setUploadError(
        `Could not process: ${rejected.join(', ')}. Supported formats: PDF, DOCX, TXT, MD, CSV, JSON, and code files.`,
      );
    }
    setLoadingFiles(false);
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const runLocalAction = (action: 'summarize' | 'extract' | 'notes' | 'simplify') => {
    if (!activeDoc) return;
    if (action === 'summarize') {
      setAnalysisMarkdown(`## Summary: ${activeDoc.name}\n${summarizeDocumentLocally(activeDoc, 6)}`);
    } else if (action === 'extract') {
      setAnalysisMarkdown(extractKeyInformationLocally(activeDoc));
    } else if (action === 'notes') {
      setAnalysisMarkdown(generateStudyNotesLocally(activeDoc, complexity));
    } else {
      const snippet = summarizeDocumentLocally(activeDoc, 4);
      setAnalysisMarkdown(
        `## Simple Explanation: ${activeDoc.name}\nHere is the core meaning in everyday words:\n\n${snippet}\n\n> Want deeper Q&A or Hindi/Hinglish explanations? Click **Ask Selected in AI Chat** above.`,
      );
    }
  };

  return (
    <div style={{ maxWidth: 1180, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="page-header" style={{ marginBottom: 4 }}>
        <div>
          <h1 className="page-title">Document Assistant</h1>
          <p className="page-subtitle">
            Upload PDF, DOCX, TXT, MD, CSV, JSON, or code files to summarize, extract insights, generate study notes, or chat across multiple documents.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          disabled={documents.length === 0}
          onClick={() => {
            const targetIds = selectedIds.length > 0 ? selectedIds : activeDoc ? [activeDoc.id] : [];
            if (targetIds.length === 0) return;
            onAskInChat(
              targetIds,
              targetIds.length > 1
                ? 'Compare and summarize the key insights across all attached documents.'
                : `Summarize the attached document and highlight the 5 most important takeaways.`,
            );
          }}
        >
          <MessageSquarePlus size={15} /> Ask Selected ({selectedIds.length || (activeDoc ? 1 : 0)}) in AI Chat
        </button>
      </div>

      <div
        className={`dropzone ${dragging ? 'dragging' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void handleFiles(e.dataTransfer.files);
        }}
      >
        <Upload size={26} style={{ color: 'var(--accent-hover)', marginBottom: 6 }} />
        <div style={{ fontWeight: 600 }}>
          {loadingFiles ? 'Extracting text from uploaded files...' : 'Drag & drop files here, or browse from your device'}
        </div>
        <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', margin: '4px 0 12px' }}>
          Supports PDF, DOCX, TXT, MD, CSV, JSON, JS/TS, Python, HTML, CSS, Java, C++, SQL
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => fileInputRef.current?.click()}
        >
          Choose Files
        </button>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".pdf,.docx,.txt,.md,.csv,.json,.js,.jsx,.ts,.tsx,.py,.java,.cpp,.c,.h,.html,.css,.sql,.xml,.yaml,.yml"
          hidden
          onChange={(e) => {
            void handleFiles(e.target.files);
            e.target.value = '';
          }}
        />
      </div>

      {uploadError && <div className="status-banner error">{uploadError}</div>}

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <h3 style={{ marginTop: 0 }}>Document Library ({documents.length})</h3>
          {documents.length === 0 ? (
            <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>
              No documents uploaded yet. Upload a PDF, DOCX, CSV, JSON, Markdown, or code file above.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {documents.map((doc) => {
                const isActive = activeDoc?.id === doc.id;
                const isChecked = selectedIds.includes(doc.id);
                return (
                  <div
                    key={doc.id}
                    style={{
                      padding: 10,
                      borderRadius: 10,
                      background: isActive ? 'var(--accent-soft)' : 'var(--bg-elevated)',
                      border: `1px solid ${isActive ? 'var(--accent)' : 'var(--border-subtle)'}`,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                    }}
                  >
                    <input
                      type="checkbox"
                      aria-label={`Select ${doc.name} for multi-document chat`}
                      checked={isChecked}
                      onChange={() => toggleSelect(doc.id)}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setActiveDocId(doc.id);
                        setAnalysisMarkdown('');
                      }}
                      style={{
                        flex: 1,
                        textAlign: 'left',
                        background: 'transparent',
                        border: 'none',
                        padding: 0,
                      }}
                    >
                      <div style={{ fontWeight: 600, fontSize: 13.5 }}>{doc.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                        .{doc.ext} · {doc.wordCount} words · {(doc.size / 1024).toFixed(1)} KB
                      </div>
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-danger"
                      aria-label={`Delete ${doc.name}`}
                      onClick={() => {
                        onDeleteDocument(doc.id);
                        setSelectedIds((prev) => prev.filter((x) => x !== doc.id));
                      }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="card">
          <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <FileText size={18} /> {activeDoc ? activeDoc.name : 'Document Inspector'}
          </h3>

          {activeDoc ? (
            <>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
                <button type="button" className="btn btn-sm" onClick={() => runLocalAction('summarize')}>
                  <Sparkles size={13} /> Summarize
                </button>
                <button type="button" className="btn btn-sm" onClick={() => runLocalAction('extract')}>
                  <ListChecks size={13} /> Extract Key Info
                </button>
                <button type="button" className="btn btn-sm" onClick={() => runLocalAction('notes')}>
                  <BookOpen size={13} /> Study Notes
                </button>
                <button type="button" className="btn btn-sm" onClick={() => runLocalAction('simplify')}>
                  Explain Simply
                </button>
              </div>

              {analysisMarkdown && (
                <div
                  style={{
                    padding: 14,
                    borderRadius: 12,
                    background: 'var(--bg-elevated)',
                    border: '1px solid var(--border-subtle)',
                    marginBottom: 14,
                  }}
                >
                  <MarkdownView content={analysisMarkdown} />
                </div>
              )}

              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 6 }}>
                Extracted Text Preview
              </div>
              <pre
                style={{
                  margin: 0,
                  maxHeight: 280,
                  overflowY: 'auto',
                  padding: 12,
                  borderRadius: 10,
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                  whiteSpace: 'pre-wrap',
                  fontFamily: 'var(--font-mono)',
                  fontSize: 12,
                }}
              >
                {activeDoc.textContent.slice(0, 8000)}
              </pre>
            </>
          ) : (
            <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>
              Select or upload a document to inspect its extracted content and generate notes.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
