import DOMPurify from 'dompurify';
import {
  BarChart3,
  Bug,
  Check,
  Copy,
  Download,
  GitFork,
  GraduationCap,
  HelpCircle,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  Music2,
  Network,
  Palette,
  Play,
  RefreshCw,
  Shuffle,
  Sparkles,
  Square,
  SwatchBook,
  Swords,
  Trash2,
  Wind,
} from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  ArenaSpec,
  BreatheSpec,
  BugHuntChallengeSpec,
  ChartSpec,
  ChatFlashcardsSpec,
  ColorPaletteSpec,
  downloadSvgAsPng,
  escapeSvgText,
  focusAudioEngine,
  GenerativeArtSpec,
  GradientSpec,
  MemoryGameSpec,
  MindMapSpec,
  MusicPatternSpec,
  renderArtSvgMarkup,
  StoryTurnSpec,
  trimSvgLabel,
} from '../services/creativeService';

export interface ParsedArtifacts {
  cleanMarkdown: string;
  mindMap?: MindMapSpec;
  art?: GenerativeArtSpec;
  story?: StoryTurnSpec;
  arena?: ArenaSpec;
  chart?: ChartSpec;
  game?: BugHuntChallengeSpec;
  music?: MusicPatternSpec;
  palette?: ColorPaletteSpec;
  flashcards?: ChatFlashcardsSpec;
  memory?: MemoryGameSpec;
  gradient?: GradientSpec;
  breathe?: BreatheSpec;
}

