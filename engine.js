/**
 * engine.js — AuraMind client-side intelligence, safe math parser,
 * document mini-RAG, live tools, and multi-provider LLM connector.
 */

const STORE_KEY = "auramind_config_v1";

const MODE_CONFIG = {
  twin: {
    label: "Personal Twin",
    systemHint: "You represent Naresh Behra's personal AI twin. Be warm, concise, and helpful about his projects, skills, and general inquiries.",
    prompts: [
      "Who is Naresh Behra?",
      "Show Naresh's projects",
      "What skills does Naresh have?",
      "How can I contact Naresh?"
    ]
  },
  coder: {
    label: "Code Studio",
    systemHint: "You are a sharp software architect. Provide clean, copy-ready code. When asked for UI components, widgets, or SVGs, output self-contained HTML/CSS/JS inside ```html fences so it renders in the Live Canvas.",
    prompts: [
      "Build a live digital clock widget in HTML",
      "Build a modern pricing card in HTML",
      "Python code for Fibonacci & Palindrome",
      "Explain REST APIs with examples"
    ]
  },
  math: {
    label: "Math & Units",
    systemHint: "You are a precise math and unit conversion tutor. Show clean steps and verify numbers carefully.",
    prompts: [
      "Calculate (45 * 12) + sqrt(144)",
      "18% of 4500",
      "Convert 100 km to miles",
      "37 c to f"
    ]
  },
  explorer: {
    label: "Live Explorer",
    systemHint: "You are a curious research explorer. Give clear, factual explanations and helpful summaries.",
    prompts: [
      "Weather in Delhi",
      "Weather in Tokyo",
      "Define serendipity",
      "What is Retrieval-Augmented Generation?"
    ]
  }
};

const DEFAULT_CONFIG = {
  botName: "AuraMind",
  ownerName: "Naresh Behra",
  tagline: "Personal AI Twin, Live Tools & Interactive Canvas",
  greeting: "Hey! I'm **AuraMind**, Naresh's personal AI workspace.\n\nSwitch **Modes** above or try dropping a text/code file, asking for **live weather**, running **math & unit conversions**, or generating **live HTML previews** in the Canvas.",
  systemPrompt: "You are AuraMind, a clear, accurate, and practical personal AI assistant.",
  suggestedPrompts: MODE_CONFIG.twin.prompts,
  aiProvider: "gemini",
  modelName: "gemini-2.5-flash",
  apiKey: "",
  allowWebLookup: true,
  allowWeatherLookup: true,
  kb: [
    {
      id: "kb_1",
      keywords: "who is naresh, naresh behra, owner, about naresh, creator, bio, linkedin, developer",
      question: "Who is Naresh Behra?",
      answer: "**Naresh Behra** is a software & AI developer building full-stack web apps, API integrations, and interactive AI tools.\n\n- **GitHub:** https://github.com/NB-CSE\n- **LinkedIn:** https://www.linkedin.com/in/naresh-behra-b25269381"
    },
    {
      id: "kb_2",
      keywords: "projects, portfolio, built, weather, weatherapp, contact book, documind, chatbot",
      question: "What projects has Naresh built?",
      answer: "Here are key projects built by **Naresh Behra**:\n\n1. **WeatherNow (WeatherApp)** — Real-time weather web app, Streamlit dashboard, and CLI powered by Open-Meteo.\n   Live: https://nb-cse.github.io/Weather_App/ | Repo: https://github.com/NB-CSE/Weather_App\n2. **Simple Contact Book** — Clean responsive contact manager.\n   Live: https://nb-cse.github.io/CONTACT_BOOK/ | Repo: https://github.com/NB-CSE/CONTACT_BOOK\n3. **DocuMind AI** — Enterprise RAG Knowledge Copilot & Multi-Agent workflow app.\n4. **AuraMind AI Studio** — Multi-mode personal AI assistant with Live Artifact Canvas & client-side document Q&A."
    },
    {
      id: "kb_3",
      keywords: "contact naresh, email, reach, hire, connect, gmail",
      question: "How can I contact Naresh?",
      answer: "You can reach **Naresh Behra** via:\n\n- **Email:** `nareshbehra911@gmail.com`\n- **GitHub:** https://github.com/NB-CSE\n- **LinkedIn:** https://www.linkedin.com/in/naresh-behra-b25269381"
    },
    {
      id: "kb_4",
      keywords: "skills, tech stack, languages, programming, python, javascript",
      question: "What are Naresh's technical skills?",
      answer: "**Naresh's Core Stack:**\n\n- **Frontend:** HTML5, CSS3, Responsive UI, Vanilla JavaScript (ES6+), Streamlit\n- **Backend & AI:** Python, REST APIs, RAG Pipelines, Prompt Engineering, Automated Testing (`unittest` / `pytest`)\n- **Tools:** Git, GitHub, GitHub Pages, GitHub Actions"
    }
  ],
  logs: []
};

function loadConfig() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        ...JSON.parse(JSON.stringify(DEFAULT_CONFIG)),
        ...parsed,
        kb: Array.isArray(parsed.kb) ? parsed.kb : JSON.parse(JSON.stringify(DEFAULT_CONFIG.kb)),
        logs: Array.isArray(parsed.logs) ? parsed.logs : []
      };
    }
  } catch (_) {}
  const fresh = JSON.parse(JSON.stringify(DEFAULT_CONFIG));
  saveConfig(fresh);
  return fresh;
}

function saveConfig(cfg) {
  localStorage.setItem(STORE_KEY, JSON.stringify(cfg));
}

