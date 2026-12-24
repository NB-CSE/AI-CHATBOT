import DOMPurify from 'dompurify';
import {
  BarChart3,
  Bug,
  Download,
  GitFork,
  HelpCircle,
  Image as ImageIcon,
  Network,
  Palette,
  RefreshCw,
  Sparkles,
  Swords,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  ArenaSpec,
  BugHuntChallengeSpec,
  ChartSpec,
  downloadSvgAsPng,
  GenerativeArtSpec,
  MindMapSpec,
  renderArtSvgMarkup,
  StoryTurnSpec,
} from '../services/creativeService';

export interface ParsedArtifacts {
  cleanMarkdown: string;
  mindMap?: MindMapSpec;
  art?: GenerativeArtSpec;
  story?: StoryTurnSpec;
  arena?: ArenaSpec;
  chart?: ChartSpec;
  game?: BugHuntChallengeSpec;
}

export function extractCreativeArtifacts(markdown: string): ParsedArtifacts {
  const result: ParsedArtifacts = { cleanMarkdown: markdown };
  const regex = /```auramind-(mindmap|art|story|arena|chart|game)\s*\n([\s\S]*?)```/g;

  result.cleanMarkdown = markdown
    .replace(regex, (_full, kind: string, rawJson: string) => {
      try {
        const parsed = JSON.parse(rawJson.trim()) as unknown;
        if (kind === 'mindmap') result.mindMap = parsed as MindMapSpec;
        else if (kind === 'art') result.art = parsed as GenerativeArtSpec;
        else if (kind === 'story') result.story = parsed as StoryTurnSpec;
        else if (kind === 'arena') result.arena = parsed as ArenaSpec;
        else if (kind === 'chart') result.chart = parsed as ChartSpec;
        else if (kind === 'game') result.game = parsed as BugHuntChallengeSpec;
      } catch {
        // Leave partial block untouched while still streaming
        return _full;
      }
      return '';
    })
    .trim();

  return result;
}