export function extractCreativeArtifacts(markdown: string): ParsedArtifacts {
  const result: ParsedArtifacts = { cleanMarkdown: markdown };
  const regex =
    /```auramind-(mindmap|art|story|arena|chart|game|music|palette|flashcards|memory|gradient|breathe)\s*\n([\s\S]*?)```/g;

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
        else if (kind === 'music') result.music = parsed as MusicPatternSpec;
        else if (kind === 'palette') result.palette = parsed as ColorPaletteSpec;
        else if (kind === 'flashcards') result.flashcards = parsed as ChatFlashcardsSpec;
        else if (kind === 'memory') result.memory = parsed as MemoryGameSpec;
        else if (kind === 'gradient') result.gradient = parsed as GradientSpec;
        else if (kind === 'breathe') result.breathe = parsed as BreatheSpec;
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
    /```auramind-(mindmap|art|story|arena|chart|game|music|palette|flashcards|memory|gradient|breathe)[\s\S]*$/g,
    '\n_✨ Synthesizing interactive creative card..._',
  );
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

  const buildMindMapSvg = () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 390" width="680" height="390">
      <rect width="680" height="390" fill="#0b0c0f" />
      ${nodes
        .map(
          (n) =>
            `<path d="M ${cx} ${cy} Q ${(cx + n.x) / 2} ${cy} ${n.x.toFixed(1)} ${n.y.toFixed(1)}" stroke="${n.color}" stroke-width="2.2" fill="none" opacity="0.65" />
             <rect x="${(n.x - 82).toFixed(1)}" y="${(n.y - 19).toFixed(1)}" width="164" height="38" rx="10" fill="#171921" stroke="${n.color}" stroke-width="1.5" />
             <text x="${n.x.toFixed(1)}" y="${(n.y + 4).toFixed(1)}" text-anchor="middle" fill="#f3f4f6" font-family="Inter, sans-serif" font-size="12" font-weight="600">${escapeSvgText(trimSvgLabel(n.title, 20))}</text>`,
        )
        .join('')}
      <rect x="${cx - 98}" y="${cy - 23}" width="196" height="46" rx="14" fill="#f59e0b" />
      <text x="${cx}" y="${cy + 5}" text-anchor="middle" fill="#09090b" font-family="Inter, sans-serif" font-size="13" font-weight="800">${escapeSvgText(trimSvgLabel(spec.center, 22))}</text>
    </svg>`;

  const safeFileSlug = `mindmap-${spec.center.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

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
        <div style={{ display: 'flex', gap: 6 }}>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => downloadSvgString(buildMindMapSvg(), safeFileSlug)}
          >
            <Download size={12} /> SVG
          </button>
          <button
            type="button"
            className="btn btn-sm btn-primary"
            onClick={() => downloadSvgAsPng(buildMindMapSvg(), safeFileSlug)}
          >
            <ImageIcon size={12} /> PNG
          </button>
        </div>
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
  const uid = useId();
  const safeSvg = useMemo(
    () =>
      DOMPurify.sanitize(renderArtSvgMarkup(spec, uid), {
        USE_PROFILES: { svg: true, svgFilters: true },
      }),
    [spec, uid],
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
  const totalDisplay = Number.isInteger(total) ? String(total) : total.toFixed(1);
  const chartSlug = `chart-${spec.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

  const buildStandaloneChartSvg = () => {
    const inner =
      viewMode === 'donut'
        ? (() => {
            const r = 62;
            const circ = 2 * Math.PI * r;
            let off = 0;
            const segs = spec.points
              .map((pt) => {
                const seg = (pt.value / total) * circ;
                const s = `<circle cx="170" cy="115" r="${r}" fill="transparent" stroke="${pt.color}" stroke-width="22" stroke-dasharray="${seg} ${Math.max(0, circ - seg)}" stroke-dashoffset="${-off}" transform="rotate(-90 170 115)" />`;
                off += seg;
                return s;
              })
              .join('');
            const legend = spec.points
              .map(
                (pt, i) =>
                  `<rect x="290" y="${46 + i * 24}" width="10" height="10" rx="5" fill="${pt.color}" />
                   <text x="308" y="${55 + i * 24}" fill="#cbd5e1" font-family="Inter, sans-serif" font-size="12">${escapeSvgText(pt.label)}: ${pt.value}</text>`,
              )
              .join('');
            return `${segs}<text x="170" y="112" text-anchor="middle" fill="#f3f4f6" font-family="Inter, sans-serif" font-size="15" font-weight="800">${totalDisplay}</text><text x="170" y="130" text-anchor="middle" fill="#94a3b8" font-family="Inter, sans-serif" font-size="11">Total</text>${legend}`;
          })()
        : spec.points
            .map((pt, idx) => {
              const bw = Math.min(44, barSlot * 0.62);
              const bh = Math.max(6, (pt.value / maxVal) * (h - 76));
              const x = padX + idx * barSlot + (barSlot - bw) / 2;
              const y = h - 36 - bh;
              return `<rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="6" fill="${pt.color}" opacity="0.9" />
                <text x="${x + bw / 2}" y="${y - 6}" text-anchor="middle" fill="#f3f4f6" font-family="Inter, sans-serif" font-size="11" font-weight="700">${pt.value}</text>
                <text x="${x + bw / 2}" y="${h - 16}" text-anchor="middle" fill="#cbd5e1" font-family="Inter, sans-serif" font-size="11">${escapeSvgText(trimSvgLabel(pt.label, 11))}</text>`;
            })
            .join('');

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
      <rect width="${w}" height="${h}" fill="#0b0c0f" />
      <text x="20" y="24" fill="#f3f4f6" font-family="Inter, sans-serif" font-size="13" font-weight="700">${escapeSvgText(spec.title)}</text>
      ${inner}
    </svg>`;
  };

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

        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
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
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => downloadSvgString(buildStandaloneChartSvg(), chartSlug)}
          >
            <Download size={12} /> SVG
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => downloadSvgAsPng(buildStandaloneChartSvg(), chartSlug, 1120, 460)}
          >
            <ImageIcon size={12} /> PNG
          </button>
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
                      strokeDasharray={`${seg} ${Math.max(0, circ - seg)}`}
                      strokeDashoffset={-offset}
                      transform="rotate(-90 85 85)"
                    />
                  );
                  offset += seg;
                  return el;
                });
              })()}
              <text x="85" y="82" textAnchor="middle" fill="var(--text-primary)" fontSize="15" fontWeight="800">
                {totalDisplay}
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

function MusicSeqArtifactCard({ initialSpec }: { initialSpec: MusicPatternSpec }) {
  const [rows, setRows] = useState(initialSpec.rows);
  const [bpm, setBpm] = useState(initialSpec.bpm);
  const [playing, setPlaying] = useState(false);
  const [step, setStep] = useState(0);
  const rowsRef = useRef(rows);
  const stepRef = useRef(0);
  rowsRef.current = rows;

  useEffect(() => {
    if (!playing) return;
    const msPerStep = Math.round((60 / Math.max(60, bpm) / 2) * 1000);
    const id = window.setInterval(() => {
      const next = (stepRef.current + 1) % 8;
      stepRef.current = next;
      setStep(next);
      rowsRef.current.forEach((row) => {
        if (row.steps[next]) {
          focusAudioEngine.playTone(row.freq, 0.2, 0.08, initialSpec.waveform);
        }
      });
    }, msPerStep);
    return () => window.clearInterval(id);
  }, [playing, bpm, initialSpec.waveform]);

  const toggleCell = (rowIdx: number, colIdx: number) => {
    setRows((prev) =>
      prev.map((r, ri) =>
        ri === rowIdx
          ? { ...r, steps: r.steps.map((v, ci) => (ci === colIdx ? !v : v)) }
          : r,
      ),
    );
  };

  const randomizePattern = () => {
    setRows((prev) =>
      prev.map((r, ri) => ({
        ...r,
        steps: r.steps.map((_, ci) => (ri === 3 ? ci % 2 === 0 : Math.random() > 0.62)),
      })),
    );
  };

  const clearPattern = () => {
    setRows((prev) => prev.map((r) => ({ ...r, steps: r.steps.map(() => false) })));
  };

  return (
    <div className="artifact-card">
      <div className="artifact-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Music2 size={16} color="var(--accent-text)" />
          <div>
            <div style={{ fontWeight: 700, fontSize: 13.5 }}>Pocket Synth: {initialSpec.title}</div>
            <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
              {initialSpec.waveform} synth · {bpm} BPM · Click pads to edit pattern
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <input
            aria-label="Synth BPM"
            type="range"
            min="70"
            max="140"
            step="2"
            value={bpm}
            onChange={(e) => setBpm(Number(e.target.value))}
            style={{ width: 72 }}
          />
          <button
            type="button"
            className="btn btn-sm"
            aria-label="Randomize beat"
            onClick={randomizePattern}
          >
            <Shuffle size={12} />
          </button>
          <button
            type="button"
            className="btn btn-sm"
            aria-label="Clear beat pads"
            onClick={clearPattern}
          >
            <Trash2 size={12} />
          </button>
          <button
            type="button"
            className={`btn btn-sm ${playing ? 'btn-danger' : 'btn-primary'}`}
            onClick={() => setPlaying((p) => !p)}
          >
            {playing ? <Square size={12} /> : <Play size={12} />}
            {playing ? 'Stop Beat' : 'Play Beat'}
          </button>
        </div>
      </div>

      <div className="seq-grid">
        {rows.map((row, ri) => (
          <div key={row.note} className="seq-row">
            <span className="seq-note-label">{row.note}</span>
            {row.steps.map((active, ci) => (
              <button
                key={ci}
                type="button"
                aria-label={`${row.note} step ${ci + 1}`}
                aria-pressed={active}
                className={`seq-cell ${active ? 'on' : ''} ${playing && step === ci ? 'playhead' : ''}`}
                onClick={() => {
                  toggleCell(ri, ci);
                  if (!active) focusAudioEngine.playTone(row.freq, 0.18, 0.08, initialSpec.waveform);
                }}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function PaletteArtifactCard({ spec }: { spec: ColorPaletteSpec }) {
  const [copiedHex, setCopiedHex] = useState<string | null>(null);

  const copyText = (value: string, label: string) => {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedHex(label);
    window.setTimeout(() => setCopiedHex((c) => (c === label ? null : c)), 1500);
  };

  const cssVars = `:root {\n${spec.swatches.map((s) => `  ${s.role}: ${s.hex};`).join('\n')}\n}`;

  return (
    <div className="artifact-card">
      <div className="artifact-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <SwatchBook size={16} color="var(--accent-text)" />
          <div>
            <div style={{ fontWeight: 700, fontSize: 13.5 }}>Palette Studio: {spec.title}</div>
            <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
              {spec.vibe} · Click any swatch to copy Hex
            </div>
          </div>
        </div>
        <button
          type="button"
          className="btn btn-sm btn-primary"
          onClick={() => copyText(cssVars, 'css')}
        >
          {copiedHex === 'css' ? <Check size={12} /> : <Copy size={12} />}
          {copiedHex === 'css' ? 'Copied CSS!' : 'Copy CSS'}
        </button>
      </div>

      <div className="palette-strip">
        {spec.swatches.map((s) => (
          <button
            key={s.role}
            type="button"
            className="palette-swatch-btn"
            onClick={() => copyText(s.hex, s.hex)}
          >
            <span className="palette-swatch-color" style={{ background: s.hex }} />
            <span style={{ fontSize: 11, fontWeight: 700 }}>{copiedHex === s.hex ? 'Copied!' : s.hex}</span>
            <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>{s.role}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function FlashcardsArtifactCard({ spec }: { spec: ChatFlashcardsSpec }) {
  const [cards, setCards] = useState(spec.cards);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const current = cards[index];
  if (!current) return null;

  return (
    <div className="artifact-card">
      <div className="artifact-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Layers size={16} color="var(--accent-text)" />
          <div>
            <div style={{ fontWeight: 700, fontSize: 13.5 }}>Flashcards: {spec.title}</div>
            <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
              Card {index + 1} of {cards.length} · Tag: {current.tag}
            </div>
          </div>
        </div>
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => {
            setCards((prev) => [...prev].sort(() => Math.random() - 0.5));
            setIndex(0);
            setFlipped(false);
          }}
        >
          <Shuffle size={12} /> Shuffle
        </button>
      </div>

      <button
        type="button"
        className={`study-flashcard ${flipped ? 'flipped' : ''}`}
        style={{ minHeight: 130 }}
        onClick={() => setFlipped((f) => !f)}
      >
        <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--accent-text)', textTransform: 'uppercase' }}>
          {flipped ? 'Answer · Click to see prompt' : 'Question · Click to reveal answer'}
        </div>
        <div className="study-flashcard-text">
          {flipped ? current.back : current.front}
        </div>
      </button>

      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10, gap: 8 }}>
        <button
          type="button"
          className="btn btn-sm"
          disabled={index === 0}
          onClick={() => {
            setIndex((i) => Math.max(0, i - 1));
            setFlipped(false);
          }}
        >
          ← Prev
        </button>
        <span style={{ fontSize: 12, color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <GraduationCap size={13} /> Click card to flip
        </span>
        <button
          type="button"
          className="btn btn-sm btn-primary"
          disabled={index >= cards.length - 1}
          onClick={() => {
            setIndex((i) => Math.min(cards.length - 1, i + 1));
            setFlipped(false);
          }}
        >
          Next →
        </button>
      </div>
    </div>
  );
}

interface MemoryTile {
  uid: number;
  pairId: string;
  emoji: string;
  label: string;
}

function buildShuffledTiles(spec: MemoryGameSpec): MemoryTile[] {
  const doubled = spec.pairs.flatMap((p, idx) => [
    { uid: idx * 2, ...p },
    { uid: idx * 2 + 1, ...p },
  ]);
  for (let i = doubled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [doubled[i], doubled[j]] = [doubled[j], doubled[i]];
  }
  return doubled;
}

function MemoryGameArtifactCard({ spec }: { spec: MemoryGameSpec }) {
  const [tiles, setTiles] = useState<MemoryTile[]>(() => buildShuffledTiles(spec));
  const [openIndices, setOpenIndices] = useState<number[]>([]);
  const [matchedPairs, setMatchedPairs] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);
  const [locked, setLocked] = useState(false);

  const resetGame = () => {
    setTiles(buildShuffledTiles(spec));
    setOpenIndices([]);
    setMatchedPairs([]);
    setMoves(0);
    setLocked(false);
  };

  const handleTileClick = (idx: number) => {
    if (locked || openIndices.includes(idx)) return;
    const tile = tiles[idx];
    if (!tile || matchedPairs.includes(tile.pairId)) return;

    const nextOpen = [...openIndices, idx];
    setOpenIndices(nextOpen);

    if (nextOpen.length === 2) {
      setMoves((m) => m + 1);
      const first = tiles[nextOpen[0]];
      const second = tiles[nextOpen[1]];
      if (first.pairId === second.pairId) {
        setMatchedPairs((prev) => [...prev, first.pairId]);
        focusAudioEngine.playTone(659.25, 0.16, 0.08, 'sine');
        setOpenIndices([]);
      } else {
        setLocked(true);
        window.setTimeout(() => {
          setOpenIndices([]);
          setLocked(false);
        }, 620);
      }
    }
  };

  const won = matchedPairs.length === spec.pairs.length;

  return (
    <div className="artifact-card">
      <div className="artifact-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <LayoutGrid size={16} color="var(--accent-text)" />
          <div>
            <div style={{ fontWeight: 700, fontSize: 13.5 }}>Memory Match: {spec.title}</div>
            <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
              Moves: {moves} · Pairs: {matchedPairs.length}/{spec.pairs.length}
            </div>
          </div>
        </div>
        <button type="button" className="btn btn-sm" onClick={resetGame}>
          <RefreshCw size={12} /> New Shuffle
        </button>
      </div>

      <div className="memory-grid">
        {tiles.map((t, idx) => {
          const isMatched = matchedPairs.includes(t.pairId);
          const isFlipped = isMatched || openIndices.includes(idx);
          return (
            <button
              key={t.uid}
              type="button"
              aria-label={isFlipped ? `${t.label} card` : `Hidden tile ${idx + 1}`}
              className={`memory-tile ${isFlipped ? 'flipped' : ''} ${isMatched ? 'matched' : ''}`}
              onClick={() => handleTileClick(idx)}
            >
              {isFlipped ? (
                <>
                  <span style={{ fontSize: 20 }}>{t.emoji}</span>
                  <span style={{ fontSize: 10.5, fontWeight: 600 }}>{t.label}</span>
                </>
              ) : (
                <span style={{ fontSize: 14, color: 'var(--text-muted)' }}>✦</span>
              )}
            </button>
          );
        })}
      </div>

      {won && (
        <div className="status-banner success" style={{ marginTop: 10, marginBottom: 0 }}>
          🎉 Cleared all {spec.pairs.length} pairs in {moves} moves!
        </div>
      )}
    </div>
  );
}

function GradientStudioArtifactCard({ spec }: { spec: GradientSpec }) {
  const [angle, setAngle] = useState(spec.angle);
  const [colorA, setColorA] = useState(spec.colorA);
  const [colorB, setColorB] = useState(spec.colorB);
  const [colorC, setColorC] = useState(spec.colorC);
  const [copied, setCopied] = useState(false);

  const cssRule = `background: linear-gradient(${angle}deg, ${colorA}, ${colorB}, ${colorC});`;

  const copyCss = () => {
    navigator.clipboard?.writeText(cssRule).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="artifact-card">
      <div className="artifact-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Sparkles size={16} color="var(--accent-text)" />
          <div>
            <div style={{ fontWeight: 700, fontSize: 13.5 }}>Gradient Studio: {spec.title}</div>
            <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
              {angle}° · Tweak stops & angle live
            </div>
          </div>
        </div>
        <button type="button" className="btn btn-sm btn-primary" onClick={copyCss}>
          {copied ? <Check size={12} /> : <Copy size={12} />}
          {copied ? 'Copied CSS!' : 'Copy CSS'}
        </button>
      </div>

      <div
        className="gradient-preview-box"
        style={{ background: `linear-gradient(${angle}deg, ${colorA}, ${colorB}, ${colorC})` }}
      >
        <div className="gradient-glass-badge">AuraMind Glass Card Preview</div>
      </div>

      <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', marginTop: 10 }}>
        <label style={{ fontSize: 11.5, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          Start <input type="color" aria-label="Gradient start color" value={colorA} onChange={(e) => setColorA(e.target.value)} />
        </label>
        <label style={{ fontSize: 11.5, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          Mid <input type="color" aria-label="Gradient mid color" value={colorB} onChange={(e) => setColorB(e.target.value)} />
        </label>
        <label style={{ fontSize: 11.5, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          End <input type="color" aria-label="Gradient end color" value={colorC} onChange={(e) => setColorC(e.target.value)} />
        </label>
        <label style={{ fontSize: 11.5, display: 'inline-flex', alignItems: 'center', gap: 6, flex: 1, minWidth: 120 }}>
          {angle}°
          <input
            aria-label="Gradient angle"
            type="range"
            min="0"
            max="360"
            value={angle}
            onChange={(e) => setAngle(Number(e.target.value))}
            style={{ width: '100%' }}
          />
        </label>
      </div>
    </div>
  );
}

function BreatheArtifactCard({ spec }: { spec: BreatheSpec }) {
  const [active, setActive] = useState(false);
  const [phase, setPhase] = useState<'Ready' | 'Inhale' | 'Hold' | 'Exhale'>('Ready');
  const [cycles, setCycles] = useState(0);

  useEffect(() => {
    if (!active) {
      setPhase('Ready');
      return;
    }

    let cancelled = false;
    let t1: number;
    let t2: number;
    let t3: number;

    const runCycle = () => {
      if (cancelled) return;
      setPhase('Inhale');
      focusAudioEngine.playTone(432, 0.25, 0.06, 'sine');
      t1 = window.setTimeout(() => {
        if (cancelled) return;
        setPhase('Hold');
        t2 = window.setTimeout(() => {
          if (cancelled) return;
          setPhase('Exhale');
          focusAudioEngine.playTone(324, 0.28, 0.06, 'sine');
          t3 = window.setTimeout(() => {
            if (cancelled) return;
            setCycles((c) => c + 1);
            runCycle();
          }, spec.exhaleSec * 1000);
        }, spec.holdSec * 1000);
      }, spec.inhaleSec * 1000);
    };

    runCycle();
    return () => {
      cancelled = true;
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [active, spec.inhaleSec, spec.holdSec, spec.exhaleSec]);

  return (
    <div className="artifact-card">
      <div className="artifact-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Wind size={16} color="var(--accent-text)" />
          <div>
            <div style={{ fontWeight: 700, fontSize: 13.5 }}>Focus Breath: {spec.title}</div>
            <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
              {spec.inhaleSec}s Inhale · {spec.holdSec}s Hold · {spec.exhaleSec}s Exhale · Cycles: {cycles}
            </div>
          </div>
        </div>
        <button
          type="button"
          className={`btn btn-sm ${active ? 'btn-danger' : 'btn-primary'}`}
          onClick={() => setActive((a) => !a)}
        >
          {active ? <Square size={12} /> : <Play size={12} />}
          {active ? 'Stop Session' : 'Start Session'}
        </button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, padding: '12px 6px' }}>
        <div
          className={`breathe-orb ${phase === 'Inhale' || phase === 'Hold' ? 'expanded' : ''}`}
          style={{
            transitionDuration: `${phase === 'Inhale' ? spec.inhaleSec : phase === 'Exhale' ? spec.exhaleSec : 0.4}s`,
          }}
        >
          <span>{phase}</span>
        </div>
        <span style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>{spec.mantra}</span>
      </div>
    </div>
  );
}

export function ChatArtifactCards({
  artifacts,
  disabled,
  onSendPrompt,
  onRemixInCreativeLab,
}: ChatArtifactCardsProps) {
  const {
    mindMap,
    art,
    story,
    arena,
    chart,
    game,
    music,
    palette,
    flashcards,
    memory,
    gradient,
    breathe,
  } = artifacts;
  if (
    !mindMap &&
    !art &&
    !story &&
    !arena &&
    !chart &&
    !game &&
    !music &&
    !palette &&
    !flashcards &&
    !memory &&
    !gradient &&
    !breathe
  ) {
    return null;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 10 }}>
      {mindMap && (
        <MindMapArtifactCard spec={mindMap} disabled={disabled} onSendPrompt={onSendPrompt} />
      )}

      {chart && <ChartArtifactCard spec={chart} />}

      {game && <BugHuntGameCard spec={game} disabled={disabled} onSendPrompt={onSendPrompt} />}

      {memory && <MemoryGameArtifactCard spec={memory} />}

      {music && <MusicSeqArtifactCard initialSpec={music} />}

      {palette && <PaletteArtifactCard spec={palette} />}

      {gradient && <GradientStudioArtifactCard spec={gradient} />}

      {breathe && <BreatheArtifactCard spec={breathe} />}

      {flashcards && <FlashcardsArtifactCard spec={flashcards} />}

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
