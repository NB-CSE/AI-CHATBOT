import {
  ChatMessage,
  ComplexityMode,
  DocumentItem,
  KnowledgeEntry,
  KnowledgeMatch,
  LanguageMode,
  PersonalityMode,
  ProviderEntry,
  ProviderSettings,
  TwinConfig,
} from '../types/auramind';
import { summarizeDocumentLocally } from './documentService';
import { lookupDictionary, lookupWeather, lookupWikipedia } from './explorerService';
import { buildAuraSystemPrompt, retrieveKnowledgeMatches } from './knowledgeService';
import { convertUnitValue, solveMathProblem } from './mathService';

export interface StreamAIParams {
  prompt: string;
  history: ChatMessage[];
  providerSettings: ProviderSettings;
  twin: TwinConfig;
  knowledgeBase: KnowledgeEntry[];
  attachedDocs: DocumentItem[];
  language: LanguageMode;
  complexity: ComplexityMode;
  personality: PersonalityMode;
  onToken: (partialText: string) => void;
  signal?: AbortSignal;
}

export interface StreamAIResult {
  content: string;
  kbMatches: KnowledgeMatch[];
  modelUsed: string;
}

function findMatchingDocSnippets(query: string, docs: DocumentItem[]): string[] {
  const tokens = query
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2);

  const findings: string[] = [];
  for (const doc of docs) {
    const lines = doc.textContent
      .split(/\r?\n|(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 12);

    const scored = lines
      .map((line) => {
        const lower = line.toLowerCase();
        const hits = tokens.reduce((acc, t) => acc + (lower.includes(t) ? 1 : 0), 0);
        return { line, hits };
      })
      .filter((item) => item.hits > 0)
      .sort((a, b) => b.hits - a.hits)
      .slice(0, 3);

    if (scored.length > 0) {
      findings.push(
        `**From \`${doc.name}\`:**\n${scored.map((s) => `> ${s.line}`).join('\n')}`,
      );
    } else {
      findings.push(`**Summary of \`${doc.name}\`:**\n${summarizeDocumentLocally(doc, 3)}`);
    }
  }
  return findings;
}

