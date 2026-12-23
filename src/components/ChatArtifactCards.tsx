import DOMPurify from 'dompurify';
import { Download, GitFork, Network, Palette, RefreshCw, Sparkles, Swords } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  ArenaSpec,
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
}

export function extractCreativeArtifacts(markdown: string): ParsedArtifacts {
  const result: ParsedArtifacts = { cleanMarkdown: markdown };
  const regex = /```auramind-(mindmap|art|story|arena)\s*\n([\s\S]*?)```/g;

  result.cleanMarkdown = markdown
    .replace(regex, (_full, kind: string, rawJson: string) => {
      try {
        const parsed = JSON.parse(rawJson.trim()) as unknown;
        if (kind === 'mindmap') result.mindMap = parsed as MindMapSpec;
        else if (kind === 'art') result.art = parsed as GenerativeArtSpec;
        else if (kind === 'story') result.story = parsed as StoryTurnSpec;
        else if (kind === 'arena') result.arena = parsed as ArenaSpec;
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
    /```auramind-(mindmap|art|story|arena)[\s\S]*$/g,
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
            <rect x="-86" y="-23" width="172" height="46" rx="14" fill="var(--accent)" />
            <text
              x="0"
              y="5"
              textAnchor="middle"
              fill="#09090b"
              fontSize="13"
              fontWeight="800"
            >
              {spec.center.slice(0, 20)}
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
              <rect
                x="-78"
                y="-19"
                width="156"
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
                {n.title.slice(0, 20)}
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
            className="btn btn-sm btn-primary"
            onClick={() =>
              downloadSvgString(
                safeSvg,
                `auramind-art-${spec.style}-${spec.seed}`,
              )
            }
          >
            <Download size={12} /> Download SVG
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

export function ChatArtifactCards({
  artifacts,
  disabled,
  onSendPrompt,
  onRemixInCreativeLab,
}: ChatArtifactCardsProps) {
  const { mindMap, art, story, arena } = artifacts;
  if (!mindMap && !art && !story && !arena) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 10 }}>
      {mindMap && (
        <MindMapArtifactCard spec={mindMap} disabled={disabled} onSendPrompt={onSendPrompt} />
      )}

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
