import { useState } from 'react';
import { Bot, MessageSquare, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { DEFAULT_TWIN } from '../data/defaults';
import { TwinConfig, TwinFAQ } from '../types/auramind';

interface TwinViewProps {
  twin: TwinConfig;
  onUpdateTwin: (next: TwinConfig) => void;
  onTestInChat: () => void;
}

const AVATAR_CHOICES = ['✨', '🧠', '🤖', '🚀', '🦉', '⚡', '🎓', '💡'];

export function TwinView({ twin, onUpdateTwin, onTestInChat }: TwinViewProps) {
  const [newFaqQuestion, setNewFaqQuestion] = useState('');
  const [newFaqAnswer, setNewFaqAnswer] = useState('');

  const addFaq = () => {
    const q = newFaqQuestion.trim();
    const a = newFaqAnswer.trim();
    if (!q || !a) return;
    const item: TwinFAQ = { id: crypto.randomUUID(), question: q, answer: a };
    onUpdateTwin({ ...twin, faqs: [...twin.faqs, item] });
    setNewFaqQuestion('');
    setNewFaqAnswer('');
  };

  const removeFaq = (id: string) => {
    onUpdateTwin({ ...twin, faqs: twin.faqs.filter((f) => f.id !== id) });
  };

  return (
    <div style={{ maxWidth: 1080, margin: '0 auto' }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Personal AI Twin</h1>
          <p className="page-subtitle">
            Customize your assistant’s name, personality, system prompt, welcome greeting, and FAQs.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className="btn"
            onClick={() => onUpdateTwin(DEFAULT_TWIN)}
          >
            <RotateCcw size={15} /> Reset Defaults
          </button>
          <button type="button" className="btn btn-primary" onClick={onTestInChat}>
            <MessageSquare size={15} /> Test Twin in Chat
          </button>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Bot size={18} /> Identity & Personality
          </h3>

          <div className="field">
            <label htmlFor="twin-name">Assistant Name</label>
            <input
              id="twin-name"
              className="input"
              value={twin.name}
              onChange={(e) => onUpdateTwin({ ...twin, name: e.target.value })}
              placeholder="e.g. Aura, Jarvis, Vidya"
            />
          </div>

          <div className="field">
            <label htmlFor="twin-tagline">Tagline / Role</label>
            <input
              id="twin-tagline"
              className="input"
              value={twin.tagline}
              onChange={(e) => onUpdateTwin({ ...twin, tagline: e.target.value })}
            />
          </div>

          <div className="field">
            <label>Avatar Badge</label>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {AVATAR_CHOICES.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  className={`icon-btn ${twin.avatarEmoji === emoji ? 'active' : ''}`}
                  onClick={() => onUpdateTwin({ ...twin, avatarEmoji: emoji })}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <label htmlFor="twin-style">Communication Style</label>
            <select
              id="twin-style"
              className="select"
              value={twin.communicationStyle}
              onChange={(e) =>
                onUpdateTwin({
                  ...twin,
                  communicationStyle: e.target.value as TwinConfig['communicationStyle'],
                })
              }
            >
              <option value="warm">Warm & Supportive</option>
              <option value="concise">Concise & Direct</option>
              <option value="socratic">Socratic (Guided Learning)</option>
              <option value="executive">Executive Summary</option>
              <option value="playful">Playful & Creative</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="twin-welcome">Welcome Message</label>
            <textarea
              id="twin-welcome"
              className="textarea"
              value={twin.welcomeMessage}
              onChange={(e) => onUpdateTwin({ ...twin, welcomeMessage: e.target.value })}
            />
          </div>

          <div className="field" style={{ marginBottom: 0 }}>
            <label htmlFor="twin-system">Custom System Instructions</label>
            <textarea
              id="twin-system"
              className="textarea"
              style={{ minHeight: 110 }}
              value={twin.systemInstructions}
              onChange={(e) => onUpdateTwin({ ...twin, systemInstructions: e.target.value })}
            />
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card">
            <h3 style={{ marginTop: 0 }}>Live Twin Card Preview</h3>
            <div
              style={{
                padding: 14,
                borderRadius: 12,
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                <span style={{ fontSize: 26 }}>{twin.avatarEmoji}</span>
                <div>
                  <div style={{ fontWeight: 700 }}>{twin.name || 'Aura'}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{twin.tagline}</div>
                </div>
                <span className="badge badge-accent" style={{ marginLeft: 'auto', textTransform: 'capitalize' }}>
                  {twin.communicationStyle}
                </span>
              </div>
              <div style={{ fontSize: 13, color: 'var(--text-secondary)', fontStyle: 'italic' }}>
                “{twin.welcomeMessage}”
              </div>
            </div>
          </div>

          <div className="card">
            <h3 style={{ marginTop: 0 }}>Frequently Asked Questions ({twin.faqs.length})</h3>
            <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: -6 }}>
              Your AI Twin checks these FAQs automatically during conversations.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
              {twin.faqs.map((faq) => (
                <div
                  key={faq.id}
                  style={{
                    padding: 10,
                    borderRadius: 10,
                    background: 'var(--bg-elevated)',
                    border: '1px solid var(--border-subtle)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: 10,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{faq.question}</div>
                    <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 3 }}>
                      {faq.answer}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-sm btn-danger"
                    aria-label={`Delete FAQ ${faq.question}`}
                    onClick={() => removeFaq(faq.id)}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>

            <div className="field">
              <label htmlFor="faq-q">New FAQ Question</label>
              <input
                id="faq-q"
                className="input"
                value={newFaqQuestion}
                onChange={(e) => setNewFaqQuestion(e.target.value)}
                placeholder="e.g. What coding languages do you specialize in?"
              />
            </div>
            <div className="field">
              <label htmlFor="faq-a">New FAQ Answer</label>
              <textarea
                id="faq-a"
                className="textarea"
                style={{ minHeight: 70 }}
                value={newFaqAnswer}
                onChange={(e) => setNewFaqAnswer(e.target.value)}
                placeholder="Provide the canonical response..."
              />
            </div>
            <button type="button" className="btn btn-primary" onClick={addFaq}>
              <Plus size={15} /> Add FAQ
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