// =========================================================================
// Safe Recursive-Descent Math Evaluator (No eval / Function)
// =========================================================================
function evaluateMathExpression(rawInput) {
  const cleaned = rawInput
    .toLowerCase()
    .replace(/^(calculate|compute|solve|eval|what is|whats)\s+/i, "")
    .replace(/[?=]+$/g, "")
    .replace(/\bpi\b/g, String(Math.PI))
    .replace(/\be\b/g, String(Math.E))
    .trim();

  if (!cleaned || cleaned.length > 120) return null;
  if (!/[0-9]/.test(cleaned)) return null;

  // Tokenize numbers, identifiers, operators, parens
  const tokens = [];
  let i = 0;
  while (i < cleaned.length) {
    const ch = cleaned[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      let numStr = "";
      let dotCount = 0;
      while (i < cleaned.length && /[0-9.]/.test(cleaned[i])) {
        if (cleaned[i] === ".") dotCount++;
        if (dotCount > 1) return null;
        numStr += cleaned[i++];
      }
      const val = parseFloat(numStr);
      if (Number.isNaN(val)) return null;
      tokens.push({ type: "num", value: val });
      continue;
    }
    if (/[a-z]/.test(ch)) {
      let id = "";
      while (i < cleaned.length && /[a-z]/.test(cleaned[i])) {
        id += cleaned[i++];
      }
      tokens.push({ type: "fn", value: id });
      continue;
    }
    if ("+-*/%^()".includes(ch)) {
      tokens.push({ type: "op", value: ch });
      i++;
      continue;
    }
    return null;
  }

  if (tokens.length === 0) return null;
  // Require at least one operator or function so plain numbers like "2026" don't trigger math
  if (!tokens.some((t) => t.type === "op" || t.type === "fn")) return null;

  let pos = 0;
  const peek = () => tokens[pos] || null;
  const consume = () => tokens[pos++];

  const MATH_FUNCS = {
    sqrt: Math.sqrt,
    abs: Math.abs,
    sin: Math.sin,
    cos: Math.cos,
    tan: Math.tan,
    log: Math.log10,
    ln: Math.log,
    round: Math.round,
    floor: Math.floor,
    ceil: Math.ceil
  };

  function parseExpr() {
    let left = parseTerm();
    while (peek() && peek().type === "op" && (peek().value === "+" || peek().value === "-")) {
      const op = consume().value;
      const right = parseTerm();
      left = op === "+" ? left + right : left - right;
    }
    return left;
  }

  function parseTerm() {
    let left = parsePower();
    while (peek() && peek().type === "op" && (peek().value === "*" || peek().value === "/" || peek().value === "%")) {
      const op = consume().value;
      const right = parsePower();
      if (op === "*") left *= right;
      else if (op === "/") {
        if (right === 0) throw new Error("Division by zero");
        left /= right;
      } else {
        if (right === 0) throw new Error("Modulo by zero");
        left %= right;
      }
    }
    return left;
  }

  function parsePower() {
    let base = parseUnary();
    if (peek() && peek().type === "op" && peek().value === "^") {
      consume();
      const exp = parsePower();
      base = Math.pow(base, exp);
    }
    return base;
  }

  function parseUnary() {
    if (peek() && peek().type === "op" && (peek().value === "+" || peek().value === "-")) {
      const op = consume().value;
      const val = parseUnary();
      return op === "-" ? -val : val;
    }
    return parsePrimary();
  }

  function parsePrimary() {
    const t = peek();
    if (!t) throw new Error("Unexpected end");

    if (t.type === "num") {
      consume();
      return t.value;
    }
    if (t.type === "fn") {
      const fnName = consume().value;
      const fn = MATH_FUNCS[fnName];
      if (!fn) throw new Error("Unknown function");
      if (!peek() || peek().value !== "(") throw new Error("Missing parenthesis");
      consume();
      const arg = parseExpr();
      if (!peek() || peek().value !== ")") throw new Error("Missing closing parenthesis");
      consume();
      return fn(arg);
    }
    if (t.type === "op" && t.value === "(") {
      consume();
      const val = parseExpr();
      if (!peek() || peek().value !== ")") throw new Error("Missing closing parenthesis");
      consume();
      return val;
    }
    throw new Error("Unexpected token");
  }

  try {
    const result = parseExpr();
    if (pos !== tokens.length || !Number.isFinite(result)) return null;
    const formatted = Number.isInteger(result) ? result : Number(result.toFixed(6));
    return { expr: cleaned, value: formatted };
  } catch (err) {
    if (err.message === "Division by zero") {
      return { expr: cleaned, error: "Division by zero is undefined." };
    }
    return null;
  }
}

function tryMathAndUnits(query) {
  const q = query.trim().toLowerCase();

  // Percentage: "18% of 4500"
  const pctMatch = q.match(/(-?\d+(?:\.\d+)?)\s*(?:%|percent)\s+of\s+(-?\d+(?:\.\d+)?)/i);
  if (pctMatch) {
    const p = parseFloat(pctMatch[1]);
    const total = parseFloat(pctMatch[2]);
    const ans = (p / 100) * total;
    const nice = Number.isInteger(ans) ? ans : Number(ans.toFixed(4));
    return {
      text: `**${p}% of ${total}** = **${nice}**\n\n> Formula: \`(${p} / 100) × ${total} = ${nice}\``,
      source: "Math Engine"
    };
  }

  // Unit conversions
  const convMatch = q.match(/(-?\d+(?:\.\d+)?)\s*(km|kilometers?|miles?|mi|kg|kilograms?|lbs?|pounds?|c|celsius|f|fahrenheit|gb|mb|kb|km\/h|mph|hours?|hrs?|minutes?|mins?)\s+(?:to|in|into)\s+(km|kilometers?|miles?|mi|kg|kilograms?|lbs?|pounds?|c|celsius|f|fahrenheit|gb|mb|kb|km\/h|mph|hours?|hrs?|minutes?|mins?)\b/i);
  if (convMatch) {
    const v = parseFloat(convMatch[1]);
    const normUnit = (u) => {
      const s = u.toLowerCase();
      if (s.startsWith("kilometer") || s === "km") return "km";
      if (s.startsWith("mile") || s === "mi") return "mile";
      if (s.startsWith("kilogram") || s === "kg") return "kg";
      if (s.startsWith("lb") || s.startsWith("pound")) return "lb";
      if (s === "c" || s === "celsius") return "C";
      if (s === "f" || s === "fahrenheit") return "F";
      if (s === "gb" || s === "mb" || s === "kb") return s;
      if (s === "km/h" || s === "mph") return s;
      if (s.startsWith("hour") || s.startsWith("hr")) return "hour";
      if (s.startsWith("min")) return "minute";
      return s;
    };

    const from = normUnit(convMatch[2]);
    const to = normUnit(convMatch[3]);
    let res = null;

    if (from === "km" && to === "mile") res = v * 0.621371;
    else if (from === "mile" && to === "km") res = v * 1.60934;
    else if (from === "kg" && to === "lb") res = v * 2.20462;
    else if (from === "lb" && to === "kg") res = v * 0.453592;
    else if (from === "C" && to === "F") res = (v * 9) / 5 + 32;
    else if (from === "F" && to === "C") res = ((v - 32) * 5) / 9;
    else if (from === "gb" && to === "mb") res = v * 1024;
    else if (from === "mb" && to === "gb") res = v / 1024;
    else if (from === "mb" && to === "kb") res = v * 1024;
    else if (from === "kb" && to === "mb") res = v / 1024;
    else if (from === "km/h" && to === "mph") res = v * 0.621371;
    else if (from === "mph" && to === "km/h") res = v * 1.60934;
    else if (from === "hour" && to === "minute") res = v * 60;
    else if (from === "minute" && to === "hour") res = v / 60;

    if (res !== null) {
      const formatted = Number.isInteger(res) ? res : Number(res.toFixed(4));
      return {
        text: `**${v} ${convMatch[2]}** = **${formatted} ${convMatch[3]}**`,
        source: "Unit Converter"
      };
    }
  }

  // Expression check
  const parsed = evaluateMathExpression(query);
  if (parsed) {
    if (parsed.error) {
      return { text: `Math Error: ${parsed.error}`, source: "Math Engine" };
    }
    return {
      text: `\`${parsed.expr}\` = **${parsed.value}**`,
      source: "Math Engine"
    };
  }

  return null;
}