function buildBuiltinResponse(params: {
  prompt: string;
  twin: TwinConfig;
  matchedEntries: KnowledgeEntry[];
  attachedDocs: DocumentItem[];
  language: LanguageMode;
  complexity: ComplexityMode;
  personality: PersonalityMode;
}): string {
  const { prompt, twin, matchedEntries, attachedDocs, language, complexity, personality } = params;
  const trimmed = prompt.trim();
  const lower = trimmed.toLowerCase();

  const parts: string[] = [];

  // 1. Check FAQs
  const faqHit = twin.faqs.find((f) => {
    const qWords = f.question.toLowerCase().split(/\s+/).filter((w) => w.length > 3);
    const hits = qWords.filter((w) => lower.includes(w)).length;
    return hits >= 2;
  });

  if (faqHit) {
    parts.push(`**${twin.name} Twin FAQ Match:**\n${faqHit.answer}`);
  }

  // 2. Knowledge Base Matches
  if (matchedEntries.length > 0) {
    const kbFormatted = matchedEntries
      .map((k) => `### ${k.topic}\n${k.response}`)
      .join('\n\n');
    parts.push(kbFormatted);
  }

  // 3. Attached Document Context
  if (attachedDocs.length > 0) {
    const docSnippets = findMatchingDocSnippets(trimmed, attachedDocs);
    if (docSnippets.length > 0) {
      parts.push(`### Document Insights (${attachedDocs.length} attached)\n${docSnippets.join('\n\n')}`);
    }
  }

  // 4. Unit Conversion Detection (e.g., "convert 100 degC to degF" or "2 GB to MB")
  const unitMatch = trimmed.match(
    /^(?:convert\s+)?(-?\d+(?:\.\d+)?)\s*([a-zA-Z°/]+)\s+(?:to|in|into)\s+([a-zA-Z°/]+)\s*\??$/i,
  );
  if (unitMatch) {
    const [, rawVal, fromU, toU] = unitMatch;
    const cleanFrom = fromU.replace(/^°/, 'deg');
    const cleanTo = toU.replace(/^°/, 'deg');
    try {
      const converted = convertUnitValue(Number(rawVal), cleanFrom, cleanTo);
      parts.push(
        `### Unit Conversion\n**${rawVal} ${cleanFrom}** = \`${converted.formatted} ${cleanTo}\``,
      );
    } catch {
      // Fall through to regular math/chat handling
    }
  }

  // 5. Math Detection
  const cleanedMathCandidate = trimmed
    .replace(/^(solve|calculate|compute|evaluate|find|what is)\s+/i, '')
    .replace(/\?+$/, '')
    .trim();
  const looksLikeMath =
    /[0-9].*[+\-*/^=]/.test(cleanedMathCandidate) ||
    /^d\/d[a-z]\s*\(/i.test(cleanedMathCandidate) ||
    /\b(sqrt|sin|cos|tan|log)\s*\(/i.test(cleanedMathCandidate);

  if (looksLikeMath) {
    const mathRes = solveMathProblem(cleanedMathCandidate);
    if (mathRes.kind !== 'error') {
      parts.push(
        `### Step-by-Step Solution\n**Result:** \`${mathRes.result}\`\n\n${mathRes.steps.map((s) => `- ${s}`).join('\n')}`,
      );
    }
  }

  // 5. Code / Programming Helper
  if (parts.length === 0 && /\b(code|python|javascript|typescript|html|css|sql|react|recursion|async|debug|function)\b/i.test(lower)) {
    if (lower.includes('recursion')) {
      parts.push(
        complexity === 'beginner'
          ? `### Understanding Recursion Simply\nThink of recursion like opening nested Russian dolls: each doll opens a smaller one until you reach the tiniest doll (the **base case**), then you close them back up!\n\n\`\`\`python\ndef countdown(n):\n    if n <= 0:          # Base case: stops recursion\n        print("Done!")\n        return\n    print(n)\n    countdown(n - 1)    # Recursive step\n\ncountdown(3)\n\`\`\``
          : `### Recursion — Call Stack & Complexity\nA recursive function divides a problem into smaller self-similar subproblems until reaching a terminating base case ($O(d)$ stack space for recursion depth $d$).\n\n\`\`\`python\ndef factorial(n: int) -> int:\n    if n < 0:\n        raise ValueError("n must be non-negative")\n    return 1 if n <= 1 else n * factorial(n - 1)\n\`\`\``,
      );
    } else if (lower.includes('sql')) {
      parts.push(
        `### SQL Query Pattern\n\`\`\`sql\nSELECT u.name, COUNT(o.id) AS total_orders, COALESCE(SUM(o.amount), 0) AS total_spent\nFROM users u\nLEFT JOIN orders o ON o.user_id = u.id\nGROUP BY u.id, u.name\nORDER BY total_spent DESC;\n\`\`\`\n- Use \`LEFT JOIN\` so users with zero orders still appear.\n- Add an index on \`orders(user_id)\` for fast joins.`,
      );
    } else {
      parts.push(
        `### ${twin.name} Coding Guidance (${complexity === 'beginner' ? 'Beginner' : 'Expert'} Mode)\nHere is a clean TypeScript starter pattern addressing your prompt:\n\n\`\`\`ts\nexport async function fetchWithFallback<T>(url: string, fallback: T): Promise<T> {\n  try {\n    const response = await fetch(url);\n    if (!response.ok) throw new Error(\`HTTP \${response.status}\`);\n    return (await response.json()) as T;\n  } catch (error) {\n    console.warn('Request failed, using fallback:', error);\n    return fallback;\n  }\n}\n\`\`\`\nTip: Open **Live Code Studio** in the sidebar to test HTML/CSS/JS interactively, or connect Gemini / OpenAI / Ollama in **Settings** for open-ended code synthesis.`,
      );
    }
  }

  // 6. General Multilingual / Mode-aware fallback
  if (parts.length === 0) {
    const modeNote =
      personality === 'teacher'
        ? 'Teacher Mode'
        : personality === 'developer'
          ? 'Developer Mode'
          : personality === 'researcher'
            ? 'Researcher Mode'
            : personality === 'writer'
              ? 'Writer Mode'
              : 'Balanced Mode';

    if (language === 'hi') {
      parts.push(
        `नमस्ते! मैं **${twin.name}** हूँ (${modeNote}, ${complexity === 'beginner' ? 'सरल स्तर' : 'विशेषज्ञ स्तर'})।\n\nआपके प्रश्न **"${trimmed}"** के लिए सुझाव:\n- **त्वरित उत्तर:** ऑफ़लाइन बिल्ट-इन इंजन नॉलेज बेस, गणित के चरण-दर-चरण हल, कोड सहायता और अपलोड किए गए दस्तावेज़ों (PDF, DOCX, CSV, कोड) का विश्लेषण तुरंत करता है।\n- **लाइव AI मॉडल:** किसी भी खुले विषय पर विस्तृत AI जनरेशन के लिए **Settings** में Gemini, OpenAI, Anthropic या स्थानीय Ollama जोड़ें।`,
      );
    } else if (language === 'hinglish') {
      parts.push(
        `Namaste! Main **${twin.name}** hoon (${modeNote} | ${complexity === 'beginner' ? 'Beginner' : 'Expert'} Mode).\n\nAapke prompt **"${trimmed}"** ke liye quick breakdown:\n1. **Built-in Engine:** Abhi aap offline-ready local intelligence use kar rahe hain jo Knowledge Base, Document Q&A, Math solver aur Code Studio turant handle karta hai.\n2. **Next Step:** Agar aapko deep open-ended AI answers chahiye, toh **AI Engine Settings** mein jaakar apni Gemini / OpenAI / Anthropic / Ollama key connect kar sakte hain — same chat interface real-time streaming ke saath chalega!`,
      );
    } else {
      const intro =
        complexity === 'beginner'
          ? `Here is a clear, step-by-step look at **"${trimmed}"**:`
          : `Analysis for **"${trimmed}"** (${modeNote} / Expert):`;

      parts.push(
        `${intro}\n\n1. **Direct Context Check:** No matching Knowledge Base entry or attached document was found for this exact topic yet.\n2. **Built-in Capabilities Available Now:** You can attach PDF/DOCX/CSV/code files right here for Q&A, type math expressions or equations (e.g. \`2x^2 - 7x + 3 = 0\` or \`d/dx(x^3)\`), or switch to **Live Explorer** for Wikipedia, Dictionary, and Weather lookups.\n3. **Connect a Live LLM Anytime:** Add a **Google Gemini**, **OpenAI**, **Anthropic**, **OpenRouter**, or local **Ollama** endpoint in **Settings** for full generative responses with streaming.`,
      );
    }
  }

  return parts.join('\n\n');
}

async function streamTextGradually(
  fullText: string,
  onToken: (partial: string) => void,
  signal?: AbortSignal,
): Promise<string> {
  const chunks = fullText.match(/\S+\s*/g) ?? [fullText];
  let acc = '';
  for (let i = 0; i < chunks.length; i += 1) {
    if (signal?.aborted) break;
    acc += chunks[i];
    onToken(acc);
    // Gentle streaming cadence (~12ms per token batch)
    if (i % 3 === 0) {
      await new Promise((resolve) => setTimeout(resolve, 12));
    }
  }
  onToken(acc);
  return acc;
}

async function streamGemini(
  entry: ProviderEntry,
  systemPrompt: string,
  history: ChatMessage[],
  prompt: string,
  onToken: (partial: string) => void,
  signal?: AbortSignal,
): Promise<string> {
  if (!entry.apiKey.trim()) {
    throw new Error('Google Gemini API key is required. Add your key in AI Engine Settings.');
  }

  const base = entry.baseUrl.replace(/\/$/, '');
  const url = `${base}/models/${encodeURIComponent(entry.model)}:streamGenerateContent?alt=sse&key=${encodeURIComponent(entry.apiKey.trim())}`;

  const contents = [
    ...history.slice(-10).map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    })),
    { role: 'user', parts: [{ text: prompt }] },
  ];

  const resp = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal,
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents,
      generationConfig: {
        temperature: entry.temperature,
        maxOutputTokens: entry.maxTokens,
      },
    }),
  });

  if (!resp.ok) {
    const errText = await resp.text().catch(() => '');
    throw new Error(`Gemini API error (${resp.status}): ${errText || resp.statusText}`);
  }

  if (!resp.body) {
    throw new Error('Streaming response body unavailable from Gemini API.');
  }

  const reader = resp.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let fullText = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('data:')) continue;
      const payload = trimmed.slice(5).trim();
      if (!payload || payload === '[DONE]') continue;
      try {
        const parsed = JSON.parse(payload) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const delta = parsed.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '';
        if (delta) {
          fullText += delta;
          onToken(fullText);
        }
      } catch {
        // Ignore partial SSE JSON chunks
      }
    }
  }

  return fullText || '(Empty response returned by Gemini.)';
}

