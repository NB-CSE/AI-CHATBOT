import { useMemo, useState } from 'react';
import { BookOpen, Edit3, Plus, Search, Sparkles, Trash2 } from 'lucide-react';
import { retrieveKnowledgeMatches } from '../services/knowledgeService';
import { KnowledgeEntry } from '../types/auramind';

interface KnowledgeBaseViewProps {
  entries: KnowledgeEntry[];
  onSaveEntries: (next: KnowledgeEntry[]) => void;
}

export function KnowledgeBaseView({ entries, onSaveEntries }: KnowledgeBaseViewProps) {
  const [search, setSearch] = useState('');
  const [testQuery, setTestQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [topic, setTopic] = useState('');
  const [question, setQuestion] = useState('');
  const [keywordsText, setKeywordsText] = useState('');
  const [response, setResponse] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter(
      (e) =>
        e.topic.toLowerCase().includes(q) ||
        e.question.toLowerCase().includes(q) ||
        e.response.toLowerCase().includes(q) ||
        e.keywords.some((k) => k.toLowerCase().includes(q)),
    );
  }, [entries, search]);

  const retrievalPreview = useMemo(
    () => retrieveKnowledgeMatches(testQuery, entries, 3),
    [testQuery, entries],
  );

  const resetForm = () => {
    setEditingId(null);
    setTopic('');
    setQuestion('');
    setKeywordsText('');
    setResponse('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim() || !question.trim() || !response.trim()) return;
    const keywords = keywordsText
      .split(',')
      .map((k) => k.trim())
      .filter(Boolean);

    if (editingId) {
      onSaveEntries(
        entries.map((entry) =>
          entry.id === editingId
            ? {
                ...entry,
                topic: topic.trim(),
                question: question.trim(),
                keywords,
                response: response.trim(),
                updatedAt: Date.now(),
              }
            : entry,
        ),
      );
    } else {
      const next: KnowledgeEntry = {
        id: crypto.randomUUID(),
        topic: topic.trim(),
        question: question.trim(),
        keywords,
        response: response.trim(),
        updatedAt: Date.now(),
      };
      onSaveEntries([next, ...entries]);
    }
    resetForm();
  };

  const startEdit = (entry: KnowledgeEntry) => {
    setEditingId(entry.id);
    setTopic(entry.topic);
    setQuestion(entry.question);
    setKeywordsText(entry.keywords.join(', '));
    setResponse(entry.response);
  };

  const deleteEntry = (id: string) => {
    onSaveEntries(entries.filter((e) => e.id !== id));
    if (editingId === id) resetForm();
  };

  return (
    <div style={{ maxWidth: 1120, margin: '0 auto' }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Knowledge Base</h1>
          <p className="page-subtitle">
            Store topics, questions, keywords, and curated responses retrieved automatically in AI Chat.
          </p>
        </div>
        <span className="badge badge-accent">
          <BookOpen size={13} /> {entries.length} Entries Active
        </span>
      </div>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <h3 style={{ marginTop: 0 }}>
            {editingId ? 'Edit Knowledge Entry' : 'Add Knowledge Entry'}
          </h3>
          <form onSubmit={handleSubmit}>
            <div className="field">
              <label htmlFor="kb-topic">Topic</label>
              <input
                id="kb-topic"
                className="input"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g. Exam Preparation Policy"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="kb-question">Canonical Question</label>
              <input
                id="kb-question"
                className="input"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="e.g. How should I revise DSA before interviews?"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="kb-keywords">Keywords (comma-separated)</label>
              <input
                id="kb-keywords"
                className="input"
                value={keywordsText}
                onChange={(e) => setKeywordsText(e.target.value)}
                placeholder="dsa, interview, coding, revision"
              />
            </div>

            <div className="field">
              <label htmlFor="kb-response">Authoritative Response</label>
              <textarea
                id="kb-response"
                className="textarea"
                style={{ minHeight: 110 }}
                value={response}
                onChange={(e) => setResponse(e.target.value)}
                placeholder="Write the personalized facts or answer AuraMind should prioritize..."
                required
              />
            </div>

            <div style={{ display: 'flex', gap: 8 }}>
              <button type="submit" className="btn btn-primary">
                <Plus size={15} /> {editingId ? 'Save Changes' : 'Add Entry'}
              </button>
              {editingId && (
                <button type="button" className="btn" onClick={resetForm}>
                  Cancel Edit
                </button>
              )}
            </div>
          </form>

          <hr style={{ border: 'none', borderTop: '1px solid var(--border-subtle)', margin: '18px 0' }} />

          <h4 style={{ margin: '0 0 8px', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Sparkles size={15} /> Test Retrieval Simulator
          </h4>
          <input
            className="input"
            value={testQuery}
            onChange={(e) => setTestQuery(e.target.value)}
            placeholder="Type a sample user question to preview KB matches..."
          />
          {testQuery.trim() && (
            <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
              {retrievalPreview.matches.length === 0 ? (
                <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                  No strong KB match found for this query.
                </span>
              ) : (
                retrievalPreview.matches.map((m) => (
                  <div
                    key={m.entryId}
                    style={{
                      padding: 8,
                      borderRadius: 8,
                      background: 'var(--accent-soft)',
                      fontSize: 12.5,
                    }}
                  >
                    <strong>{m.topic}</strong> (score {m.score}) — {m.question}
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 14 }}>
            <h3 style={{ margin: 0 }}>Stored Knowledge ({filtered.length})</h3>
            <div style={{ position: 'relative', flex: 1, maxWidth: 240 }}>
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
                className="input"
                style={{ paddingLeft: 30 }}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter entries..."
              />
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {filtered.map((entry) => (
              <div
                key={entry.id}
                style={{
                  padding: 12,
                  borderRadius: 12,
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'flex-start' }}>
                  <div>
                    <span className="badge badge-accent">{entry.topic}</span>
                    <div style={{ fontWeight: 600, marginTop: 6 }}>{entry.question}</div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => startEdit(entry)}
                      aria-label={`Edit ${entry.topic}`}
                    >
                      <Edit3 size={13} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-danger"
                      onClick={() => deleteEntry(entry.id)}
                      aria-label={`Delete ${entry.topic}`}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
                <p style={{ margin: '8px 0', fontSize: 13, color: 'var(--text-secondary)' }}>
                  {entry.response}
                </p>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {entry.keywords.map((kw) => (
                    <span key={kw} className="badge">
                      #{kw}
                    </span>
                  ))}
                </div>
              </div>
            ))}
            {filtered.length === 0 && (
              <div style={{ color: 'var(--text-muted)', fontSize: 13, textAlign: 'center', padding: 20 }}>
                No Knowledge Base entries match your filter.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