// =========================================================================
// Client-Side Document Mini-RAG (Drop & Chat)
// =========================================================================
function analyzeAttachedFile(file, query) {
  if (!file || !file.content) return null;

  const lines = file.content.split(/\r?\n/);
  const wordsCount = file.content.trim().split(/\s+/).filter(Boolean).length;
  const qLower = query.toLowerCase();

  // Handle structural/summary requests directly
  if (/(summar|overview|about this file|what is in|explain this|details|stats|how many lines)/i.test(qLower)) {
    let extra = "";
    if (file.name.endsWith(".json")) {
      try {
        const obj = JSON.parse(file.content);
        const keys = Array.isArray(obj) ? `Array (${obj.length} items)` : `Keys: ${Object.keys(obj).slice(0, 12).join(", ")}`;
        extra = `\n- **JSON Structure:** ${keys}`;
      } catch (_) {}
    } else if (file.name.endsWith(".csv")) {
      const headers = lines[0] || "";
      extra = `\n- **CSV Headers:** \`${headers}\``;
    }

    const preview = lines.slice(0, 12).join("\n");
    return {
      text: `### File Summary: \`${file.name}\`\n- **Lines:** ${lines.length} | **Words:** ${wordsCount} | **Characters:** ${file.content.length}${extra}\n\n**Top Lines:**\n\`\`\`\n${preview}\n\`\`\`\n\nAsk me anything specific inside this document!`,
      source: `File RAG • ${file.name}`
    };
  }

  // Build overlapping 6-line chunks and score relevance
  const chunks = [];
  const step = 4;
  const size = 6;
  for (let i = 0; i < lines.length; i += step) {
    const slice = lines.slice(i, i + size).join("\n").trim();
    if (slice) {
      chunks.push({ start: i + 1, end: Math.min(i + size, lines.length), text: slice });
    }
  }

  const stopWords = new Set(["what", "is", "the", "in", "this", "file", "find", "show", "tell", "me", "about", "how", "many", "for", "and", "of", "to"]);
  const queryTokens = (qLower.match(/[a-z0-9_]+/g) || []).filter((w) => w.length > 1 && !stopWords.has(w));

  const scored = chunks.map((c) => {
    const cLower = c.text.toLowerCase();
    let score = 0;
    queryTokens.forEach((t) => {
      if (cLower.includes(t)) score += 3;
    });
    if (queryTokens.length && cLower.includes(queryTokens.join(" "))) score += 5;
    return { ...c, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const top = scored.filter((c) => c.score > 0).slice(0, 3);

  if (!top.length) {
    return {
      text: `I searched **${file.name}** (${lines.length} lines), but didn't find an exact match for those keywords.\n\nTry asking for a **"summary"** or using specific terms present in the file.`,
      source: `File RAG • ${file.name}`
    };
  }

  const formattedSnippets = top
    .map((c) => `**Lines ${c.start}–${c.end}:**\n\`\`\`\n${c.text}\n\`\`\``)
    .join("\n\n");

  return {
    text: `Here are the most relevant sections found in **${file.name}**:\n\n${formattedSnippets}`,
    source: `File RAG • ${file.name}`
  };
}

// =========================================================================
// Live Tools: Open-Meteo Weather, Dictionary, Wikipedia
// =========================================================================
const WMO_SHORT = {
  0: ["Clear sky", "☀️"],
  1: ["Mainly clear", "🌤️"],
  2: ["Partly cloudy", "⛅"],
  3: ["Overcast", "☁️"],
  45: ["Foggy", "🌫️"],
  48: ["Icy fog", "🌫️"],
  51: ["Light drizzle", "🌦️"],
  53: ["Drizzle", "🌦️"],
  61: ["Slight rain", "🌦️"],
  63: ["Moderate rain", "🌧️"],
  65: ["Heavy rain", "🌧️"],
  71: ["Light snow", "🌨️"],
  73: ["Moderate snow", "🌨️"],
  75: ["Heavy snow", "❄️"],
  80: ["Rain showers", "🌦️"],
  95: ["Thunderstorm", "⛈️"]
};

async function tryWeatherTool(query) {
  const q = query.trim().replace(/[?!.]+$/, "");
  let city = null;

  const prefixMatch = q.match(/^(?:what(?:'s| is) the\s+)?(?:weather|temperature|temp|forecast|climate)\s+(?:(?:in|at|for|of)\s+)?([a-zA-Z\s,.-]{2,50})$/i);
  const suffixMatch = q.match(/^([a-zA-Z\s,.-]{2,40})\s+(?:weather|temperature|forecast)$/i);

  if (prefixMatch) {
    city = prefixMatch[1].trim();
  } else if (suffixMatch) {
    city = suffixMatch[1].trim();
  }

  if (!city || /^(the|today|now|current|live|my)$/i.test(city)) return null;
  try {
    const geoRes = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`);
    if (!geoRes.ok) return null;
    const geo = await geoRes.json();
    if (!geo.results || !geo.results.length) {
      return { text: `Could not find weather location **"${city}"**. Please check the city spelling.`, source: "Weather Tool" };
    }

    const loc = geo.results[0];
    const fRes = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${loc.latitude}&longitude=${loc.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m&timezone=auto`);
    if (!fRes.ok) return null;
    const fData = await fRes.json();
    const c = fData.current;
    if (!c) return null;

    const [desc, icon] = WMO_SHORT[c.weather_code] || ["Current conditions", "🌡️"];
    return {
      text: `Live weather report for **${loc.name}${loc.country ? ", " + loc.country : ""}**:`,
      source: "Open-Meteo Live",
      toolCard: {
        type: "weather",
        city: loc.name,
        region: loc.admin1 || "",
        country: loc.country || "",
        temp: c.temperature_2m,
        apparent: c.apparent_temperature,
        humidity: c.relative_humidity_2m,
        wind: c.wind_speed_10m,
        precipitation: c.precipitation,
        desc,
        icon: c.is_day === 0 && c.weather_code === 0 ? "🌙" : icon,
        isDay: c.is_day === 1
      }
    };
  } catch (_) {
    return null;
  }
}

async function tryDictionaryAndWiki(query) {
  const dictMatch = query.trim().match(/^(?:define|meaning of|definition of)\s+([a-zA-Z-]+)[?!.]*$/i);
  if (dictMatch) {
    try {
      const res = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(dictMatch[1])}`);
      if (res.ok) {
        const data = await res.json();
        const entry = data[0];
        const meaning = entry?.meanings?.[0];
        const def = meaning?.definitions?.[0];
        if (def?.definition) {
          return {
            text: `Dictionary entry for **${entry.word}**:`,
            source: "Dictionary API",
            toolCard: {
              type: "dictionary",
              word: entry.word,
              phonetic: entry.phonetic || "",
              partOfSpeech: meaning.partOfSpeech || "",
              definition: def.definition,
              example: def.example || ""
            }
          };
        }
      }
    } catch (_) {}
  }

  // Wikipedia search fallback for factual questions
  try {
    const cleanQ = query.trim().replace(/^(who is|what is|what are|tell me about|explain)\s+/i, "").replace(/[?!.]+$/, "");
    if (cleanQ.length < 2) return null;
    const sRes = await fetch(`https://en.wikipedia.org/w/api.php?action=query&list=search&srlimit=1&format=json&origin=*&srsearch=${encodeURIComponent(cleanQ)}`);
    if (!sRes.ok) return null;
    const sJson = await sRes.json();
    const title = sJson?.query?.search?.[0]?.title;
    if (!title) return null;

    const pRes = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, "_"))}`);
    if (!pRes.ok) return null;
    const pJson = await pRes.json();
    if (!pJson.extract) return null;

    return {
      text: pJson.extract,
      source: "Wikipedia Live",
      toolCard: {
        type: "wiki",
        title: pJson.title,
        description: pJson.description || "",
        url: pJson?.content_urls?.desktop?.page || ""
      }
    };
  } catch (_) {
    return null;
  }
}

// =========================================================================
// Interactive HTML Artifact Generators + Built-in Knowledge
// =========================================================================
const HTML_ARTIFACTS = [
  {
    match: ["clock", "analog clock", "digital clock", "watch widget"],
    answer: `Here is a live **Digital & Progress Clock** widget. Click **Preview Live** below to run it in the Canvas!\n\n\`\`\`html\n<!DOCTYPE html>
<html>
<head>
<style>
  body { margin:0; height:100vh; display:flex; align-items:center; justify-content:center; background:#0f172a; font-family:system-ui,sans-serif; color:#f8fafc; }
  .card { background:#1e293b; border:1px solid rgba(255,255,255,0.12); padding:32px 42px; border-radius:22px; text-align:center; box-shadow:0 20px 45px rgba(0,0,0,0.45); }
  .time { font-size:3.2rem; font-weight:800; letter-spacing:2px; color:#fbbf24; font-variant-numeric:tabular-nums; }
  .date { color:#94a3b8; margin-top:6px; font-size:0.95rem; }
  .bar-wrap { margin-top:18px; height:6px; background:#0f172a; border-radius:99px; overflow:hidden; }
  .bar { height:100%; background:linear-gradient(90deg,#f59e0b,#10b981); transition:width 0.3s ease; }
</style>
</head>
<body>
  <div class="card">
    <div class="time" id="clock">00:00:00</div>
    <div class="date" id="date">Loading...</div>
    <div class="bar-wrap"><div class="bar" id="secBar"></div></div>
  </div>
  <script>
    function tick() {
      const now = new Date();
      document.getElementById('clock').textContent = now.toLocaleTimeString();
      document.getElementById('date').textContent = now.toLocaleDateString(undefined, { weekday:'long', year:'numeric', month:'short', day:'numeric' });
      document.getElementById('secBar').style.width = ((now.getSeconds() / 59) * 100) + '%';
    }
    tick(); setInterval(tick, 1000);
  </script>
</body>
</html>\n\`\`\``
  },
  {
    match: ["pricing card", "pricing ui", "pricing component"],
    answer: `Here is a responsive **Modern Pricing Card** in HTML & CSS. Hit **Preview Live** to interact with it!\n\n\`\`\`html\n<!DOCTYPE html>
<html>
<head>
<style>
  body { margin:0; min-height:100vh; display:flex; align-items:center; justify-content:center; background:#f4f2ed; font-family:system-ui,sans-serif; padding:20px; }
  .plan { width:310px; background:#18181b; color:#fff; border-radius:20px; padding:28px; box-shadow:0 20px 40px rgba(0,0,0,0.2); border:1px solid rgba(245,158,11,0.4); }
  .tag { display:inline-block; background:rgba(245,158,11,0.18); color:#fbbf24; font-size:12px; font-weight:700; padding:4px 10px; border-radius:99px; }
  h2 { margin:14px 0 6px; font-size:24px; }
  .price { font-size:40px; font-weight:800; margin:12px 0; }
  .price span { font-size:15px; color:#a1a1aa; font-weight:500; }
  ul { list-style:none; padding:0; margin:18px 0 24px; color:#d4d4d8; font-size:14px; line-height:2; }
  button { width:100%; padding:12px; border:none; border-radius:11px; background:#f59e0b; color:#09090b; font-weight:700; font-size:15px; cursor:pointer; }
  button:hover { background:#fbbf24; }
</style>
</head>
<body>
  <div class="plan">
    <span class="tag">PRO STUDIO</span>
    <h2>Creator Plan</h2>
    <div class="price">$19<span>/month</span></div>
    <ul>
      <li>&#10003; Unlimited AI workspaces</li>
      <li>&#10003; Live HTML &amp; SVG Canvas</li>
      <li>&#10003; Client-side Document RAG</li>
      <li>&#10003; Multi-model key routing</li>
    </ul>
    <button onclick="this.textContent='Plan Selected!'">Get Started</button>
  </div>
</body>
</html>\n\`\`\``
  },
  {
    match: ["login", "sign in", "signup", "auth form"],
    answer: `Here is a clean **Modern Login Card** in HTML & CSS. Click **Preview Live** to interact with it!\n\n\`\`\`html\n<!DOCTYPE html>
<html>
<head>
<style>
  body { margin:0; height:100vh; display:flex; align-items:center; justify-content:center; background:#0b0c0f; font-family:system-ui,sans-serif; color:#f8fafc; }
  .box { width:310px; background:#171921; border:1px solid rgba(255,255,255,0.12); padding:26px; border-radius:18px; box-shadow:0 20px 45px rgba(0,0,0,0.45); }
  h2 { margin:0 0 6px; font-size:22px; }
  p { margin:0 0 18px; color:#94a3b8; font-size:13px; }
  input { width:100%; box-sizing:border-box; padding:10px 12px; margin-bottom:12px; border-radius:10px; border:1px solid #334155; background:#0f172a; color:#fff; font-size:14px; }
  button { width:100%; padding:11px; border:none; border-radius:10px; background:#f59e0b; color:#09090b; font-weight:700; cursor:pointer; }
</style>
</head>
<body>
  <form class="box" onsubmit="event.preventDefault(); document.getElementById('msg').textContent='Signed in!'">
    <h2>Welcome Back</h2>
    <p>Sign in to continue to your workspace</p>
    <input type="email" placeholder="you@example.com" required />
    <input type="password" placeholder="Password" required />
    <button type="submit">Sign In</button>
    <p id="msg" style="margin:10px 0 0;color:#34d399;text-align:center;"></p>
  </form>
</body>
</html>\n\`\`\``
  },
  {
    match: ["svg", "radar", "badge", "logo"],
    answer: `Here is an animated **SVG Radar Pulse Badge**. Click **Preview Live** to view it!\n\n\`\`\`html\n<!DOCTYPE html>
<html>
<body style="margin:0;height:100vh;display:flex;align-items:center;justify-content:center;background:#0b0c0f;font-family:system-ui,sans-serif;">
  <div style="text-align:center;color:#f8fafc;">
    <svg width="180" height="180" viewBox="0 0 180 180">
      <circle cx="90" cy="90" r="70" fill="none" stroke="#1e293b" stroke-width="2"/>
      <circle cx="90" cy="90" r="45" fill="none" stroke="#1e293b" stroke-width="2"/>
      <circle cx="90" cy="90" r="20" fill="rgba(16,185,129,0.2)" stroke="#10b981" stroke-width="2">
        <animate attributeName="r" values="20;68" dur="2.2s" repeatCount="indefinite"/>
        <animate attributeName="opacity" values="0.9;0" dur="2.2s" repeatCount="indefinite"/>
      </circle>
      <circle cx="90" cy="90" r="10" fill="#10b981"/>
    </svg>
    <p style="margin-top:8px;font-weight:700;color:#34d399;">SYSTEM ONLINE</p>
  </div>
</body>
</html>\n\`\`\``
  }
];

const TOPIC_LIBRARY = [
  [["fibonacci"], "Here is an iterative **Fibonacci** implementation in Python:\n\n```python\ndef fibonacci(n: int) -> list[int]:\n    a, b = 0, 1\n    seq = []\n    for _ in range(n):\n        seq.append(a)\n        a, b = b, a + b\n    return seq\n\nprint(fibonacci(10))\n```"],
  [["palindrome"], "Clean **Palindrome** checker in Python:\n\n```python\ndef is_palindrome(text: str) -> bool:\n    clean = ''.join(ch.lower() for ch in text if ch.isalnum())\n    return clean == clean[::-1]\n```"],
  [["binary search"], "Here is **Binary Search** in Python (`O(log n)` time):\n\n```python\ndef binary_search(arr, target):\n    lo, hi = 0, len(arr) - 1\n    while lo <= hi:\n        mid = (lo + hi) // 2\n        if arr[mid] == target:\n            return mid\n        elif arr[mid] < target:\n            lo = mid + 1\n        else:\n            hi = mid - 1\n    return -1\n```"],
  [["reverse string", "reverse a string"], "Quick way to reverse a string in Python & JavaScript:\n\n```python\ntext = 'AuraMind'\nprint(text[::-1])\n```\n\n```javascript\nconst reversed = 'AuraMind'.split('').reverse().join('');\n```"],
  [["sort", "sorting", "quicksort"], "Built-in sorting vs custom key sorting in Python:\n\n```python\nnums = [5, 1, 9, 3]\nprint(sorted(nums))  # [1, 3, 5, 9]\n\nusers = [{'name': 'A', 'age': 28}, {'name': 'B', 'age': 21}]\nprint(sorted(users, key=lambda u: u['age']))\n```"],
  [["retrieval-augmented", "what is rag", "rag in ai"], "**Retrieval-Augmented Generation (RAG)** connects an LLM with external documents:\n\n1. **Chunk & Index:** Split source files into searchable chunks.\n2. **Retrieve:** Fetch the top matching chunks for a user's question.\n3. **Generate:** Feed those grounded snippets into the answer so responses stay accurate and verifiable."],
  [["rest api", "what is api", "api"], "A **REST API** lets apps talk over HTTP using standard methods (`GET`, `POST`, `PUT`, `DELETE`) and JSON payloads.\n\n```javascript\nconst res = await fetch('https://api.open-meteo.com/v1/forecast?latitude=28.6&longitude=77.2&current=temperature_2m');\nconst data = await res.json();\nconsole.log(data.current.temperature_2m);\n```"],
  [["purpose of ai", "what is ai", "artificial intelligence"], "**Artificial Intelligence (AI)** builds systems capable of reasoning, pattern recognition, language understanding, and automation—helping developers write code faster, summarize research, and build smarter interfaces."],
  [["machine learning", "what is ml", "deep learning"], "**Machine Learning** learns patterns from data using Supervised, Unsupervised, or Reinforcement methods. **Deep Learning** scales this using multi-layer neural networks for vision, audio, and LLMs."],
  [["learn python", "how to learn coding", "start coding", "learn programming"], "A solid roadmap to start coding:\n\n1. **Pick one language** (Python for AI/backend, JavaScript for web).\n2. **Master fundamentals:** variables, loops, functions, lists/dicts, and OOP.\n3. **Build real mini-projects:** Weather app, CLI tool, To-Do app, or Chatbot.\n4. **Use Git & GitHub** early so every project becomes portfolio proof."],
  [["sql", "database", "join"], "Common **SQL JOIN** example:\n\n```sql\nSELECT u.name, o.total\nFROM users u\nINNER JOIN orders o ON u.id = o.user_id\nWHERE o.total > 100;\n```"]
];

function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function matchHumanChatter(msg, history = []) {
  const q = msg
    .trim()
    .toLowerCase()
    .replace(/[!?.,]+$/, "")
    .replace(/\bnhi\b/g, "nahi")
    .replace(/\bthk\b/g, "thik")
    .replace(/\btheek\b/g, "thik")
    .replace(/\bu\b/g, "you")
    .replace(/\br\b/g, "are")
    .replace(/\bur\b/g, "your")
    .replace(/\bwht\b/g, "what")
    .replace(/\bwat\b/g, "what")
    .replace(/\bplz\b/g, "please")
    .replace(/\s+/g, " ");

  const lastBot = [...(history || [])].reverse().find((m) => m.role === "assistant")?.text?.toLowerCase() || "";

  // Greetings
  if (/^(h+i+|h+e+y+|h+e+l+o+|h+l+o+|namaste|hola|yo|sup|good morning|good afternoon|good evening|gm)(\s+(bro|yaar|friend|ji|there|buddy|bot|ai))?$/.test(q)) {
    return pickRandom([
      "Hey! 👋 I'm doing great—how's your day going? What can I help you with today?",
      "Hello! 😊 Good to see you! Ask me anything—casual chat, coding, live weather, math, or facts.",
      "Hey there! 👋 Ready whenever you are. What's on your mind today?"
    ]);
  }

  // "Hey how are you" / "How are you" / Hinglish "kaise ho"
  if (/(how are you|how you doing|hows it going|how's it going|kaise ho|kya haal|sab badhiya|sab thik)/.test(q)) {
    return pickRandom([
      "I'm doing great, thanks for asking! 😊 Everything's running smoothly on my end. How are you doing today?",
      "Doing awesome! ⚡ Ready to chat, write code, solve math, or look things up for you. How about you?",
      "Main ekdam badhiya hoon! 😊 Aap batao, aaj kya plan hai—coding, padhai, ya bas chill chat?"
    ]);
  }

  // Reply to "How are you?" follow-up
  if (["fine", "i am fine", "im fine", "i'm fine", "good", "i am good", "im good", "great", "awesome", "mast", "badhiya", "ekdam badhiya", "thik hoon", "all good", "not bad"].includes(q)) {
    return pickRandom([
      "Glad to hear that! 😄 What would you like to explore or build today?",
      "Awesome! 😊 Feel free to ask me anything—coding help, quick calculations, weather, or general questions.",
      "Sahi hai! 😎 Batao kis topic par baat karein ya kya help chahiye?"
    ]);
  }

  if (["sad", "not good", "stressed", "tired", "bored", "i am bored", "i'm bored", "feeling low"].some((p) => q.includes(p))) {
    return pickRandom([
      "I hear you—some days feel heavy or slow. Take a short break, grab some water, and if you want a distraction, ask me for a joke, a fun fact, or let's build a quick mini-widget together!",
      "Happens to everyone! Want me to tell you a quick tech joke, an interesting space fact, or brainstorm a fun small project?"
    ]);
  }

  // "What are you doing" / "What's up"
  if (["what are you doing", "kya kar rahe", "kya chal raha", "whats up", "what's up", "wyd"].some((p) => q.includes(p))) {
    return pickRandom([
      "Just hanging out here, ready to help you brainstorm, code, calculate, or chat! What are you up to?",
      "Waiting for your next question! 😊 Try asking me anything—from casual questions to coding or live weather."
    ]);
  }

  // Identity / Capabilities
  if (/(who are you|what are you|what is your name|whats your name|your name|are you chatgpt|are you gpt|are you human|are you real|who made you|who built you|who created you)/.test(q)) {
    return "I'm **AuraMind**, an AI assistant built by **Naresh Behra**! 🤖\n\nI can chat naturally, answer general knowledge questions, write code, solve math & unit conversions, check live weather, analyze uploaded files, and preview HTML/CSS live in the Canvas.";
  }

  if (/(what can you do|help me|your features|how can you help|capabilities)/.test(q)) {
    return "Here's what I can do for you:\n\n- **Natural Chat & Q&A:** Talk casually or ask general knowledge questions (powered by Wikipedia & Dictionary live lookup)\n- **Coding & Live Canvas:** Write Python/JS/SQL or build HTML widgets you can preview right inside the app\n- **Math & Unit Engine:** Solve expressions like `(45 * 12) + sqrt(144)`, percentages, or unit conversions\n- **Live Weather:** Ask `weather in <city>` for real-time Open-Meteo conditions\n- **File Mini-RAG:** Drop any `.txt`, `.py`, `.json`, `.csv`, or `.md` file and ask questions about it!";
  }

  // Date & Time
  if (/(what time is it|current time|tell me the time|time now)/.test(q)) {
    return `The current local time is **${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}**.`;
  }
  if (/(what is today|today's date|todays date|current date|what day is it)/.test(q)) {
    return `Today is **${new Date().toLocaleDateString(undefined, { weekday: "long", year: "numeric", month: "long", day: "numeric" })}**.`;
  }

  // Jokes, Fun Facts, Motivation, Poems
  if (/(tell me a joke|make me laugh|funny joke|joke)/.test(q)) {
    return pickRandom([
      "Why do programmers prefer dark mode?\n\nBecause **light attracts bugs**! 🐛😄",
      "A SQL query walks into a bar, walks up to two tables, and asks...\n\n*\"Mind if I join you?\"* 😂",
      "How many programmers does it take to change a light bulb?\n\nNone—that's a **hardware problem**! 💡"
    ]);
  }

  if (/(fun fact|interesting fact|random fact|did you know)/.test(q)) {
    return pickRandom([
      "**Fun Fact:** Honey never spoils—archaeologists have found 3,000-year-old pots of honey in Egyptian tombs that are still completely edible! 🍯",
      "**Tech Fact:** The first computer bug was an actual moth found stuck inside a Harvard Mark II relay in 1947! 🦋",
      "**Space Fact:** One day on Venus is longer than one year on Venus because it rotates so slowly on its axis! 🪐"
    ]);
  }

  if (/(motivate|motivation|quote|inspire)/.test(q)) {
    return pickRandom([
      "> *\"The best way to predict the future is to build it.\"* — Stay consistent, ship one small thing every day, and you'll amaze yourself in six months! 🚀",
      "> *\"Code is like humor. When you have to explain it, it's bad.\"* Keep iterating, keep learning, and don't fear errors—every bug fixed makes you sharper! 💪"
    ]);
  }

  if (/(write a poem|poem for me|write poem)/.test(q)) {
    return "*Lines of logic, sparks of light,*\n*Ideas turning code at night.*\n*One small step, one steady start,*\n*Building craft with mind and heart.* ✨";
  }

  if (["good night", "gn"].includes(q)) return "Good night! 🌙 Rest well and recharge for tomorrow.";
  if (/^(thanks|thank you|thx|shukriya|dhanyawad)/.test(q)) return "You're very welcome! 😊 Let me know whenever you need anything else.";
  if (/^(bye|byee|goodbye|tata|see you|alvida)/.test(q)) return "Bye! 👋 Take care and come back anytime!";
  if (["ok", "okay", "cool", "nice", "great", "hmm", "acha", "accha", "haha", "lol"].includes(q)) {
    if (lastBot.includes("how are you")) {
      return "Glad to hear it! 😊 What can I help you with today?";
    }
    return pickRandom([
      "Got it! 😊 Anything else you'd like to ask or explore?",
      "Sounds good! Let me know what you'd like to work on next."
    ]);
  }

  return null;
}

function matchKB(query, kb) {
  const qLower = query.toLowerCase();
  const qTokens = new Set(qLower.match(/[a-z0-9]+/g) || []);
  let best = null;
  let bestScore = 0;

  for (const item of kb || []) {
    let score = 0;
    const kwList = (item.keywords || "").split(",");
    for (const rawKw of kwList) {
      const k = rawKw.trim().toLowerCase();
      if (k && qLower.includes(k)) score += 6;
    }
    const kwTokens = new Set((item.keywords || "").toLowerCase().match(/[a-z0-9]+/g) || []);
    const qWords = new Set((item.question || "").toLowerCase().match(/[a-z0-9]+/g) || []);
    qTokens.forEach((tok) => {
      if (kwTokens.has(tok)) score += 3;
      else if (qWords.has(tok) && tok.length > 2) score += 2;
    });
    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  }
  return bestScore >= 4 ? best : null;
}

// =========================================================================
// Multi-Provider Live LLM Client (Gemini, Groq, OpenAI, OpenRouter)
// =========================================================================
async function callLiveLLM(message, history, cfg, mode, attachedFile) {
  const key = (cfg.apiKey || "").trim();
  if (!key) return null;

  const kbContext = (cfg.kb || []).map((i) => `- ${i.question}: ${i.answer}`).join("\n");
  const modeHint = MODE_CONFIG[mode]?.systemHint || "";
  const fileSnippet = attachedFile
    ? `\n\nAttached File (${attachedFile.name}):\n${attachedFile.content.slice(0, 6000)}`
    : "";

  const fullSystem = `${cfg.systemPrompt}\n${modeHint}\n\nOwner Knowledge Base:\n${kbContext}${fileSnippet}`.trim();
  const recentHistory = (history || []).slice(-10);

  if (cfg.aiProvider === "gemini") {
    const model = cfg.modelName || "gemini-2.5-flash";
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`;
    const contents = [
      ...recentHistory.map((m) => ({
        role: m.role === "user" ? "user" : "model",
        parts: [{ text: m.text }]
      })),
      { role: "user", parts: [{ text: message }] }
    ];
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: fullSystem }] },
        contents
      })
    });
    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(errBody?.error?.message || `Gemini HTTP ${res.status}`);
    }
    const data = await res.json();
    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (reply) return { text: reply.trim(), source: `Gemini (${model})` };
    return null;
  }

  // OpenAI-compatible endpoints: Groq, OpenAI, OpenRouter
  const endpoints = {
    groq: "https://api.groq.com/openai/v1/chat/completions",
    openai: "https://api.openai.com/v1/chat/completions",
    openrouter: "https://openrouter.ai/api/v1/chat/completions"
  };
  const defaultModels = {
    groq: "llama-3.3-70b-versatile",
    openai: "gpt-4o-mini",
    openrouter: "meta-llama/llama-3.3-70b-instruct:free"
  };

  const url = endpoints[cfg.aiProvider];
  if (!url) return null;
  const model = cfg.modelName || defaultModels[cfg.aiProvider];

  const messages = [
    { role: "system", content: fullSystem },
    ...recentHistory.map((m) => ({
      role: m.role === "user" ? "user" : "assistant",
      content: m.text
    })),
    { role: "user", content: message }
  ];

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${key}`
    },
    body: JSON.stringify({ model, messages, temperature: 0.65 })
  });

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody?.error?.message || `${cfg.aiProvider} HTTP ${res.status}`);
  }
  const data = await res.json();
  const reply = data?.choices?.[0]?.message?.content;
  if (reply) return { text: reply.trim(), source: `${cfg.aiProvider.toUpperCase()} (${model})` };
  return null;
}