async function streamOpenAICompatible(
  entry: ProviderEntry,
  systemPrompt: string,
  history: ChatMessage[],
  prompt: string,
  onToken: (partial: string) => void,
  signal?: AbortSignal,
): Promise<string> {
  if (entry.requiresKey && !entry.apiKey.trim()) {
    throw new Error(`${entry.label} API key is required. Configure it in AI Engine Settings.`);
  }

  const base = entry.baseUrl.replace(/\/$/, '');
  const url = `${base}/chat/completions`;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (entry.apiKey.trim()) {
    headers.Authorization = `Bearer ${entry.apiKey.trim()}`;
  }

  const messages = [
    { role: 'system', content: systemPrompt },
    ...history.slice(-10).map((m) => ({ role: m.role, content: m.content })),
    { role: 'user', content: prompt },
  ];

  const resp = await fetch(url, {
    method: 'POST',
    headers,
    signal,
    body: JSON.stringify({
      model: entry.model,
      messages,
      temperature: entry.temperature,
      max_tokens: entry.maxTokens,
      stream: true,
    }),
  });

  if (!resp.ok) {
    const errText = await resp.text().catch(() => '');
    throw new Error(`${entry.label} error (${resp.status}): ${errText || resp.statusText}`);
  }

  if (!resp.body) {
    throw new Error(`No stream body returned by ${entry.label}.`);
  }

  const reader = resp.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let fullText = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('data:')) continue;
      const payload = trimmed.slice(5).trim();
      if (!payload || payload === '[DONE]') continue;
      try {
        const parsed = JSON.parse(payload) as {
          choices?: Array<{ delta?: { content?: string }; message?: { content?: string } }>;
        };
        const delta = parsed.choices?.[0]?.delta?.content ?? parsed.choices?.[0]?.message?.content ?? '';
        if (delta) {
          fullText += delta;
          onToken(fullText);
        }
      } catch {
        // Ignore partial SSE JSON chunks
      }
    }
  }

  return fullText || `(Empty response returned by ${entry.label}.)`;
}

