import { DocumentItem } from '../types/auramind';

export interface MindMapBranch {
  title: string;
  color: string;
  children: string[];
}

export interface MindMapSpec {
  center: string;
  subtitle: string;
  branches: MindMapBranch[];
}

export type ArtStyle = 'nebula' | 'mandala' | 'cityscape' | 'mountain' | 'neural' | 'aurora';

export interface ArtPalette {
  id: string;
  label: string;
  bg1: string;
  bg2: string;
  primary: string;
  secondary: string;
  glow: string;
}

export const ART_PALETTES: ArtPalette[] = [
  {
    id: 'obsidian-gold',
    label: 'Obsidian Gold',
    bg1: '#0b0c0f',
    bg2: '#171921',
    primary: '#f59e0b',
    secondary: '#10b981',
    glow: '#fbbf24',
  },
  {
    id: 'emerald-aurora',
    label: 'Emerald Aurora',
    bg1: '#05100e',
    bg2: '#0c231e',
    primary: '#10b981',
    secondary: '#38bdf8',
    glow: '#34d399',
  },
  {
    id: 'cyber-synth',
    label: 'Cyber Synth',
    bg1: '#0c0818',
    bg2: '#1a1033',
    primary: '#ec4899',
    secondary: '#22d3ee',
    glow: '#a855f7',
  },
  {
    id: 'solar-horizon',
    label: 'Solar Horizon',
    bg1: '#140b09',
    bg2: '#27130e',
    primary: '#fb7185',
    secondary: '#fbbf24',
    glow: '#f97316',
  },
];

export interface GenerativeArtSpec {
  prompt: string;
  style: ArtStyle;
  paletteId: string;
  seed: number;
}

export interface StoryTurnSpec {
  title: string;
  episode: string;
  narrative: string;
  choiceA: { label: string; prompt: string };
  choiceB: { label: string; prompt: string };
}

export interface ArenaSpec {
  topic: string;
  mode: 'arena' | 'debate';
  leftTitle: string;
  leftBadge: string;
  leftPoints: string[];
  rightTitle: string;
  rightBadge: string;
  rightPoints: string[];
  synthesis: string;
}

const BRANCH_COLORS = ['#f59e0b', '#10b981', '#38bdf8', '#c084fc', '#fb7185', '#fbbf24'];

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function generateMindMapSpec(topicRaw: string, docs: DocumentItem[] = []): MindMapSpec {
  const clean = topicRaw.trim() || (docs[0]?.name ?? 'Modern AI Architecture');
  const lower = clean.toLowerCase();

  if (docs.length > 0 && (lower.includes('doc') || lower === docs[0].name.toLowerCase() || !topicRaw.trim())) {
    const doc = docs[0];
    const words = Array.from(
      new Set(
        (doc.textContent.match(/\b[A-Za-z][A-Za-z0-9_-]{4,18}\b/g) ?? []).filter(
          (w) => !/^(about|these|those|their|which|where|there|could|would|should|using)$/i.test(w),
        ),
      ),
    ).slice(0, 12);

    const grouped: MindMapBranch[] = [0, 1, 2, 3].map((idx) => ({
      title: words[idx * 3] || `Theme ${idx + 1}`,
      color: BRANCH_COLORS[idx % BRANCH_COLORS.length],
      children: [words[idx * 3 + 1] || 'Core insight', words[idx * 3 + 2] || 'Key takeaway'],
    }));

    return {
      center: doc.name,
      subtitle: `${doc.wordCount} words · Document Concept Map`,
      branches: grouped,
    };
  }

  if (/\b(react|frontend|web|javascript|typescript)\b/i.test(lower)) {
    return {
      center: clean,
      subtitle: 'Interactive Frontend Architecture',
      branches: [
        { title: 'UI State', color: BRANCH_COLORS[0], children: ['Derived state', 'useMemo / useRef'] },
        { title: 'Components', color: BRANCH_COLORS[1], children: ['Props contract', 'Lazy code-splitting'] },
        { title: 'Async Data', color: BRANCH_COLORS[2], children: ['AbortController', 'Error boundaries'] },
        { title: 'Performance', color: BRANCH_COLORS[3], children: ['Stable list keys', 'Minimal re-renders'] },
        { title: 'Accessibility', color: BRANCH_COLORS[4], children: ['Keyboard nav', 'Semantic ARIA roles'] },
        { title: 'Testing', color: BRANCH_COLORS[5], children: ['Vitest unit logic', 'User flow specs'] },
      ],
    };
  }

  if (/\b(ai|ml|machine learning|llm|neural|deep learning|rag)\b/i.test(lower)) {
    return {
      center: clean,
      subtitle: 'AI Systems Concept Map',
      branches: [
        { title: 'Embeddings & RAG', color: BRANCH_COLORS[0], children: ['Vector indexing', 'Chunk grounding'] },
        { title: 'Foundation Models', color: BRANCH_COLORS[1], children: ['Self-attention', 'Context window'] },
        { title: 'Prompt Engineering', color: BRANCH_COLORS[2], children: ['System roles', 'Few-shot examples'] },
        { title: 'Agentic Tools', color: BRANCH_COLORS[3], children: ['Function calling', 'Web / Code sandboxes'] },
        { title: 'Evaluation', color: BRANCH_COLORS[4], children: ['Latency vs quality', 'Hallucination checks'] },
        { title: 'Safety & Privacy', color: BRANCH_COLORS[5], children: ['Local storage', 'Input sanitization'] },
      ],
    };
  }

  if (/\b(dsa|algorithm|coding|interview|system design)\b/i.test(lower)) {
    return {
      center: clean,
      subtitle: 'Problem-Solving Blueprint',
      branches: [
        { title: 'Core Arrays & Strings', color: BRANCH_COLORS[0], children: ['Two pointers', 'Sliding window'] },
        { title: 'Trees & Graphs', color: BRANCH_COLORS[1], children: ['BFS shortest path', 'DFS & topological'] },
        { title: 'Dynamic Programming', color: BRANCH_COLORS[2], children: ['Subproblem state', 'Memoization vs table'] },
        { title: 'Lookup & Priority', color: BRANCH_COLORS[3], children: ['Hash maps O(1)', 'Heaps / Top-K'] },
        { title: 'Complexity', color: BRANCH_COLORS[4], children: ['Big-O time', 'Auxiliary space'] },
        { title: 'Edge Cases', color: BRANCH_COLORS[5], children: ['Empty inputs', 'Overflow & cycles'] },
      ],
    };
  }

  return {
    center: clean,
    subtitle: 'Interactive Concept Mind-Map',
    branches: [
      { title: 'Core Principles', color: BRANCH_COLORS[0], children: [`What defines ${clean}`, 'First-principles mental model'] },
      { title: 'Architecture', color: BRANCH_COLORS[1], children: ['Key building blocks', 'Data & workflow loop'] },
      { title: 'Real-World Uses', color: BRANCH_COLORS[2], children: ['Daily productivity', 'Industry case studies'] },
      { title: 'Trade-offs', color: BRANCH_COLORS[3], children: ['Speed vs reliability', 'Complexity cost'] },
      { title: 'Action Steps', color: BRANCH_COLORS[4], children: ['Start small prototype', 'Measure & iterate'] },
      { title: 'Future Horizon', color: BRANCH_COLORS[5], children: ['Emerging trends', 'Next skills to learn'] },
    ],
  };
}

