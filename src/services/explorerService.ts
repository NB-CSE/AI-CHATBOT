export interface WikiResult {
  title: string;
  description?: string;
  extract: string;
  url: string;
  thumbnail?: string;
  source: 'live' | 'fallback';
}

export interface DictionaryResult {
  word: string;
  phonetic?: string;
  meanings: {
    partOfSpeech: string;
    definitions: { definition: string; example?: string }[];
  }[];
  sourceUrl: string;
  source: 'live' | 'fallback';
}

export interface WeatherResult {
  location: string;
  country: string;
  temperatureC: number;
  windKmh: number;
  humidity?: number;
  condition: string;
  sourceUrl: string;
  source: 'live' | 'fallback';
}

function weatherCodeToLabel(code: number): string {
  if (code === 0) return 'Clear sky';
  if (code <= 3) return 'Partly cloudy';
  if (code <= 48) return 'Foggy';
  if (code <= 67) return 'Rain';
  if (code <= 77) return 'Snow';
  if (code <= 82) return 'Rain showers';
  if (code <= 99) return 'Thunderstorm';
  return 'Variable conditions';
}

async function fetchWithTimeout(
  url: string,
  externalSignal?: AbortSignal,
  timeoutMs = 6500,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const onExternalAbort = () => controller.abort();
  externalSignal?.addEventListener('abort', onExternalAbort, { once: true });

  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
    externalSignal?.removeEventListener('abort', onExternalAbort);
  }
}

export async function lookupWikipedia(
  query: string,
  signal?: AbortSignal,
): Promise<{ data?: WikiResult; error?: string }> {
  const clean = query.trim();
  if (!clean) return { error: 'Enter a topic to look up on Wikipedia.' };

  try {
    const searchUrl = `https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(clean)}&limit=1&namespace=0&format=json&origin=*`;
    const searchResp = await fetchWithTimeout(searchUrl, signal);
    if (!searchResp.ok) throw new Error(`Wikipedia search failed (${searchResp.status})`);
    const searchJson = (await searchResp.json()) as [string, string[], string[], string[]];
    const bestTitle = searchJson[1]?.[0] || clean;

    const summaryUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(bestTitle)}`;
    const sumResp = await fetchWithTimeout(summaryUrl, signal);
    if (!sumResp.ok) throw new Error(`No Wikipedia article found for "${clean}".`);
    const data = (await sumResp.json()) as {
      title: string;
      description?: string;
      extract?: string;
      thumbnail?: { source: string };
      content_urls?: { desktop?: { page?: string } };
    };

    return {
      data: {
        title: data.title,
        description: data.description,
        extract: data.extract || 'No extract available.',
        thumbnail: data.thumbnail?.source,
        url:
          data.content_urls?.desktop?.page ||
          `https://en.wikipedia.org/wiki/${encodeURIComponent(data.title.replace(/\s+/g, '_'))}`,
        source: 'live',
      },
    };
  } catch (err) {
    return {
      error:
        err instanceof Error
          ? `Live Wikipedia service unavailable (${err.message}). Verify internet connectivity or open Wikipedia directly.`
          : 'Live Wikipedia service unavailable.',
    };
  }
}

export async function lookupDictionary(
  word: string,
  signal?: AbortSignal,
): Promise<{ data?: DictionaryResult; error?: string }> {
  const clean = word.trim().toLowerCase();
  if (!clean) return { error: 'Enter an English word to look up.' };

  try {
    const url = `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(clean)}`;
    const resp = await fetchWithTimeout(url, signal);
    if (!resp.ok) {
      throw new Error(resp.status === 404 ? `Word "${clean}" not found.` : `Dictionary error (${resp.status})`);
    }
    const json = (await resp.json()) as Array<{
      word: string;
      phonetic?: string;
      phonetics?: Array<{ text?: string }>;
      meanings: Array<{
        partOfSpeech: string;
        definitions: Array<{ definition: string; example?: string }>;
      }>;
      sourceUrls?: string[];
    }>;

    const first = json[0];
    const phonetic = first.phonetic || first.phonetics?.find((p) => p.text)?.text;

    return {
      data: {
        word: first.word,
        phonetic,
        meanings: first.meanings.slice(0, 4).map((m) => ({
          partOfSpeech: m.partOfSpeech,
          definitions: m.definitions.slice(0, 3),
        })),
        sourceUrl: first.sourceUrls?.[0] || `https://en.wiktionary.org/wiki/${encodeURIComponent(clean)}`,
        source: 'live',
      },
    };
  } catch (err) {
    return {
      error:
        err instanceof Error
          ? `Dictionary lookup unavailable: ${err.message}`
          : 'Dictionary service unavailable.',
    };
  }
}

export async function lookupWeather(
  city: string,
  signal?: AbortSignal,
): Promise<{ data?: WeatherResult; error?: string }> {
  const clean = city.trim();
  if (!clean) return { error: 'Enter a city name to check current weather.' };

  try {
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(clean)}&count=1&language=en&format=json`;
    const geoResp = await fetchWithTimeout(geoUrl, signal);
    if (!geoResp.ok) throw new Error(`Geocoding failed (${geoResp.status})`);
    const geoJson = (await geoResp.json()) as {
      results?: Array<{ name: string; country?: string; latitude: number; longitude: number }>;
    };

    const place = geoJson.results?.[0];
    if (!place) {
      return { error: `No location matched "${clean}". Try a major city name.` };
    }

    const wxUrl = `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code`;
    const wxResp = await fetchWithTimeout(wxUrl, signal);
    if (!wxResp.ok) throw new Error(`Weather forecast failed (${wxResp.status})`);
    const wxJson = (await wxResp.json()) as {
      current?: {
        temperature_2m: number;
        relative_humidity_2m?: number;
        wind_speed_10m: number;
        weather_code: number;
      };
    };

    if (!wxJson.current) {
      throw new Error('Weather data missing from response.');
    }

    return {
      data: {
        location: place.name,
        country: place.country || '',
        temperatureC: wxJson.current.temperature_2m,
        humidity: wxJson.current.relative_humidity_2m,
        windKmh: wxJson.current.wind_speed_10m,
        condition: weatherCodeToLabel(wxJson.current.weather_code),
        sourceUrl: 'https://open-meteo.com/',
        source: 'live',
      },
    };
  } catch (err) {
    return {
      error:
        err instanceof Error
          ? `Weather service unavailable: ${err.message}`
          : 'Weather service unavailable.',
    };
  }
}