async function streamAnthropic(
  entry: ProviderEntry,
  systemPrompt: string,
  history: ChatMessage[],
  prompt: string,
  onToken: (partial: string) => void,
  signal?: AbortSignal,
): Promise<string> {
  if (!entry.apiKey.trim()) {
    throw new Error('Anthropic API key is required. Configure it in AI Engine Settings.');
  }

  const base = entry.baseUrl.replace(/\/$/, '');
  const resp = await fetch(`${base}/messages`, {
    method: 'POST',
    signal,
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': entry.apiKey.trim(),
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: entry.model,
      system: systemPrompt,
      max_tokens: entry.maxTokens,
      temperature: entry.temperature,
      stream: true,
      messages: [
        ...history.slice(-10).map((m) => ({ role: m.role, content: m.content })),
        { role: 'user', content: prompt },
      ],
    }),
  });

  if (!resp.ok) {
    const errText = await resp.text().catch(() => '');
    throw new Error(`Anthropic error (${resp.status}): ${errText || resp.statusText}`);
  }

  if (!resp.body) {
    throw new Error('No stream body returned by Anthropic.');
  }

  const reader = resp.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let fullText = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('data:')) continue;
      const payload = trimmed.slice(5).trim();
      if (!payload) continue;
      try {
        const parsed = JSON.parse(payload) as {
          type?: string;
          delta?: { type?: string; text?: string };
        };
        if (parsed.type === 'content_block_delta' && parsed.delta?.text) {
          fullText += parsed.delta.text;
          onToken(fullText);
        }
      } catch {
        // Ignore non-JSON lines
      }
    }
  }

  return fullText || '(Empty response returned by Anthropic.)';
}