export function trimSvgLabel(text: string, maxLen: number): string {
  return text.length > maxLen ? `${text.slice(0, maxLen - 1)}…` : text;
}

export function escapeSvgText(text: string): string {
  return text.replace(/[<>&"']/g, (ch) => {
    if (ch === '<') return '&lt;';
    if (ch === '>') return '&gt;';
    if (ch === '&') return '&amp;';
    if (ch === '"') return '&quot;';
    return '&#39;';
  });
}

export function pickArtStyleFromPrompt(prompt: string): ArtStyle {
  const lower = prompt.toLowerCase();
  if (/(aurora|northern|ribbon|wave|stream|prism)/.test(lower)) return 'aurora';
  if (/(city|cyber|neon|skyline|tower|street|futuristic)/.test(lower)) return 'cityscape';
  if (/(mandala|sacred|lotus|geometric|symmetry|flower|zen)/.test(lower)) return 'mandala';
  if (/(mountain|nature|sunrise|sunset|hill|forest|landscape|moon)/.test(lower)) return 'mountain';
  if (/(neural|brain|sound|signal|quantum|ai|data)/.test(lower)) return 'neural';
  return 'nebula';
}

export function generateArtSpec(
  prompt: string,
  overrideStyle?: ArtStyle,
  overridePalette?: string,
  overrideSeed?: number,
): GenerativeArtSpec {
  const clean = prompt.trim() || 'Cosmic Amber Nebula';
  return {
    prompt: clean,
    style: overrideStyle ?? pickArtStyleFromPrompt(clean),
    paletteId: overridePalette ?? ART_PALETTES[hashSeed(clean) % ART_PALETTES.length].id,
    seed: overrideSeed ?? hashSeed(clean),
  };
}

