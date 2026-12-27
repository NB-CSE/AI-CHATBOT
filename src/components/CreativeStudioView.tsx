import DOMPurify from 'dompurify';
import { Download, Headphones, Image as ImageIcon, Palette, RefreshCw, Send, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useId, useMemo, useState } from 'react';
import {
  ART_PALETTES,
  ArtStyle,
  downloadSvgAsPng,
  focusAudioEngine,
  FocusSoundPreset,
  generateArtSpec,
  GenerativeArtSpec,
  pickSurprisePrompt,
  renderArtSvgMarkup,
} from '../services/creativeService';

interface CreativeStudioViewProps {
  initialArt?: GenerativeArtSpec | null;
  onSendCreativePrompt: (prompt: string) => void;
}

const ART_STYLES: Array<{ id: ArtStyle; label: string }> = [
  { id: 'nebula', label: 'Nebula' },
  { id: 'aurora', label: 'Aurora' },
  { id: 'mandala', label: 'Mandala' },
  { id: 'cityscape', label: 'Cyber City' },
  { id: 'mountain', label: 'Mountain Dawn' },
  { id: 'neural', label: 'Neural Mesh' },
];

const SOUND_PRESETS: Array<{ id: FocusSoundPreset; label: string }> = [
  { id: 'off', label: 'Muted' },
  { id: 'rain', label: 'Soft Rain' },
  { id: 'warm-pad', label: 'Warm Synth Pad' },
  { id: 'focus-40hz', label: '40Hz Deep Focus' },
];