export async function streamAuraMindResponse(params: StreamAIParams): Promise<StreamAIResult> {
  const {
    prompt,
    history,
    providerSettings,
    twin,
    knowledgeBase,
    attachedDocs,
    language,
    complexity,
    personality,
    onToken,
    signal,
  } = params;

  // Handle instant slash explorer commands straight inside chat (/wiki, /define, /weather)
  const slashMatch = prompt.trim().match(/^\/(wiki|define|weather)\s+(.+)$/i);
  if (slashMatch) {
    const [, cmd, query] = slashMatch;
    const lowerCmd = cmd.toLowerCase();
    let md = '';

    if (lowerCmd === 'wiki') {
      const res = await lookupWikipedia(query);
      md = res.data
        ? `### Wikipedia: ${res.data.title}\n${res.data.description ? `_${res.data.description}_\n\n` : ''}${res.data.extract}\n\n[Read full article](${res.data.url})`
        : `**Live Explorer Notice:** ${res.error ?? 'Wikipedia lookup unavailable.'}`;
    } else if (lowerCmd === 'define') {
      const res = await lookupDictionary(query);
      if (res.data) {
        const defs = res.data.meanings
          .map(
            (m) =>
              `**${m.partOfSpeech}**\n${m.definitions
                .map((d) => `- ${d.definition}${d.example ? ` _("${d.example}")_` : ''}`)
                .join('\n')}`,
          )
          .join('\n\n');
        md = `### Dictionary: ${res.data.word}${res.data.phonetic ? ` (${res.data.phonetic})` : ''}\n${defs}\n\n[Dictionary Source](${res.data.sourceUrl})`;
      } else {
        md = `**Live Explorer Notice:** ${res.error ?? 'Dictionary lookup unavailable.'}`;
      }
    } else {
      const res = await lookupWeather(query);
      md = res.data
        ? `### Weather: ${res.data.location}${res.data.country ? `, ${res.data.country}` : ''}\n- **Temperature:** ${res.data.temperatureC}°C\n- **Condition:** ${res.data.condition}\n- **Wind:** ${res.data.windKmh} km/h${res.data.humidity !== undefined ? `\n- **Humidity:** ${res.data.humidity}%` : ''}\n\n[Source: Open-Meteo](${res.data.sourceUrl})`
        : `**Live Explorer Notice:** ${res.error ?? 'Weather lookup unavailable.'}`;
    }

    const streamed = await streamTextGradually(md, onToken, signal);
    return {
      content: streamed,
      kbMatches: [],
      modelUsed: 'AuraMind Live Explorer',
    };
  }

  const { matches, matchedEntries } = retrieveKnowledgeMatches(prompt, knowledgeBase, 3);
  const activeEntry = providerSettings.providers[providerSettings.activeProvider];

  if (activeEntry.id === 'builtin') {
    const text = buildBuiltinResponse({
      prompt,
      twin,
      matchedEntries,
      attachedDocs,
      language,
      complexity,
      personality,
    });
    const finalContent = await streamTextGradually(text, onToken, signal);
    return {
      content: finalContent,
      kbMatches: matches,
      modelUsed: 'AuraMind Built-in Engine',
    };
  }

  const systemPrompt = buildAuraSystemPrompt({
    twin,
    language,
    complexity,
    personality,
    matchedKB: matchedEntries,
    attachedDocs,
  });

  let content = '';
  if (activeEntry.id === 'gemini') {
    content = await streamGemini(activeEntry, systemPrompt, history, prompt, onToken, signal);
  } else if (activeEntry.id === 'anthropic') {
    content = await streamAnthropic(activeEntry, systemPrompt, history, prompt, onToken, signal);
  } else {
    content = await streamOpenAICompatible(activeEntry, systemPrompt, history, prompt, onToken, signal);
  }

  return {
    content,
    kbMatches: matches,
    modelUsed: `${activeEntry.label} (${activeEntry.model})`,
  };
}

