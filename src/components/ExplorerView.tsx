import { useState } from 'react';
import { BookMarked, CloudSun, ExternalLink, Globe, Search } from 'lucide-react';
import {
  DictionaryResult,
  lookupDictionary,
  lookupWeather,
  lookupWikipedia,
  WeatherResult,
  WikiResult,
} from '../services/explorerService';

export function ExplorerView() {
  const [wikiQuery, setWikiQuery] = useState('Artificial intelligence');
  const [wikiLoading, setWikiLoading] = useState(false);
  const [wikiResult, setWikiResult] = useState<WikiResult | null>(null);
  const [wikiError, setWikiError] = useState<string | null>(null);

  const [dictWord, setDictWord] = useState('serendipity');
  const [dictLoading, setDictLoading] = useState(false);
  const [dictResult, setDictResult] = useState<DictionaryResult | null>(null);
  const [dictError, setDictError] = useState<string | null>(null);

  const [city, setCity] = useState('Bengaluru');
  const [wxLoading, setWxLoading] = useState(false);
  const [wxResult, setWxResult] = useState<WeatherResult | null>(null);
  const [wxError, setWxError] = useState<string | null>(null);

  const runWiki = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const q = wikiQuery.trim();
    if (!q) {
      setWikiError('Enter a topic before searching Wikipedia.');
      setWikiResult(null);
      return;
    }
    setWikiLoading(true);
    setWikiError(null);
    const res = await lookupWikipedia(q);
    if (res.data) {
      setWikiResult(res.data);
    } else if (res.error) {
      setWikiResult(null);
      setWikiError(res.error);
    }
    setWikiLoading(false);
  };

  const runDictionary = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const w = dictWord.trim();
    if (!w) {
      setDictError('Enter an English word before looking up.');
      setDictResult(null);
      return;
    }
    setDictLoading(true);
    setDictError(null);
    const res = await lookupDictionary(w);
    if (res.data) {
      setDictResult(res.data);
    } else if (res.error) {
      setDictResult(null);
      setDictError(res.error);
    }
    setDictLoading(false);
  };

  const runWeather = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const c = city.trim();
    if (!c) {
      setWxError('Enter a city name to check live weather.');
      setWxResult(null);
      return;
    }
    setWxLoading(true);
    setWxError(null);
    const res = await lookupWeather(c);
    if (res.data) {
      setWxResult(res.data);
    } else if (res.error) {
      setWxResult(null);
      setWxError(res.error);
    }
    setWxLoading(false);
  };

  return (
    <div style={{ maxWidth: 1180, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">Live Explorer</h1>
          <p className="page-subtitle">
            Query Wikipedia summaries, English dictionary definitions, and live city weather with verified source links and graceful offline error handling.
          </p>
        </div>
      </div>

      <div className="grid-3" style={{ alignItems: 'start' }}>
        <div className="card">
          <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Globe size={18} /> Wikipedia Lookup
          </h3>
          <form onSubmit={(e) => void runWiki(e)} style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
            <input
              aria-label="Wikipedia topic"
              className="input"
              value={wikiQuery}
              onChange={(e) => setWikiQuery(e.target.value)}
              placeholder="Search topic..."
            />
            <button type="submit" className="btn btn-primary" disabled={wikiLoading}>
              <Search size={14} />
            </button>
          </form>

          {wikiError && <div className="status-banner error">{wikiError}</div>}

          {wikiResult ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ fontWeight: 700, fontSize: 16 }}>{wikiResult.title}</div>
              {wikiResult.description && (
                <span className="badge badge-accent">{wikiResult.description}</span>
              )}
              <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-secondary)' }}>
                {wikiResult.extract}
              </p>
              <a
                href={wikiResult.url}
                target="_blank"
                rel="noopener noreferrer"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 13 }}
              >
                Read full Wikipedia article <ExternalLink size={13} />
              </a>
            </div>
          ) : (
            <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              Enter any topic and press Search to load a live Wikipedia summary.
            </div>
          )}
        </div>

        <div className="card">
          <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <BookMarked size={18} /> Dictionary Lookup
          </h3>
          <form onSubmit={(e) => void runDictionary(e)} style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
            <input
              aria-label="Dictionary word"
              className="input"
              value={dictWord}
              onChange={(e) => setDictWord(e.target.value)}
              placeholder="Look up English word..."
            />
            <button type="submit" className="btn btn-primary" disabled={dictLoading}>
              <Search size={14} />
            </button>
          </form>

          {dictError && <div className="status-banner error">{dictError}</div>}

          {dictResult ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                <strong style={{ fontSize: 17 }}>{dictResult.word}</strong>
                {dictResult.phonetic && (
                  <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>{dictResult.phonetic}</span>
                )}
              </div>
              {dictResult.meanings.map((m, idx) => (
                <div key={idx}>
                  <span className="badge">{m.partOfSpeech}</span>
                  <ul style={{ margin: '6px 0 0', paddingLeft: 18, fontSize: 13, color: 'var(--text-secondary)' }}>
                    {m.definitions.map((d, di) => (
                      <li key={di} style={{ marginBottom: 4 }}>
                        {d.definition}
                        {d.example && (
                          <div style={{ fontStyle: 'italic', color: 'var(--text-muted)' }}>
                            “{d.example}”
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              <a
                href={dictResult.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 13 }}
              >
                Dictionary Source <ExternalLink size={13} />
              </a>
            </div>
          ) : (
            <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              Look up definitions, parts of speech, phonetics, and usage examples.
            </div>
          )}
        </div>

        <div className="card">
          <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <CloudSun size={18} /> Live Weather
          </h3>
          <form onSubmit={(e) => void runWeather(e)} style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
            <input
              aria-label="City name"
              className="input"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Enter city name..."
            />
            <button type="submit" className="btn btn-primary" disabled={wxLoading}>
              <Search size={14} />
            </button>
          </form>

          {wxError && <div className="status-banner error">{wxError}</div>}

          {wxResult ? (
            <div
              style={{
                padding: 14,
                borderRadius: 12,
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border-subtle)',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <div style={{ fontWeight: 700, fontSize: 16 }}>
                {wxResult.location}
                {wxResult.country ? `, ${wxResult.country}` : ''}
              </div>
              <div style={{ fontSize: 30, fontWeight: 800, color: 'var(--accent-hover)' }}>
                {wxResult.temperatureC}°C
              </div>
              <div style={{ fontSize: 13.5 }}>{wxResult.condition}</div>
              <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                Wind: {wxResult.windKmh} km/h
                {wxResult.humidity !== undefined ? ` · Humidity: ${wxResult.humidity}%` : ''}
              </div>
              <a
                href={wxResult.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 13 }}
              >
                Source: Open-Meteo <ExternalLink size={13} />
              </a>
            </div>
          ) : (
            <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              Check current temperature, humidity, wind, and sky conditions for any city.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