export function renderArtSvgMarkup(spec: GenerativeArtSpec, uidSuffix = ''): string {
  const palette = ART_PALETTES.find((p) => p.id === spec.paletteId) ?? ART_PALETTES[0];
  const rand = seededRand(spec.seed);
  const layers: string[] = [];
  const gradId = `bg-${spec.seed}${uidSuffix ? `-${uidSuffix.replace(/[^a-zA-Z0-9_-]/g, '')}` : ''}`;

  // Subtle starfield / particle dust shared across all art compositions
  for (let i = 0; i < 36; i += 1) {
    const x = Math.round(rand() * 640);
    const y = Math.round(rand() * 240);
    const r = (0.7 + rand() * 1.8).toFixed(1);
    const op = (0.2 + rand() * 0.65).toFixed(2);
    layers.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="#ffffff" opacity="${op}" />`);
  }

  if (spec.style === 'aurora') {
    for (let wave = 0; wave < 4; wave += 1) {
      const baseY = 95 + wave * 34;
      const amp = 28 + Math.round(rand() * 34);
      const col = wave % 2 === 0 ? palette.secondary : palette.primary;
      const d = `M 0 ${baseY} C 160 ${baseY - amp}, 320 ${baseY + amp}, 480 ${baseY - amp * 0.7} S 600 ${baseY + amp * 0.5}, 640 ${baseY - 12} L 640 360 L 0 360 Z`;
      layers.push(`<path d="${d}" fill="${col}" opacity="${(0.14 + wave * 0.04).toFixed(2)}" />`);
      layers.push(`<path d="M 0 ${baseY} C 160 ${baseY - amp}, 320 ${baseY + amp}, 480 ${baseY - amp * 0.7} S 600 ${baseY + amp * 0.5}, 640 ${baseY - 12}" fill="none" stroke="${col}" stroke-width="1.8" stroke-opacity="0.58" />`);
    }
    layers.push(`<circle cx="${140 + Math.round(rand() * 360)}" cy="82" r="24" fill="${palette.glow}" opacity="0.28" />`);
  } else if (spec.style === 'cityscape') {
    layers.push(`<circle cx="495" cy="95" r="46" fill="${palette.primary}" opacity="0.88" />`);
    layers.push(`<circle cx="495" cy="95" r="78" fill="${palette.glow}" opacity="0.16" />`);
    for (let x = 20; x < 620; x += 42) {
      const h = 75 + Math.round(rand() * 155);
      const y = 330 - h;
      const w = 30 + Math.round(rand() * 14);
      const accent = rand() > 0.45 ? palette.primary : palette.secondary;
      layers.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="#0d111a" stroke="${accent}" stroke-opacity="0.35" />`);
      for (let wy = y + 12; wy < 316; wy += 16) {
        if (rand() > 0.35) {
          layers.push(`<rect x="${x + 7}" y="${wy}" width="${w - 14}" height="4" rx="1" fill="${accent}" opacity="0.72" />`);
        }
      }
    }
    layers.push(`<rect x="0" y="330" width="640" height="30" fill="${palette.bg1}" />`);
  } else if (spec.style === 'mandala') {
    const cx = 320;
    const cy = 180;
    for (let ring = 140; ring >= 36; ring -= 26) {
      const col = (ring / 26) % 2 === 0 ? palette.primary : palette.secondary;
      layers.push(`<circle cx="${cx}" cy="${cy}" r="${ring}" fill="none" stroke="${col}" stroke-width="1.5" stroke-opacity="0.55" stroke-dasharray="6 5" />`);
    }
    for (let i = 0; i < 16; i += 1) {
      const angle = (i * 22.5 * Math.PI) / 180;
      const x1 = cx + Math.cos(angle) * 32;
      const y1 = cy + Math.sin(angle) * 32;
      const x2 = cx + Math.cos(angle) * 142;
      const y2 = cy + Math.sin(angle) * 142;
      const col = i % 2 === 0 ? palette.primary : palette.secondary;
      layers.push(`<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${col}" stroke-opacity="0.6" stroke-width="1.4" />`);
      layers.push(`<circle cx="${x2.toFixed(1)}" cy="${y2.toFixed(1)}" r="5" fill="${col}" opacity="0.9" />`);
    }
    layers.push(`<circle cx="${cx}" cy="${cy}" r="22" fill="${palette.glow}" opacity="0.85" />`);
  } else if (spec.style === 'mountain') {
    const sunX = 180 + Math.round(rand() * 280);
    layers.push(`<circle cx="${sunX}" cy="135" r="52" fill="${palette.primary}" opacity="0.9" />`);
    layers.push(`<circle cx="${sunX}" cy="135" r="95" fill="${palette.glow}" opacity="0.18" />`);
    layers.push(`<path d="M0 360 L0 235 L115 155 L235 245 L370 130 L515 230 L640 168 L640 360 Z" fill="${palette.bg2}" opacity="0.95" />`);
    layers.push(`<path d="M0 360 L0 280 L165 215 L290 285 L435 195 L560 270 L640 235 L640 360 Z" fill="${palette.bg1}" stroke="${palette.secondary}" stroke-opacity="0.45" />`);
  } else if (spec.style === 'neural') {
    const nodes: Array<{ x: number; y: number }> = [];
    for (let layer = 0; layer < 5; layer += 1) {
      const count = layer === 2 ? 5 : 3;
      const x = 90 + layer * 115;
      for (let j = 0; j < count; j += 1) {
        const y = 70 + ((j + 0.5) * 220) / count + (rand() - 0.5) * 18;
        nodes.push({ x, y });
      }
    }
    for (let i = 0; i < nodes.length; i += 1) {
      for (let j = i + 1; j < nodes.length; j += 1) {
        const dist = Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y);
        if (dist < 155) {
          const col = (i + j) % 2 === 0 ? palette.primary : palette.secondary;
          layers.push(`<line x1="${nodes[i].x}" y1="${nodes[i].y.toFixed(1)}" x2="${nodes[j].x}" y2="${nodes[j].y.toFixed(1)}" stroke="${col}" stroke-opacity="0.34" stroke-width="1.3" />`);
        }
      }
    }
    nodes.forEach((n, idx) => {
      const col = idx % 2 === 0 ? palette.primary : palette.secondary;
      layers.push(`<circle cx="${n.x}" cy="${n.y.toFixed(1)}" r="10" fill="${col}" opacity="0.22" />`);
      layers.push(`<circle cx="${n.x}" cy="${n.y.toFixed(1)}" r="5" fill="${col}" />`);
    });
  } else {
    // Nebula
    for (let i = 0; i < 6; i += 1) {
      const cx = Math.round(110 + rand() * 420);
      const cy = Math.round(70 + rand() * 220);
      const rx = Math.round(55 + rand() * 110);
      const col = i % 2 === 0 ? palette.primary : palette.secondary;
      layers.push(`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${Math.round(rx * 0.55)}" transform="rotate(${Math.round(rand() * 180)} ${cx} ${cy})" fill="${col}" opacity="0.18" />`);
    }
    layers.push(`<circle cx="320" cy="180" r="68" fill="none" stroke="${palette.primary}" stroke-opacity="0.48" stroke-width="1.5" />`);
    layers.push(`<circle cx="320" cy="180" r="106" fill="none" stroke="${palette.secondary}" stroke-opacity="0.32" stroke-width="1.2" stroke-dasharray="8 6" />`);
    layers.push(`<circle cx="320" cy="180" r="18" fill="${palette.glow}" opacity="0.92" />`);
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" width="640" height="360">
  <defs>
    <linearGradient id="${gradId}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${palette.bg1}" />
      <stop offset="100%" stop-color="${palette.bg2}" />
    </linearGradient>
  </defs>
  <rect width="640" height="360" fill="${palette.bg1}" />
  <rect width="640" height="360" fill="url(#${gradId})" />
  ${layers.join('\n  ')}
  <text x="20" y="340" font-family="Inter, sans-serif" font-size="11" fill="#ffffff" opacity="0.55">${escapeSvgText(spec.prompt).slice(0, 48)}</text>
</svg>`;
}

export function generateStoryTurn(premiseRaw: string): StoryTurnSpec {
  const clean = premiseRaw.trim() || 'Signal from Kepler-442';
  const lower = clean.toLowerCase();

  if (lower.includes('decode') || lower.includes('signal') || lower.includes('cipher')) {
    return {
      title: 'Interactive Chronicle — Signal Decoded',
      episode: 'Chapter 2 · The Vault Frequency',
      narrative:
        'As Aura feeds the repeating prime harmonic into your terminal, a hidden star map unfolds across the obsidian glass — marking coordinates beneath the Himalayan observatory and an encrypted AI relay left untouched since 2099.',
      choiceA: {
        label: 'Transmit a handshake pulse',
        prompt: `/story transmit handshake pulse back to ${clean}`,
      },
      choiceB: {
        label: 'Inspect the local observatory logs',
        prompt: `/story inspect the hidden observatory logs about ${clean}`,
      },
    };
  }

  if (lower.includes('transmit') || lower.includes('pulse') || lower.includes('logs')) {
    return {
      title: 'Interactive Chronicle — The Awakening Reply',
      episode: 'Chapter 3 · First Contact',
      narrative:
        'Three seconds after your transmission, the ambient room lights shift emerald. On screen, a crisp waveform stabilizes into a calm voice: "Origin verified. Choose whether to share this discovery publicly or seal it inside the Twin Vault."',
      choiceA: {
        label: 'Open-source the discovery',
        prompt: `/story open-source the discovery and start a new chapter`,
      },
      choiceB: {
        label: 'Lock inside the Twin Vault',
        prompt: `/story guard the discovery inside the Twin Vault`,
      },
    };
  }

  return {
    title: `Interactive Story: ${clean.slice(0, 36)}`,
    episode: 'Chapter 1 · The Opening Signal',
    narrative: `Rain taps against your dark studio window while your workstation detects an anomalous pattern inside "${clean}". Every thread in your workspace hums to life — offering two bold ways to uncover what lies behind it.`,
    choiceA: {
      label: 'Decode the hidden signal',
      prompt: `/story decode the anomalous signal inside ${clean}`,
    },
    choiceB: {
      label: 'Generate a visual map first',
      prompt: `/mindmap ${clean}`,
    },
  };
}

export function generateArenaComparison(topicRaw: string, mode: 'arena' | 'debate'): ArenaSpec {
  const clean = topicRaw.trim() || 'Should every developer learn AI engineering in 2026?';
  if (mode === 'debate') {
    return {
      topic: clean,
      mode: 'debate',
      leftTitle: 'Proponent · Bold Innovation',
      leftBadge: 'FOR',
      leftPoints: [
        `Accelerates velocity and unlocks workflows impossible manually around "${clean}".`,
        'Rewards people who combine strong domain fundamentals with automation.',
        'Creates asymmetric leverage for solo builders and small student teams.',
      ],
      rightTitle: 'Critic · First-Principles Caution',
      rightBadge: 'AGAINST',
      rightPoints: [
        'Over-reliance can mask shallow understanding of core debugging & edge cases.',
        'Introduces reliability, verification, and privacy considerations that require rigor.',
        'Hype cycles fade — durable engineering still depends on fundamentals.',
      ],
      synthesis:
        'Best path: Pair bold experimentation with strict automated tests and human verification at every boundary.',
    };
  }

  return {
    topic: clean,
    mode: 'arena',
    leftTitle: 'Teacher Persona (Intuitive)',
    leftBadge: 'Beginner Lens',
    leftPoints: [
      `Starts with everyday analogies so "${clean}" clicks in 30 seconds.`,
      'Focuses on "why it matters" before introducing heavy terminology.',
      'Highlights one tiny hands-on exercise you can try immediately.',
    ],
    rightTitle: 'Principal Architect (Technical)',
    rightBadge: 'Expert Lens',
    rightPoints: [
      `Evaluates constraints, latency, security boundaries, and failure modes of "${clean}".`,
      'Focuses on clean modular abstractions and predictable state transitions.',
      'Prioritizes automated regression coverage over ad-hoc manual fixes.',
    ],
    synthesis: `Combine both lenses: build fast intuition first, then harden architecture for real users.`,
  };
}

export type FocusSoundPreset = 'off' | 'rain' | 'warm-pad' | 'focus-40hz';

export class FocusAudioEngine {
  private ctx: AudioContext | null = null;
  private gainNode: GainNode | null = null;
  private stopCurrent: (() => void) | null = null;
  private preset: FocusSoundPreset = 'off';

  public getPreset(): FocusSoundPreset {
    return this.preset;
  }

  public stop(): void {
    this.stopCurrent?.();
    this.stopCurrent = null;
    this.preset = 'off';
  }

  public start(preset: FocusSoundPreset, volume = 0.16): boolean {
    this.stop();
    if (preset === 'off' || typeof window === 'undefined') return false;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return false;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    const master = this.ctx.createGain();
    master.gain.value = volume;
    master.connect(this.ctx.destination);
    this.gainNode = master;
    this.preset = preset;

    if (preset === 'rain') {
      const bufferSize = this.ctx.sampleRate * 2;
      const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i += 1) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.03 * white) / 1.03;
        data[i] = lastOut * 2.4;
      }
      const source = this.ctx.createBufferSource();
      source.buffer = noiseBuffer;
      source.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 820;

      source.connect(filter);
      filter.connect(master);
      source.start();

      this.stopCurrent = () => {
        try {
          source.stop();
          source.disconnect();
          master.disconnect();
        } catch {
          // Ignore teardown error
        }
      };
      return true;
    }

    // Warm Pad or 40Hz Binaural Focus
    const freqs = preset === 'focus-40hz' ? [200, 240] : [174, 261.63, 329.63];
    const oscs = freqs.map((hz) => {
      const osc = this.ctx!.createOscillator();
      osc.type = preset === 'focus-40hz' ? 'sine' : 'triangle';
      osc.frequency.value = hz;
      const g = this.ctx!.createGain();
      g.gain.value = preset === 'focus-40hz' ? 0.35 : 0.2;
      osc.connect(g);
      g.connect(master);
      osc.start();
      return osc;
    });

    this.stopCurrent = () => {
      oscs.forEach((o) => {
        try {
          o.stop();
          o.disconnect();
        } catch {
          // Ignore teardown error
        }
      });
      try {
        master.disconnect();
      } catch {
        // Ignore teardown error
      }
    };
    return true;
  }

  public setVolume(vol: number): void {
    if (this.gainNode) {
      this.gainNode.gain.value = Math.max(0, Math.min(0.5, vol));
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public playTone(
    freqHz: number,
    durationSec = 0.22,
    peakGain = 0.12,
    type: OscillatorType = 'triangle',
    delaySec = 0,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqHz, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(Math.max(0.001, peakGain), now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  public playBell(): void {
    this.playTone(587.33, 0.35, 0.14, 'sine', 0);
    this.playTone(880, 0.55, 0.12, 'sine', 0.14);
  }
}

export const focusAudioEngine = new FocusAudioEngine();

export interface ChartPoint {
  label: string;
  value: number;
  color: string;
}

export interface ChartSpec {
  title: string;
  subtitle: string;
  defaultMode: 'bar' | 'line' | 'donut';
  points: ChartPoint[];
}

export function generateChartSpec(rawInput: string, docs: DocumentItem[] = []): ChartSpec {
  const clean = rawInput.trim();

  // Extract optional title prefix before ":" when inline key=val data exists
  const colonIdx = clean.indexOf(':');
  const titleCandidate = colonIdx > 0 && colonIdx < 48 ? clean.slice(0, colonIdx).trim() : '';
  const dataSegment = colonIdx > 0 ? clean.slice(colonIdx + 1) : clean;

  // Match inline pairs like "Jan=42, Feb=58, Mar=91" or "React 78, Vue 42"
  const pairRegex = /([A-Za-z0-9_-]{1,18})\s*(?:=|:|\s)\s*(-?\d+(?:\.\d+)?)/g;
  const parsed: ChartPoint[] = [];
  let m: RegExpExecArray | null;
  while ((m = pairRegex.exec(dataSegment)) !== null) {
    const val = Number(m[2]);
    if (Number.isFinite(val)) {
      parsed.push({
        label: m[1],
        value: Math.max(0, val),
        color: BRANCH_COLORS[parsed.length % BRANCH_COLORS.length],
      });
    }
  }

  if (parsed.length >= 2) {
    return {
      title: titleCandidate || 'Interactive Data Chart',
      subtitle: `${parsed.length} data points · Switch views below`,
      defaultMode: 'bar',
      points: parsed.slice(0, 8),
    };
  }

  // Parse attached CSV numeric column automatically
  const csvDoc = docs.find((d) => d.ext === 'csv');
  if (csvDoc) {
    const lines = csvDoc.textContent.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length >= 2) {
      const csvPoints: ChartPoint[] = [];
      for (let i = 1; i < Math.min(lines.length, 9); i += 1) {
        const cols = lines[i].split(',').map((c) => c.trim());
        const num = Number(cols[1]);
        if (cols[0] && Number.isFinite(num)) {
          csvPoints.push({
            label: cols[0].slice(0, 14),
            value: Math.max(0, num),
            color: BRANCH_COLORS[csvPoints.length % BRANCH_COLORS.length],
          });
        }
      }
      if (csvPoints.length >= 2) {
        return {
          title: `CSV Insights: ${csvDoc.name}`,
          subtitle: `Visualized from ${csvPoints.length} rows`,
          defaultMode: 'bar',
          points: csvPoints,
        };
      }
    }
  }

  const lower = clean.toLowerCase();
  if (lower.includes('study') || lower.includes('recall') || lower.includes('learning')) {
    return {
      title: 'Study Retention by Technique (%)',
      subtitle: 'Active vs Passive Learning Comparison',
      defaultMode: 'bar',
      points: [
        { label: 'Re-reading', value: 24, color: BRANCH_COLORS[4] },
        { label: 'Highlighting', value: 30, color: BRANCH_COLORS[5] },
        { label: 'Mind-Mapping', value: 64, color: BRANCH_COLORS[2] },
        { label: 'Active Recall', value: 82, color: BRANCH_COLORS[0] },
        { label: 'Spaced Rep', value: 91, color: BRANCH_COLORS[1] },
      ],
    };
  }

  return {
    title: clean || 'Developer Productivity Boost with AI (%)',
    subtitle: 'Interactive Bar · Line · Donut Explorer',
    defaultMode: 'bar',
    points: [
      { label: 'Boilerplate', value: 78, color: BRANCH_COLORS[0] },
      { label: 'Debugging', value: 64, color: BRANCH_COLORS[1] },
      { label: 'Unit Tests', value: 72, color: BRANCH_COLORS[2] },
      { label: 'Docs Q&A', value: 86, color: BRANCH_COLORS[3] },
      { label: 'Refactoring', value: 59, color: BRANCH_COLORS[5] },
    ],
  };
}

export interface BugHuntChallengeSpec {
  roundIndex: number;
  title: string;
  language: string;
  lines: string[];
  bugLineIndex: number;
  hint: string;
  explanation: string;
}

const BUG_HUNT_POOL: Array<Omit<BugHuntChallengeSpec, 'roundIndex'>> = [
  {
    title: 'Silent HTTP Error in fetch()',
    language: 'TypeScript',
    lines: [
      'async function getUser(id: string) {',
      '  const res = await fetch(`/api/users/${id}`);',
      '  const data = await res.json();',
      '  return data.name ?? "Guest";',
      '}',
    ],
    bugLineIndex: 2,
    hint: 'What happens if the server responds with HTTP 404 or 500?',
    explanation:
      'fetch() does not reject on 4xx/5xx HTTP errors! You must check `if (!res.ok) throw new Error(...)` before calling `res.json()`.',
  },
  {
    title: 'Mutable Default Argument Trap',
    language: 'Python',
    lines: [
      'def add_tag(tag, bucket=[]):',
      '    bucket.append(tag)',
      '    return bucket',
      '',
      'print(add_tag("ai"), add_tag("ml"))',
    ],
    bugLineIndex: 0,
    hint: 'Watch how Python evaluates default values when defining the function.',
    explanation:
      'Default list `bucket=[]` is created once at function definition time and shared across calls! Use `bucket=None` and initialize `bucket = []` inside.',
  },
  {
    title: 'React Stale Closure Counter',
    language: 'TSX',
    lines: [
      'function incrementTwice() {',
      '  setCount(count + 1);',
      '  setCount(count + 1);',
      '}',
    ],
    bugLineIndex: 2,
    hint: 'Both updates read the same render snapshot of `count`.',
    explanation:
      'Calling `setCount(count + 1)` twice batches with the stale `count`. Use functional updaters: `setCount(c => c + 1)`.',
  },
  {
    title: 'SQL Aggregate Filter Mistake',
    language: 'SQL',
    lines: [
      'SELECT user_id, COUNT(*) AS orders',
      'FROM orders',
      'WHERE COUNT(*) > 5',
      'GROUP BY user_id;',
    ],
    bugLineIndex: 2,
    hint: 'Can WHERE inspect grouped totals before GROUP BY runs?',
    explanation:
      '`WHERE` filters rows before grouping; aggregate conditions like `COUNT(*) > 5` belong in a `HAVING` clause after `GROUP BY`.',
  },
  {
    title: 'Binary Search Midpoint Overflow',
    language: 'JavaScript',
    lines: [
      'let left = 0, right = arr.length - 1;',
      'while (left < right) {',
      '  const mid = Math.floor((left + right) / 2);',
      '  if (arr[mid] === target) return mid;',
      '  if (arr[mid] < target) left = mid + 1; else right = mid - 1;',
      '}',
    ],
    bugLineIndex: 1,
    hint: 'Check what happens when `target` sits at the single remaining element where `left === right`.',
    explanation:
      '`while (left < right)` skips checking `left === right`! Use `while (left <= right)` so single-element ranges are checked cleanly.',
  },
];

export function generateBugHuntChallenge(roundOffset = 0): BugHuntChallengeSpec {
  const idx = ((roundOffset % BUG_HUNT_POOL.length) + BUG_HUNT_POOL.length) % BUG_HUNT_POOL.length;
  return {
    roundIndex: idx,
    ...BUG_HUNT_POOL[idx],
  };
}

export interface MusicTrackRow {
  note: string;
  freq: number;
  steps: boolean[];
}

export interface MusicPatternSpec {
  title: string;
  mood: string;
  bpm: number;
  waveform: 'triangle' | 'sine' | 'sawtooth';
  rows: MusicTrackRow[];
}

export function generateMusicPattern(promptRaw: string): MusicPatternSpec {
  const clean = promptRaw.trim() || 'Lo-Fi Obsidian Chill';
  const lower = clean.toLowerCase();

  if (/(cyber|synth|neon|bass|techno|fast|gaming)/.test(lower)) {
    return {
      title: clean,
      mood: 'Cyberpunk Basswave · 118 BPM',
      bpm: 118,
      waveform: 'sawtooth',
      rows: [
        { note: 'A4', freq: 440, steps: [true, false, true, false, true, false, true, false] },
        { note: 'E4', freq: 329.63, steps: [false, true, false, false, false, true, false, true] },
        { note: 'C4', freq: 261.63, steps: [true, false, false, true, true, false, false, false] },
        { note: 'A2', freq: 110, steps: [true, false, true, false, true, false, true, true] },
      ],
    };
  }

  if (/(cosmic|space|ambient|meditat|calm|galaxy|sleep)/.test(lower)) {
    return {
      title: clean,
      mood: 'Cosmic Shimmer Bells · 84 BPM',
      bpm: 84,
      waveform: 'sine',
      rows: [
        { note: 'D5', freq: 587.33, steps: [true, false, false, false, true, false, false, false] },
        { note: 'A4', freq: 440, steps: [false, false, true, false, false, false, true, false] },
        { note: 'F#4', freq: 369.99, steps: [false, true, false, false, false, true, false, false] },
        { note: 'D3', freq: 146.83, steps: [true, false, false, false, false, false, true, false] },
      ],
    };
  }

  return {
    title: clean,
    mood: 'Lo-Fi Coding Chill · 94 BPM',
    bpm: 94,
    waveform: 'triangle',
    rows: [
      { note: 'E5', freq: 659.25, steps: [true, false, false, true, false, false, true, false] },
      { note: 'B4', freq: 493.88, steps: [false, true, false, false, true, false, false, true] },
      { note: 'G4', freq: 392, steps: [true, false, true, false, false, true, false, false] },
      { note: 'C3', freq: 130.81, steps: [true, false, false, false, true, false, false, false] },
    ],
  };
}

export interface PaletteSwatch {
  role: string;
  hex: string;
}

export interface ColorPaletteSpec {
  title: string;
  vibe: string;
  swatches: PaletteSwatch[];
}

export function generateColorPalette(promptRaw: string): ColorPaletteSpec {
  const clean = promptRaw.trim() || 'Obsidian Gold Luxury UI';
  const lower = clean.toLowerCase();

  if (/(cyber|neon|punk|synth|arcade|purple)/.test(lower)) {
    return {
      title: clean,
      vibe: 'Electric Dark Synth UI',
      swatches: [
        { role: '--bg-base', hex: '#090714' },
        { role: '--surface', hex: '#141029' },
        { role: '--primary', hex: '#EC4899' },
        { role: '--accent', hex: '#22D3EE' },
        { role: '--text', hex: '#F8FAFC' },
      ],
    };
  }

  if (/(matcha|emerald|forest|nature|green|eco)/.test(lower)) {
    return {
      title: clean,
      vibe: 'Organic Emerald Contrast',
      swatches: [
        { role: '--bg-base', hex: '#07110E' },
        { role: '--surface', hex: '#0F221C' },
        { role: '--primary', hex: '#10B981' },
        { role: '--accent', hex: '#A3E635' },
        { role: '--text', hex: '#ECFDF5' },
      ],
    };
  }

  if (/(sunset|solar|rose|warm|coral|peach)/.test(lower)) {
    return {
      title: clean,
      vibe: 'Warm Solar Horizon',
      swatches: [
        { role: '--bg-base', hex: '#140B09' },
        { role: '--surface', hex: '#241411' },
        { role: '--primary', hex: '#FB7185' },
        { role: '--accent', hex: '#FBBF24' },
        { role: '--text', hex: '#FFF7ED' },
      ],
    };
  }

  if (/(minimal|clean|light|paper|apple|nord)/.test(lower)) {
    return {
      title: clean,
      vibe: 'Crisp Studio Paper',
      swatches: [
        { role: '--bg-base', hex: '#F6F4EF' },
        { role: '--surface', hex: '#FFFFFF' },
        { role: '--primary', hex: '#18181B' },
        { role: '--accent', hex: '#D97706' },
        { role: '--text', hex: '#27272A' },
      ],
    };
  }

  return {
    title: clean,
    vibe: 'Obsidian Amber Precision',
    swatches: [
      { role: '--bg-base', hex: '#0B0C0F' },
      { role: '--surface', hex: '#171921' },
      { role: '--primary', hex: '#F59E0B' },
      { role: '--accent', hex: '#10B981' },
      { role: '--text', hex: '#F3F4F6' },
    ],
  };
}

export interface ChatFlashcardsSpec {
  title: string;
  topic: string;
  cards: Array<{ front: string; back: string; tag: string }>;
}

export interface MemoryPairItem {
  pairId: string;
  emoji: string;
  label: string;
}

export interface MemoryGameSpec {
  title: string;
  subtitle: string;
  pairs: MemoryPairItem[];
}

export function generateMemoryGameSpec(themeRaw: string): MemoryGameSpec {
  const clean = themeRaw.trim() || 'Tech & AI Stack';
  const lower = clean.toLowerCase();

  if (/(space|cosmos|galaxy|planet|star)/.test(lower)) {
    return {
      title: clean,
      subtitle: 'Flip two cards to match all 6 cosmic pairs',
      pairs: [
        { pairId: 'nebula', emoji: '🌌', label: 'Nebula' },
        { pairId: 'rocket', emoji: '🚀', label: 'Orbit' },
        { pairId: 'saturn', emoji: '🪐', label: 'Saturn' },
        { pairId: 'comet', emoji: '☄️', label: 'Comet' },
        { pairId: 'telescope', emoji: '🔭', label: 'Lens' },
        { pairId: 'moon', emoji: '🌙', label: 'Lunar' },
      ],
    };
  }

  return {
    title: clean,
    subtitle: 'Flip two cards to match all 6 pairs cleanly',
    pairs: [
      { pairId: 'react', emoji: '⚛️', label: 'React' },
      { pairId: 'python', emoji: '🐍', label: 'Python' },
      { pairId: 'vite', emoji: '⚡', label: 'Vite' },
      { pairId: 'ai', emoji: '🧠', label: 'Neural' },
      { pairId: 'git', emoji: '🌿', label: 'Branch' },
      { pairId: 'cloud', emoji: '☁️', label: 'Cloud' },
    ],
  };
}

export interface GradientSpec {
  title: string;
  angle: number;
  colorA: string;
  colorB: string;
  colorC: string;
}

export function generateGradientSpec(promptRaw: string): GradientSpec {
  const clean = promptRaw.trim() || 'Obsidian Amber Glow';
  const lower = clean.toLowerCase();

  if (/(cyber|neon|punk|synth|arcade)/.test(lower)) {
    return { title: clean, angle: 135, colorA: '#090714', colorB: '#EC4899', colorC: '#06B6D4' };
  }
  if (/(emerald|forest|mint|aurora|green)/.test(lower)) {
    return { title: clean, angle: 125, colorA: '#04120E', colorB: '#10B981', colorC: '#38BDF8' };
  }
  if (/(sunset|solar|rose|fire|warm)/.test(lower)) {
    return { title: clean, angle: 140, colorA: '#1F0A0A', colorB: '#F43F5E', colorC: '#F59E0B' };
  }
  return { title: clean, angle: 135, colorA: '#0B0C0F', colorB: '#F59E0B', colorC: '#10B981' };
}

export interface BreatheSpec {
  title: string;
  inhaleSec: number;
  holdSec: number;
  exhaleSec: number;
  mantra: string;
}

export function generateBreatheSpec(modeRaw: string): BreatheSpec {
  const clean = modeRaw.trim();
  const lower = clean.toLowerCase();
  if (/(energy|quick|wake|boost)/.test(lower)) {
    return {
      title: clean || 'Energizing Reset Breath',
      inhaleSec: 4,
      holdSec: 2,
      exhaleSec: 4,
      mantra: 'Clear focus, steady energy.',
    };
  }
  if (/(sleep|deep|night|relax)/.test(lower)) {
    return {
      title: clean || '4-7-8 Deep Unwind',
      inhaleSec: 4,
      holdSec: 7,
      exhaleSec: 8,
      mantra: 'Release tension with every exhale.',
    };
  }
  return {
    title: clean || '4-4-6 Calm Study Rhythm',
    inhaleSec: 4,
    holdSec: 4,
    exhaleSec: 6,
    mantra: 'One calm breath before your next breakthrough.',
  };
}

export interface SketchSpec {
  title: string;
  preset: 'bot' | 'heart' | 'rocket' | 'blank';
  pixels: string[];
}

function buildPresetPixels(preset: SketchSpec['preset']): string[] {
  const cells = Array<string>(256).fill('');
  const put = (x: number, y: number, col: string) => {
    if (x >= 0 && x < 16 && y >= 0 && y < 16) cells[y * 16 + x] = col;
  };
  if (preset === 'heart') {
    const rows = [
      '....XX....XX....',
      '...XXXX..XXXX...',
      '..XXXXXXXXXXXX..',
      '..XXXXXXXXXXXX..',
      '..XXXXXXXXXXXX..',
      '...XXXXXXXXXX...',
      '....XXXXXXXX....',
      '.....XXXXXX.....',
      '......XXXX......',
      '.......XX.......',
    ];
    rows.forEach((r, ry) => {
      for (let x = 0; x < 16; x += 1) {
        if (r[x] === 'X') put(x, ry + 3, ry < 3 ? '#fb7185' : '#ec4899');
      }
    });
    return cells;
  }
  if (preset === 'rocket') {
    const coords: Array<[number, number, string]> = [
      [7, 2, '#f59e0b'], [8, 2, '#f59e0b'],
      [6, 3, '#f8fafc'], [7, 3, '#f8fafc'], [8, 3, '#f8fafc'], [9, 3, '#f8fafc'],
      [6, 4, '#f8fafc'], [7, 4, '#22d3ee'], [8, 4, '#22d3ee'], [9, 4, '#f8fafc'],
      [6, 5, '#f8fafc'], [7, 5, '#22d3ee'], [8, 5, '#22d3ee'], [9, 5, '#f8fafc'],
      [5, 6, '#f59e0b'], [6, 6, '#f8fafc'], [7, 6, '#f8fafc'], [8, 6, '#f8fafc'], [9, 6, '#f8fafc'], [10, 6, '#f59e0b'],
      [5, 7, '#f59e0b'], [6, 7, '#f8fafc'], [7, 7, '#f8fafc'], [8, 7, '#f8fafc'], [9, 7, '#f8fafc'], [10, 7, '#f59e0b'],
      [4, 8, '#ef4444'], [6, 8, '#10b981'], [7, 8, '#f8fafc'], [8, 8, '#f8fafc'], [9, 8, '#10b981'], [11, 8, '#ef4444'],
      [7, 9, '#f59e0b'], [8, 9, '#f59e0b'],
      [7, 10, '#fbbf24'], [8, 10, '#fbbf24'],
    ];
    coords.forEach(([x, y, c]) => put(x, y, c));
    return cells;
  }
  if (preset === 'bot') {
    for (let x = 4; x <= 11; x += 1) {
      put(x, 3, '#f59e0b');
      put(x, 10, '#f59e0b');
    }
    for (let y = 4; y <= 9; y += 1) {
      put(4, y, '#f59e0b');
      put(11, y, '#f59e0b');
    }
    put(6, 5, '#10b981'); put(9, 5, '#10b981');
    put(6, 8, '#fbbf24'); put(7, 8, '#fbbf24'); put(8, 8, '#fbbf24'); put(9, 8, '#fbbf24');
    put(7, 1, '#22d3ee'); put(8, 1, '#22d3ee');
    put(7, 2, '#f59e0b'); put(8, 2, '#f59e0b');
    return cells;
  }
  return cells;
}

export function getSketchPresetPixels(preset: SketchSpec['preset']): string[] {
  return buildPresetPixels(preset);
}

export function generateSketchSpec(promptRaw: string): SketchSpec {
  const clean = promptRaw.trim() || 'Aura Pixel Bot';
  const lower = clean.toLowerCase();
  const preset: SketchSpec['preset'] = /(blank|empty|clear|canvas)/.test(lower)
    ? 'blank'
    : /(heart|love|valentine)/.test(lower)
      ? 'heart'
      : /(rocket|space|ship|launch)/.test(lower)
        ? 'rocket'
        : 'bot';
  return {
    title: clean,
    preset,
    pixels: buildPresetPixels(preset),
  };
}

export type BoardColumn = 'todo' | 'doing' | 'done';

export interface BoardTask {
  id: string;
  text: string;
  col: BoardColumn;
  tag: string;
}

export interface BoardSpec {
  title: string;
  subtitle: string;
  tasks: BoardTask[];
}

export function generateBoardSpec(promptRaw: string, docs: DocumentItem[] = []): BoardSpec {
  const clean = promptRaw.trim() || (docs[0] ? `Docs Sprint: ${docs[0].name}` : 'Launch Project Sprint');
  const lower = clean.toLowerCase();

  if (/(study|dsa|exam|prep|interview)/.test(lower)) {
    return {
      title: clean,
      subtitle: 'Move cards across columns as you complete milestones',
      tasks: [
        { id: 't1', text: 'Arrays & Two Pointers (5 drills)', col: 'done', tag: 'Core' },
        { id: 't2', text: 'Recursion & Trees flashcards', col: 'doing', tag: 'Study' },
        { id: 't3', text: 'Timed Quiz Battle > 80%', col: 'todo', tag: 'Test' },
        { id: 't4', text: 'Build 1 portfolio UI in Canvas', col: 'todo', tag: 'Build' },
      ],
    };
  }

  return {
    title: clean,
    subtitle: 'Click arrows to move tasks or add new cards below',
    tasks: [
      { id: 't1', text: `Scope MVP goals for ${clean}`, col: 'done', tag: 'Plan' },
      { id: 't2', text: 'Design dark obsidian UI & layout', col: 'doing', tag: 'Design' },
      { id: 't3', text: 'Write unit + integration tests', col: 'todo', tag: 'QA' },
      { id: 't4', text: 'Deploy live & verify production', col: 'todo', tag: 'Ship' },
    ],
  };
}

export interface TypingChallengeSpec {
  id: number;
  title: string;
  language: string;
  snippet: string;
}

const TYPING_SNIPPETS: Array<Omit<TypingChallengeSpec, 'id'>> = [
  {
    title: 'Safe Async Fetch',
    language: 'TypeScript',
    snippet: 'const res = await fetch(url); if (!res.ok) throw new Error(res.statusText);',
  },
  {
    title: 'React Cleanup Hook',
    language: 'TSX',
    snippet: 'useEffect(() => { const id = setInterval(tick, 1000); return () => clearInterval(id); }, []);',
  },
  {
    title: 'Python List Comp',
    language: 'Python',
    snippet: 'squares = [n * n for n in nums if n % 2 == 0]',
  },
  {
    title: 'Clean Binary Search',
    language: 'JavaScript',
    snippet: 'while (left <= right) { const mid = (left + right) >> 1; if (arr[mid] === target) return mid; }',
  },
];

export function generateTypingChallenge(seedOffset = 0): TypingChallengeSpec {
  const idx = ((seedOffset % TYPING_SNIPPETS.length) + TYPING_SNIPPETS.length) % TYPING_SNIPPETS.length;
  return { id: idx, ...TYPING_SNIPPETS[idx] };
}

const SURPRISE_PROMPTS = [
  '/art Aurora Over Obsidian Peaks',
  '/draw Pixel Cyber Rocket',
  '/board Hackathon Launch Sprint',
  '/typing 0',
  '/music Lo-Fi Coding Chill',
  '/palette Neon Cyberpunk UI',
  '/mindmap Generative AI Engineering',
  '/story Signal from Kepler-442',
  '/chart Study Retention',
  '/game 0',
  '/flashcards react',
  '/memory Space Discovery',
  '/gradient Cyber Sunset Glass',
  '/breathe Calm Study Focus',
];

export function pickSurprisePrompt(): string {
  return SURPRISE_PROMPTS[Math.floor(Math.random() * SURPRISE_PROMPTS.length)];
}

export function downloadSvgAsPng(
  svgMarkup: string,
  filename: string,
  width = 1280,
  height = 720,
): void {
  if (typeof window === 'undefined' || typeof Image === 'undefined') return;
  const svgBlob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);
  const img = new Image();

  img.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#0b0c0f';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob((pngBlob) => {
        if (pngBlob) {
          const pngUrl = URL.createObjectURL(pngBlob);
          const a = document.createElement('a');
          a.href = pngUrl;
          a.download = `${filename}.png`;
          a.click();
          URL.revokeObjectURL(pngUrl);
        }
        URL.revokeObjectURL(url);
      }, 'image/png');
    } else {
      URL.revokeObjectURL(url);
    }
  };
  img.onerror = () => URL.revokeObjectURL(url);
  img.src = url;
}