export async function testProviderConnection(
  entry: ProviderEntry,
): Promise<{ ok: boolean; message: string; latencyMs: number }> {
  const started = performance.now();

  if (entry.id === 'builtin') {
    return {
      ok: true,
      message: 'AuraMind Built-in Engine is active and ready offline (0 external dependencies).',
      latencyMs: Math.round(performance.now() - started),
    };
  }

  if (entry.requiresKey && !entry.apiKey.trim()) {
    return {
      ok: false,
      message: `Missing API key for ${entry.label}. Paste a valid key and save before testing.`,
      latencyMs: Math.round(performance.now() - started),
    };
  }

  try {
    if (entry.id === 'gemini') {
      const base = entry.baseUrl.replace(/\/$/, '');
      const url = `${base}/models/${encodeURIComponent(entry.model)}:generateContent?key=${encodeURIComponent(entry.apiKey.trim())}`;
      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: 'Reply with "OK" only.' }] }],
          generationConfig: { maxOutputTokens: 16 },
        }),
      });
      const latencyMs = Math.round(performance.now() - started);
      if (!resp.ok) {
        const msg = await resp.text().catch(() => resp.statusText);
        return { ok: false, message: `Gemini rejected request (${resp.status}): ${msg.slice(0, 180)}`, latencyMs };
      }
      return { ok: true, message: `Connected to Google Gemini (${entry.model}) successfully.`, latencyMs };
    }

    if (entry.id === 'anthropic') {
      const base = entry.baseUrl.replace(/\/$/, '');
      const resp = await fetch(`${base}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': entry.apiKey.trim(),
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify({
          model: entry.model,
          max_tokens: 16,
          messages: [{ role: 'user', content: 'Reply with OK.' }],
        }),
      });
      const latencyMs = Math.round(performance.now() - started);
      if (!resp.ok) {
        const msg = await resp.text().catch(() => resp.statusText);
        return { ok: false, message: `Anthropic error (${resp.status}): ${msg.slice(0, 180)}`, latencyMs };
      }
      return { ok: true, message: `Connected to Anthropic (${entry.model}) successfully.`, latencyMs };
    }

    const base = entry.baseUrl.replace(/\/$/, '');
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (entry.apiKey.trim()) headers.Authorization = `Bearer ${entry.apiKey.trim()}`;

    const resp = await fetch(`${base}/chat/completions`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: entry.model,
        max_tokens: 16,
        messages: [{ role: 'user', content: 'Reply with OK.' }],
      }),
    });
    const latencyMs = Math.round(performance.now() - started);
    if (!resp.ok) {
      const msg = await resp.text().catch(() => resp.statusText);
      return { ok: false, message: `${entry.label} error (${resp.status}): ${msg.slice(0, 180)}`, latencyMs };
    }
    return { ok: true, message: `Connected to ${entry.label} (${entry.model}) successfully.`, latencyMs };
  } catch (err) {
    const latencyMs = Math.round(performance.now() - started);
    return {
      ok: false,
      message:
        err instanceof Error
          ? `Network/CORS error reaching ${entry.label}: ${err.message}`
          : `Failed to reach ${entry.label}.`,
      latencyMs,
    };
  }
}

export function generateCodeLocally(prompt: string): {
  name: string;
  html: string;
  css: string;
  js: string;
} {
  const lower = prompt.toLowerCase();

  if (lower.includes('todo') || lower.includes('task')) {
    return {
      name: 'Interactive Todo Widget',
      html: `<div class="todo-app">
  <h2>Daily Focus Tasks</h2>
  <form id="todoForm" class="row">
    <input id="todoInput" type="text" placeholder="Add a task..." required />
    <button type="submit">Add</button>
  </form>
  <ul id="todoList"></ul>
</div>`,
      css: `body { font-family: Inter, sans-serif; background: #0f172a; color: #f8fafc; display: grid; place-items: center; min-height: 100vh; margin: 0; }
.todo-app { width: min(92vw, 380px); background: #1e293b; padding: 24px; border-radius: 16px; border: 1px solid #334155; }
.row { display: flex; gap: 8px; margin-bottom: 16px; }
input { flex: 1; padding: 10px 12px; border-radius: 8px; border: 1px solid #475569; background: #0f172a; color: white; }
button { padding: 10px 16px; border-radius: 8px; border: none; background: #6366f1; color: white; font-weight: 600; cursor: pointer; }
ul { list-style: none; padding: 0; margin: 0; display: grid; gap: 8px; }
li { display: flex; justify-content: space-between; align-items: center; padding: 10px 12px; background: #0f172a; border-radius: 8px; cursor: pointer; }
li.done { text-decoration: line-through; opacity: 0.6; }`,
      js: `const form = document.getElementById('todoForm');
const input = document.getElementById('todoInput');
const list = document.getElementById('todoList');

form?.addEventListener('submit', (e) => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text) return;
  const li = document.createElement('li');
  li.textContent = text;
  li.addEventListener('click', () => li.classList.toggle('done'));
  list?.appendChild(li);
  input.value = '';
  console.log('Added task:', text);
});`,
    };
  }

  if (lower.includes('timer') || lower.includes('pomodoro') || lower.includes('clock')) {
    return {
      name: 'Pomodoro Study Timer',
      html: `<div class="timer-card">
  <span class="tag">Focus Session</span>
  <div id="display" class="time">25:00</div>
  <div class="controls">
    <button id="startBtn">Start</button>
    <button id="resetBtn" class="secondary">Reset</button>
  </div>
</div>`,
      css: `body { margin: 0; min-height: 100vh; display: grid; place-items: center; font-family: Inter, sans-serif; background: #090d16; color: #f8fafc; }
.timer-card { text-align: center; padding: 32px; border-radius: 20px; background: #111827; border: 1px solid #1f2937; width: 300px; }
.tag { font-size: 12px; color: #34d399; text-transform: uppercase; letter-spacing: 0.08em; font-weight: 700; }
.time { font-size: 52px; font-weight: 700; margin: 16px 0; font-variant-numeric: tabular-nums; }
.controls { display: flex; gap: 10px; justify-content: center; }
button { padding: 10px 18px; border-radius: 10px; border: none; background: #10b981; color: #052e16; font-weight: 700; cursor: pointer; }
button.secondary { background: #1f2937; color: #e2e8f0; }`,
      js: `let seconds = 25 * 60;
let intervalId = null;
const display = document.getElementById('display');
const startBtn = document.getElementById('startBtn');
const resetBtn = document.getElementById('resetBtn');

function render() {
  const m = String(Math.floor(seconds / 60)).padStart(2, '0');
  const s = String(seconds % 60).padStart(2, '0');
  if (display) display.textContent = \`\${m}:\${s}\`;
}

startBtn?.addEventListener('click', () => {
  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
    startBtn.textContent = 'Start';
    return;
  }
  startBtn.textContent = 'Pause';
  intervalId = setInterval(() => {
    if (seconds > 0) seconds -= 1;
    render();
  }, 1000);
});

resetBtn?.addEventListener('click', () => {
  if (intervalId) clearInterval(intervalId);
  intervalId = null;
  seconds = 25 * 60;
  if (startBtn) startBtn.textContent = 'Start';
  render();
});`,
    };
  }

  return {
    name: `AI Generated: ${prompt.slice(0, 28) || 'Interactive Component'}`,
    html: `<section class="panel">
  <h2>${prompt.replace(/[<>&]/g, '') || 'Interactive Aura Component'}</h2>
  <p>Live generated prototype inside AuraMind Code Studio.</p>
  <button id="actionBtn">Run Action</button>
  <div id="status" class="status">Ready</div>
</section>`,
    css: `body { margin: 0; min-height: 100vh; display: grid; place-items: center; font-family: Inter, sans-serif; background: linear-gradient(135deg, #0f172a, #1e1b4b); color: #f8fafc; }
.panel { width: min(90vw, 400px); padding: 28px; border-radius: 18px; background: rgba(15, 23, 42, 0.85); border: 1px solid rgba(148, 163, 184, 0.25); }
button { margin-top: 12px; padding: 10px 18px; border-radius: 10px; border: none; background: #6366f1; color: white; font-weight: 600; cursor: pointer; }
.status { margin-top: 14px; font-size: 13px; color: #a5b4fc; }`,
    js: `let runs = 0;
document.getElementById('actionBtn')?.addEventListener('click', () => {
  runs += 1;
  const el = document.getElementById('status');
  if (el) el.textContent = \`Executed #\${runs} at \${new Date().toLocaleTimeString()}\`;
  console.log('Action triggered:', runs);
});`,
  };
}