// Optional fast zero-key generative AI via Pollinations (returns null silently if unavailable)
async function tryFreeGenerativeAI(message, history, cfg, mode) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3800);
  try {
    const modeHint = MODE_CONFIG[mode]?.systemHint || "";
    const kbSummary = (cfg.kb || []).map((i) => `${i.question}: ${i.answer}`).join("\n");
    const sys = `${cfg.systemPrompt} ${modeHint}\nBe natural, friendly, accurate, and concise like ChatGPT.\nContext about creator:\n${kbSummary}`;
    const recent = (history || []).slice(-6).map((m) => ({
      role: m.role === "user" ? "user" : "assistant",
      content: m.text
    }));

    const res = await fetch("https://text.pollinations.ai/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        model: "openai",
        messages: [
          { role: "system", content: sys },
          ...recent,
          { role: "user", content: message }
        ]
      })
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const text = (await res.text()).trim();
    if (!text || text.startsWith("<!DOCTYPE") || text.startsWith("<html")) return null;
    return { text, source: "AuraMind AI" };
  } catch (_) {
    clearTimeout(timer);
    return null;
  }
}

// =========================================================================
// Main Unified Answer Pipeline
// =========================================================================
async function generateAssistantResponse({ message, history, cfg, mode, attachedFile }) {
  // 1. Live LLM if API key is configured
  if ((cfg.apiKey || "").trim()) {
    try {
      const llmRes = await callLiveLLM(message, history, cfg, mode, attachedFile);
      if (llmRes) return llmRes;
    } catch (err) {
      return {
        text: `Live AI connection error: \`${err.message}\`.\n\nCheck your API key in **Studio & Keys**.`,
        source: "API Warning"
      };
    }
  }

  // 2. Client-side File RAG if a document is attached
  if (attachedFile) {
    const ragRes = analyzeAttachedFile(attachedFile, message);
    if (ragRes) return ragRes;
  }

  // 3. Natural conversation (instant GPT-style small talk & common prompts)
  const chatReply = matchHumanChatter(message, history);
  if (chatReply) return { text: chatReply, source: "AuraMind Chat" };

  // 4. Owner Knowledge Base
  const kbHit = matchKB(message, cfg.kb);
  if (kbHit) return { text: kbHit.answer, source: `Knowledge • ${kbHit.question}` };

  // 5. Interactive HTML/SVG Artifacts (for Live Canvas)
  const qLower = message.toLowerCase();
  for (const art of HTML_ARTIFACTS) {
    if (art.match.some((k) => qLower.includes(k))) {
      return { text: art.answer, source: "Canvas Studio" };
    }
  }

  // 6. Math & Unit Conversions
  const mathRes = tryMathAndUnits(message);
  if (mathRes) return mathRes;

  // 7. Live Weather Card (Open-Meteo)
  if (cfg.allowWeatherLookup !== false) {
    const weatherRes = await tryWeatherTool(message);
    if (weatherRes) return weatherRes;
  }

  // 8. Built-in Tech & CS Topics
  for (const [kws, ans] of TOPIC_LIBRARY) {
    if (kws.some((k) => qLower.includes(k))) {
      return { text: ans, source: "Knowledge Engine" };
    }
  }

  // 9. Fast Zero-Key Free Generative GPT (when online & available)
  const freeAiRes = await tryFreeGenerativeAI(message, history, cfg, mode);
  if (freeAiRes) return freeAiRes;

  // 10. Dictionary & Wikipedia Live Search
  if (cfg.allowWebLookup !== false) {
    const webRes = await tryDictionaryAndWiki(message);
    if (webRes) return webRes;
  }

  // 11. Warm, conversational GPT-style fallback
  return {
    text: pickRandom([
      `Good question! While I don't have a live LLM key active right now, I'd love to help break down **"${message}"**—could you share a little more detail about what you're looking for (like code, an explanation, or a calculation)?`,
      `I hear you on **"${message}"**! If you want deeper open-ended AI answers on any topic, you can also plug in a free **Groq** or **Gemini** key under **Studio & Keys**, or ask me to check **Wikipedia**, **live weather**, **math**, or **code snippets** directly!`
    ]),
    source: "AuraMind Assistant"
  };
}

window.AuraEngine = {
  MODE_CONFIG,
  DEFAULT_CONFIG,
  loadConfig,
  saveConfig,
  evaluateMathExpression,
  analyzeAttachedFile,
  callLiveLLM,
  generateAssistantResponse
};