export function formatStreamingWithArtifacts(streamingMarkdown: string): string {
  return streamingMarkdown.replace(
    /```auramind-(mindmap|art|story|arena|chart|game)[\s\S]*$/g,
    '\n_✨ Synthesizing interactive creative card..._',
  );
}

function trimSvgLabel(text: string, maxLen: number): string {
  return text.length > maxLen ? `${text.slice(0, maxLen - 1)}…` : text;
}

function downloadSvgString(svg: string, filename: string) {
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filename}.svg`;
  a.click();
  URL.revokeObjectURL(url);
}

interface ChatArtifactCardsProps {
  artifacts: ParsedArtifacts;
  disabled?: boolean;
  onSendPrompt: (prompt: string) => void;
  onRemixInCreativeLab?: (art: GenerativeArtSpec) => void;
}

function MindMapArtifactCard({
  spec,
  disabled,
  onSendPrompt,
}: {
  spec: MindMapSpec;
  disabled?: boolean;
  onSendPrompt: (prompt: string) => void;
}) {
  const branches = spec.branches.slice(0, 6);
  const cx = 340;
  const cy = 195;
  const rx = 200;
  const ry = 135;

  const nodes = branches.map((b, i) => {
    const angle = (i / Math.max(branches.length, 1)) * Math.PI * 2 - Math.PI / 2;
    const x = cx + Math.cos(angle) * rx;
    const y = cy + Math.sin(angle) * ry;
    return { ...b, x, y };
  });

  const exportMindMapSvg = () => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 390" width="680" height="390">
      <rect width="680" height="390" fill="#0b0c0f" />
      ${nodes
        .map(
          (n) =>
            `<path d="M ${cx} ${cy} Q ${(cx + n.x) / 2} ${cy} ${n.x.toFixed(1)} ${n.y.toFixed(1)}" stroke="${n.color}" stroke-width="2" fill="none" opacity="0.65" />
             <rect x="${(n.x - 74).toFixed(1)}" y="${(n.y - 18).toFixed(1)}" width="148" height="36" rx="10" fill="#171921" stroke="${n.color}" />
             <text x="${n.x.toFixed(1)}" y="${(n.y + 4).toFixed(1)}" text-anchor="middle" fill="#f3f4f6" font-family="Inter, sans-serif" font-size="12" font-weight="600">${n.title.replace(/[<>&]/g, '')}</text>`,
        )
        .join('')}
      <rect x="${cx - 88}" y="${cy - 24}" width="176" height="48" rx="14" fill="#f59e0b" />
      <text x="${cx}" y="${cy + 5}" text-anchor="middle" fill="#09090b" font-family="Inter, sans-serif" font-size="13" font-weight="800">${spec.center.slice(0, 22).replace(/[<>&]/g, '')}</text>
    </svg>`;
    downloadSvgString(svg, `mindmap-${spec.center.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`);
  };

  return (
    <div className="artifact-card">
      <div className="artifact-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Network size={16} color="var(--accent-text)" />
          <div>
            <div style={{ fontWeight: 700, fontSize: 13.5 }}>{spec.center}</div>
            <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
              {spec.subtitle} · Click any branch to explore deeper
            </div>
          </div>
        </div>
        <button type="button" className="btn btn-sm" onClick={exportMindMapSvg}>
          <Download size={12} /> SVG
        </button>
      </div>

      <div className="mindmap-svg-wrap">
        <svg viewBox="0 0 680 390" className="mindmap-svg" role="img" aria-label={`Mind map for ${spec.center}`}>
          {nodes.map((n, i) => (
            <path
              key={i}
              d={`M ${cx} ${cy} Q ${(cx + n.x) / 2} ${cy} ${n.x.toFixed(1)} ${n.y.toFixed(1)}`}
              stroke={n.color}
              strokeOpacity="0.55"
              strokeWidth="2.2"
              fill="none"
            />
          ))}

          <g transform={`translate(${cx}, ${cy})`}>
            <title>{spec.center}</title>
            <rect x="-98" y="-23" width="196" height="46" rx="14" fill="var(--accent)" />
            <text
              x="0"
              y="5"
              textAnchor="middle"
              fill="#09090b"
              fontSize="13"
              fontWeight="800"
            >
              {trimSvgLabel(spec.center, 22)}
            </text>
          </g>

          {nodes.map((n, i) => (
            <g
              key={i}
              transform={`translate(${n.x.toFixed(1)}, ${n.y.toFixed(1)})`}
              style={{ cursor: disabled ? 'default' : 'pointer' }}
              onClick={() => {
                if (!disabled) {
                  onSendPrompt(`Explain "${n.title}" cleanly in the context of ${spec.center}`);
                }
              }}
            >
              <title>{n.title}</title>
              <rect
                x="-82"
                y="-19"
                width="164"
                height="38"
                rx="10"
                fill="var(--bg-elevated)"
                stroke={n.color}
                strokeWidth="1.5"
              />
              <text
                x="0"
                y="4"
                textAnchor="middle"
                fill="var(--text-primary)"
                fontSize="12"
                fontWeight="600"
              >
                {trimSvgLabel(n.title, 20)}
              </text>
            </g>
          ))}
        </svg>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
        {branches.map((b) =>
          b.children.map((child) => (
            <button
              key={`${b.title}-${child}`}
              type="button"
              disabled={disabled}
              className="smart-chip"
              style={{ borderColor: b.color }}
              onClick={() => onSendPrompt(`Explain "${child}" (${b.title}) in ${spec.center}`)}
            >
              {child}
            </button>
          )),
        )}
      </div>
    </div>
  );
}

function GenerativeArtArtifactCard({
  initialSpec,
  onRemixInCreativeLab,
}: {
  initialSpec: GenerativeArtSpec;
  onRemixInCreativeLab?: (art: GenerativeArtSpec) => void;
}) {
  const [spec, setSpec] = useState<GenerativeArtSpec>(initialSpec);
  const safeSvg = useMemo(
    () =>
      DOMPurify.sanitize(renderArtSvgMarkup(spec), {
        USE_PROFILES: { svg: true, svgFilters: true },
      }),
    [spec],
  );

  return (
    <div className="artifact-card">
      <div className="artifact-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Palette size={16} color="var(--accent-text)" />
          <div>
            <div style={{ fontWeight: 700, fontSize: 13.5 }}>Generative Vector Art</div>
            <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
              Style: {spec.style} · {spec.paletteId}
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setSpec((s) => ({ ...s, seed: s.seed + 137 }))}
          >
            <RefreshCw size={12} /> Seed
          </button>
          {onRemixInCreativeLab && (
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => onRemixInCreativeLab(spec)}
            >
              <Sparkles size={12} /> Remix
            </button>
          )}
          <button
            type="button"
            className="btn btn-sm"
            onClick={() =>
              downloadSvgString(
                safeSvg,
                `auramind-art-${spec.style}-${spec.seed}`,
              )
            }
          >
            <Download size={12} /> SVG
          </button>
          <button
            type="button"
            className="btn btn-sm btn-primary"
            onClick={() =>
              downloadSvgAsPng(
                safeSvg,
                `auramind-art-${spec.style}-${spec.seed}`,
              )
            }
          >
            <ImageIcon size={12} /> PNG
          </button>
        </div>
      </div>

      <div
        className="art-svg-frame"
        dangerouslySetInnerHTML={{ __html: safeSvg }}
      />
    </div>
  );
}

function ChartArtifactCard({ spec }: { spec: ChartSpec }) {
  const [viewMode, setViewMode] = useState<'bar' | 'line' | 'donut'>(spec.defaultMode);
  const maxVal = Math.max(...spec.points.map((p) => p.value), 1);
  const total = spec.points.reduce((acc, p) => acc + p.value, 0) || 1;

  const w = 560;
  const h = 230;
  const padX = 48;
  const barSlot = (w - padX * 2) / Math.max(spec.points.length, 1);

  return (
    <div className="artifact-card">
      <div className="artifact-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <BarChart3 size={16} color="var(--accent-text)" />
          <div>
            <div style={{ fontWeight: 700, fontSize: 13.5 }}>{spec.title}</div>
            <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{spec.subtitle}</div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 4 }}>
          {(['bar', 'line', 'donut'] as const).map((m) => (
            <button
              key={m}
              type="button"
              className={`btn btn-sm ${viewMode === m ? 'btn-primary' : ''}`}
              onClick={() => setViewMode(m)}
            >
              {m === 'bar' ? 'Bar' : m === 'line' ? 'Trend' : 'Donut'}
            </button>
          ))}
        </div>
      </div>

      <div className="mindmap-svg-wrap">
        {viewMode === 'donut' ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 20, flexWrap: 'wrap', padding: '12px 6px' }}>
            <svg width="170" height="170" viewBox="0 0 170 170" role="img" aria-label={`Donut chart for ${spec.title}`}>
              {(() => {
                const r = 62;
                const circ = 2 * Math.PI * r;
                let offset = 0;
                return spec.points.map((pt, i) => {
                  const seg = (pt.value / total) * circ;
                  const el = (
                    <circle
                      key={i}
                      cx="85"
                      cy="85"
                      r={r}
                      fill="transparent"
                      stroke={pt.color}
                      strokeWidth="22"
                      strokeDasharray={`${seg} ${circ - seg}`}
                      strokeDashoffset={-offset}
                      transform="rotate(-90 85 85)"
                    />
                  );
                  offset += seg;
                  return el;
                });
              })()}
              <text x="85" y="82" textAnchor="middle" fill="var(--text-primary)" fontSize="15" fontWeight="800">
                {Math.round(total)}
              </text>
              <text x="85" y="100" textAnchor="middle" fill="var(--text-muted)" fontSize="11">
                Total
              </text>
            </svg>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {spec.points.map((pt, idx) => (
                <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5 }}>
                  <span style={{ width: 10, height: 10, borderRadius: 99, background: pt.color }} />
                  <span style={{ color: 'var(--text-secondary)' }}>{pt.label}:</span>
                  <strong>{pt.value}</strong>
                  <span style={{ color: 'var(--text-muted)' }}>
                    ({Math.round((pt.value / total) * 100)}%)
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <svg viewBox={`0 0 ${w} ${h}`} className="mindmap-svg" role="img" aria-label={`Chart for ${spec.title}`}>
            <line x1={padX} y1={h - 36} x2={w - padX} y2={h - 36} stroke="var(--border-strong)" strokeWidth="1" />
            {viewMode === 'bar' ? (
              spec.points.map((pt, idx) => {
                const bw = Math.min(44, barSlot * 0.62);
                const bh = Math.max(6, (pt.value / maxVal) * (h - 76));
                const x = padX + idx * barSlot + (barSlot - bw) / 2;
                const y = h - 36 - bh;
                return (
                  <g key={idx}>
                    <rect x={x} y={y} width={bw} height={bh} rx="6" fill={pt.color} opacity="0.88" />
                    <text x={x + bw / 2} y={y - 6} textAnchor="middle" fill="var(--text-primary)" fontSize="11" fontWeight="700">
                      {pt.value}
                    </text>
                    <text x={x + bw / 2} y={h - 16} textAnchor="middle" fill="var(--text-secondary)" fontSize="11">
                      {trimSvgLabel(pt.label, 11)}
                    </text>
                  </g>
                );
              })
            ) : (
              (() => {
                const coords = spec.points.map((pt, idx) => ({
                  pt,
                  x: padX + idx * barSlot + barSlot / 2,
                  y: h - 36 - (pt.value / maxVal) * (h - 76),
                }));
                const polyPts = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
                const areaPts = `${coords[0].x},${h - 36} ${polyPts} ${coords[coords.length - 1].x},${h - 36}`;
                return (
                  <>
                    <polygon points={areaPts} fill="var(--accent-soft)" />
                    <polyline points={polyPts} fill="none" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                    {coords.map((c, idx) => (
                      <g key={idx}>
                        <circle cx={c.x} cy={c.y} r="5" fill={c.pt.color} stroke="#0b0c0f" strokeWidth="2" />
                        <text x={c.x} y={c.y - 10} textAnchor="middle" fill="var(--text-primary)" fontSize="11" fontWeight="700">
                          {c.pt.value}
                        </text>
                        <text x={c.x} y={h - 16} textAnchor="middle" fill="var(--text-secondary)" fontSize="11">
                          {trimSvgLabel(c.pt.label, 11)}
                        </text>
                      </g>
                    ))}
                  </>
                );
              })()
            )}
          </svg>
        )}
      </div>
    </div>
  );
}

function BugHuntGameCard({
  spec,
  disabled,
  onSendPrompt,
}: {
  spec: BugHuntChallengeSpec;
  disabled?: boolean;
  onSendPrompt: (prompt: string) => void;
}) {
  const [pickedLine, setPickedLine] = useState<number | null>(null);
  const [showHint, setShowHint] = useState(false);

  const solved = pickedLine === spec.bugLineIndex;

  return (
    <div className="artifact-card">
      <div className="artifact-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Bug size={16} color="var(--accent-text)" />
          <div>
            <div style={{ fontWeight: 700, fontSize: 13.5 }}>Code Bug Hunter: {spec.title}</div>
            <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
              {spec.language} · Click the line containing the bug
            </div>
          </div>
        </div>
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => setShowHint((h) => !h)}
        >
          <HelpCircle size={12} /> {showHint ? 'Hide Hint' : 'Hint'}
        </button>
      </div>

      {showHint && (
        <div className="status-banner success" style={{ marginBottom: 10 }}>
          <strong>Hint:</strong> {spec.hint}
        </div>
      )}

      <div className="bug-hunt-code">
        {spec.lines.map((lineText, idx) => {
          const isBug = idx === spec.bugLineIndex;
          const isPicked = pickedLine === idx;
          let cls = 'bug-hunt-line';
          if (pickedLine !== null && isBug) cls += ' correct';
          else if (isPicked && !isBug) cls += ' wrong';

          return (
            <button
              key={idx}
              type="button"
              disabled={pickedLine !== null}
              className={cls}
              onClick={() => setPickedLine(idx)}
            >
              <span className="bug-line-num">{idx + 1}</span>
              <code>{lineText || ' '}</code>
            </button>
          );
        })}
      </div>

      {pickedLine !== null && (
        <div
          className={`status-banner ${solved ? 'success' : 'error'}`}
          style={{ marginTop: 10, marginBottom: 0, flexDirection: 'column', alignItems: 'flex-start' }}
        >
          <div>
            <strong>{solved ? 'Sharp eyes — Bug Caught!' : `Close! Bug was on Line ${spec.bugLineIndex + 1}:`}</strong>{' '}
            {spec.explanation}
          </div>
          <button
            type="button"
            disabled={disabled}
            className="btn btn-sm btn-primary"
            style={{ marginTop: 6 }}
            onClick={() => onSendPrompt(`/game ${spec.roundIndex + 1}`)}
          >
            Next Challenge →
          </button>
        </div>
      )}
    </div>
  );
}

export function ChatArtifactCards({
  artifacts,
  disabled,
  onSendPrompt,
  onRemixInCreativeLab,
}: ChatArtifactCardsProps) {
  const { mindMap, art, story, arena, chart, game } = artifacts;
  if (!mindMap && !art && !story && !arena && !chart && !game) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 10 }}>
      {mindMap && (
        <MindMapArtifactCard spec={mindMap} disabled={disabled} onSendPrompt={onSendPrompt} />
      )}

      {chart && <ChartArtifactCard spec={chart} />}

      {game && <BugHuntGameCard spec={game} disabled={disabled} onSendPrompt={onSendPrompt} />}

      {art && (
        <GenerativeArtArtifactCard
          initialSpec={art}
          onRemixInCreativeLab={onRemixInCreativeLab}
        />
      )}

      {story && (
        <div className="artifact-card story-card">
          <div className="artifact-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <GitFork size={16} color="var(--accent-text)" />
              <div>
                <div style={{ fontWeight: 700, fontSize: 14 }}>{story.title}</div>
                <div style={{ fontSize: 11.5, color: 'var(--accent-text)' }}>{story.episode}</div>
              </div>
            </div>
          </div>
          <p style={{ margin: '6px 0 12px', fontSize: 14, lineHeight: 1.65 }}>
            {story.narrative}
          </p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              disabled={disabled}
              className="btn btn-sm btn-primary"
              onClick={() => onSendPrompt(story.choiceA.prompt)}
            >
              A: {story.choiceA.label}
            </button>
            <button
              type="button"
              disabled={disabled}
              className="btn btn-sm"
              onClick={() => onSendPrompt(story.choiceB.prompt)}
            >
              B: {story.choiceB.label}
            </button>
          </div>
        </div>
      )}

      {arena && (
        <div className="artifact-card">
          <div className="artifact-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Swords size={16} color="var(--accent-text)" />
              <div>
                <div style={{ fontWeight: 700, fontSize: 14 }}>
                  {arena.mode === 'debate' ? 'AI Debate Arena' : 'Dual-Persona Perspective'}
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{arena.topic}</div>
              </div>
            </div>
          </div>

          <div className="arena-split-grid">
            <div className="arena-col">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <strong style={{ fontSize: 13 }}>{arena.leftTitle}</strong>
                <span className="badge badge-success">{arena.leftBadge}</span>
              </div>
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12.5, color: 'var(--text-secondary)' }}>
                {arena.leftPoints.map((pt, idx) => (
                  <li key={idx} style={{ marginBottom: 4 }}>{pt}</li>
                ))}
              </ul>
            </div>

            <div className="arena-col">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <strong style={{ fontSize: 13 }}>{arena.rightTitle}</strong>
                <span className="badge badge-accent">{arena.rightBadge}</span>
              </div>
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12.5, color: 'var(--text-secondary)' }}>
                {arena.rightPoints.map((pt, idx) => (
                  <li key={idx} style={{ marginBottom: 4 }}>{pt}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="status-banner success" style={{ marginTop: 10, marginBottom: 0 }}>
            <strong>Synthesis:</strong> {arena.synthesis}
          </div>
        </div>
      )}
    </div>
  );
}