export function CreativeStudioView({ initialArt, onSendCreativePrompt }: CreativeStudioViewProps) {
  const [artSpec, setArtSpec] = useState<GenerativeArtSpec>(
    () => initialArt ?? generateArtSpec('Obsidian Cosmic AI Constellation'),
  );
  const [soundPreset, setSoundPreset] = useState<FocusSoundPreset>(() =>
    focusAudioEngine.getPreset(),
  );
  const [volume, setVolume] = useState(0.16);

  const uid = useId();

  useEffect(() => {
    if (initialArt) {
      setArtSpec(initialArt);
    }
  }, [initialArt]);

  const safeSvg = useMemo(
    () =>
      DOMPurify.sanitize(renderArtSvgMarkup(artSpec, uid), {
        USE_PROFILES: { svg: true, svgFilters: true },
      }),
    [artSpec, uid],
  );

  const handleSelectSound = (preset: FocusSoundPreset) => {
    if (preset === 'off' || preset === soundPreset) {
      focusAudioEngine.stop();
      setSoundPreset('off');
      return;
    }
    const ok = focusAudioEngine.start(preset, volume);
    setSoundPreset(ok ? preset : 'off');
  };

  const downloadArtSvg = () => {
    const blob = new Blob([safeSvg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `auramind-studio-${artSpec.style}-${artSpec.seed}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Palette size={20} color="var(--accent-text)" /> Creative Lab & Soundscape
          </h1>
          <p className="page-subtitle">
            Procedural SVG art synthesis, interactive concept maps, branching stories, and focus synth.
          </p>
        </div>
      </div>

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="field" style={{ marginBottom: 0 }}>
          <label htmlFor="art-prompt-input">Artwork Title / Scene Prompt</label>
          <input
            id="art-prompt-input"
            className="input"
            value={artSpec.prompt}
            onChange={(e) => setArtSpec((s) => ({ ...s, prompt: e.target.value }))}
            placeholder="e.g., Neon Cyberpunk Horizon, Cosmic Nebula..."
          />
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {ART_STYLES.map((st) => (
            <button
              key={st.id}
              type="button"
              className={`smart-chip ${artSpec.style === st.id ? 'btn-primary' : ''}`}
              onClick={() => setArtSpec((s) => ({ ...s, style: st.id }))}
            >
              {st.label}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {ART_PALETTES.map((pal) => (
            <button
              key={pal.id}
              type="button"
              className={`smart-chip ${artSpec.paletteId === pal.id ? 'btn-primary' : ''}`}
              onClick={() => setArtSpec((s) => ({ ...s, paletteId: pal.id }))}
            >
              {pal.label}
            </button>
          ))}
        </div>

        <div className="art-svg-frame" dangerouslySetInnerHTML={{ __html: safeSvg }} />

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setArtSpec((s) => ({ ...s, seed: s.seed + 251 }))}
          >
            <RefreshCw size={13} /> Remix Seed
          </button>
          <button type="button" className="btn btn-sm" onClick={downloadArtSvg}>
            <Download size={13} /> SVG
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() =>
              downloadSvgAsPng(safeSvg, `auramind-studio-${artSpec.style}-${artSpec.seed}`)
            }
          >
            <ImageIcon size={13} /> HD PNG
          </button>
          <button
            type="button"
            className="btn btn-sm btn-primary"
            onClick={() => onSendCreativePrompt(`/art ${artSpec.prompt}`)}
          >
            <Send size={13} /> Post to Chat
          </button>
        </div>
      </div>

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h4 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 7 }}>
            <Headphones size={16} color="var(--accent-text)" /> Ambient Focus Synth (Offline Web Audio)
          </h4>
          {soundPreset === 'off' ? <VolumeX size={15} /> : <Volume2 size={15} color="var(--emerald)" />}
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {SOUND_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`btn btn-sm ${soundPreset === p.id ? 'btn-primary' : ''}`}
              onClick={() => handleSelectSound(p.id)}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="field" style={{ marginBottom: 0 }}>
          <label htmlFor="synth-volume">Ambient Volume ({Math.round(volume * 200)}%)</label>
          <input
            id="synth-volume"
            type="range"
            min="0.02"
            max="0.4"
            step="0.02"
            value={volume}
            onChange={(e) => {
              const next = Number(e.target.value);
              setVolume(next);
              focusAudioEngine.setVolume(next);
            }}
          />
        </div>
      </div>

      <div className="card">
        <h4 style={{ margin: '0 0 10px', display: 'flex', alignItems: 'center', gap: 6 }}>
          <Sparkles size={15} color="var(--accent-text)" /> Instant Creative Launchers
        </h4>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="smart-chip"
            onClick={() => onSendCreativePrompt('/mindmap Artificial Intelligence')}
          >
            🧠 Mind-Map: AI
          </button>
          <button
            type="button"
            className="smart-chip"
            onClick={() => onSendCreativePrompt('/story Signal from Kepler-442')}
          >
            📖 Interactive Story
          </button>
          <button
            type="button"
            className="smart-chip"
            onClick={() => onSendCreativePrompt('/arena Server Components vs SPA')}
          >
            ⚔️ Persona Arena
          </button>
          <button
            type="button"
            className="smart-chip"
            onClick={() => onSendCreativePrompt('/debate Will AI replace software engineers?')}
          >
            🎙️ AI Debate
          </button>
          <button
            type="button"
            className="smart-chip"
            onClick={() => onSendCreativePrompt('/chart Study Retention')}
          >
            📊 Visual Chart
          </button>
          <button
            type="button"
            className="smart-chip"
            onClick={() => onSendCreativePrompt('/game 0')}
          >
            🐛 Bug Hunt Game
          </button>
          <button
            type="button"
            className="smart-chip"
            onClick={() => onSendCreativePrompt('/music Lo-Fi Coding Chill')}
          >
            🎹 Pocket Synth
          </button>
          <button
            type="button"
            className="smart-chip"
            onClick={() => onSendCreativePrompt('/palette Cyberpunk Dark UI')}
          >
            🎨 Color Palette
          </button>
          <button
            type="button"
            className="smart-chip"
            onClick={() => onSendCreativePrompt('/memory Space Discovery')}
          >
            🧩 Memory Match
          </button>
          <button
            type="button"
            className="smart-chip"
            onClick={() => onSendCreativePrompt('/draw Cyber Pixel Rocket')}
          >
            🖌️ Pixel Draw
          </button>
          <button
            type="button"
            className="smart-chip"
            onClick={() => onSendCreativePrompt('/board Hackathon Launch')}
          >
            📋 Sprint Board
          </button>
          <button
            type="button"
            className="smart-chip"
            onClick={() => onSendCreativePrompt('/typing 0')}
          >
            ⌨️ Speed Type
          </button>
          <button
            type="button"
            className="smart-chip"
            onClick={() => onSendCreativePrompt('/gradient Cyber Sunset Glow')}
          >
            🌈 Gradient Studio
          </button>
          <button
            type="button"
            className="smart-chip"
            onClick={() => onSendCreativePrompt('/breathe Calm Study Focus')}
          >
            🫁 Calm Breathe
          </button>
          <button
            type="button"
            className="smart-chip"
            onClick={() => onSendCreativePrompt(pickSurprisePrompt())}
          >
            🎲 Surprise Me!
          </button>
        </div>
      </div>
    </div>
  );
}
