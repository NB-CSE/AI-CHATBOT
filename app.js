/**
 * AI Assistant — Personal Chatbot Frontend
 * Hybrid Architecture:
 *   1. Uses Python backend (/api/*) when hosted with server.py (e.g. localhost:5050).
 *   2. Automatically switches to Client-Side Static Engine when hosted on GitHub Pages,
 *      so visitors on nb-cse.github.io/AI-CHATBOT/ get instant answers & live Wikipedia/Dictionary lookups!
 */

const SESSION_TOKEN_KEY = "naresh_bot_admin_token";
const STATIC_STORE_KEY = "naresh_bot_static_config_v1";

const state = {
  staticMode: false,
  publicInfo: null,
  history: [],
  adminToken: sessionStorage.getItem(SESSION_TOKEN_KEY) || ""
};

const els = {
  headerAvatar: document.getElementById("headerAvatar"),
  typingAvatar: document.getElementById("typingAvatar"),
  botNameDisplay: document.getElementById("botNameDisplay"),
  botTaglineDisplay: document.getElementById("botTaglineDisplay"),
  modeBadge: document.getElementById("modeBadge"),
  newChatBtn: document.getElementById("newChatBtn"),
  ownerSettingsBtn: document.getElementById("ownerSettingsBtn"),

  chatMessages: document.getElementById("chatMessages"),
  typingRow: document.getElementById("typingRow"),
  suggestionsBar: document.getElementById("suggestionsBar"),
  chatForm: document.getElementById("chatForm"),
  chatInput: document.getElementById("chatInput"),
  sendBtn: document.getElementById("sendBtn"),

  loginModal: document.getElementById("loginModal"),
  closeLoginBtn: document.getElementById("closeLoginBtn"),
  loginForm: document.getElementById("loginForm"),
  ownerPinInput: document.getElementById("ownerPinInput"),
  loginError: document.getElementById("loginError"),

  settingsModal: document.getElementById("settingsModal"),
  closeSettingsBtn: document.getElementById("closeSettingsBtn"),
  logoutBtn: document.getElementById("logoutBtn"),
  adminTabs: document.querySelectorAll(".admin-tab"),
  adminPanes: document.querySelectorAll(".admin-pane"),

  panePersona: document.getElementById("pane-persona"),
  setBotName: document.getElementById("setBotName"),
  setOwnerName: document.getElementById("setOwnerName"),
  setTagline: document.getElementById("setTagline"),
  setGreeting: document.getElementById("setGreeting"),
  setPrompts: document.getElementById("setPrompts"),

  addKbForm: document.getElementById("addKbForm"),
  kbQuestion: document.getElementById("kbQuestion"),
  kbKeywords: document.getElementById("kbKeywords"),
  kbAnswer: document.getElementById("kbAnswer"),
  adminKbList: document.getElementById("adminKbList"),

  paneEngine: document.getElementById("pane-engine"),
  setSystemPrompt: document.getElementById("setSystemPrompt"),
  setProvider: document.getElementById("setProvider"),
  setModelName: document.getElementById("setModelName"),
  setApiKey: document.getElementById("setApiKey"),
  apiKeyStatusBadge: document.getElementById("apiKeyStatusBadge"),
  clearApiKeyBtn: document.getElementById("clearApiKeyBtn"),
  setAllowWeb: document.getElementById("setAllowWeb"),
  setNewPin: document.getElementById("setNewPin"),

  adminLogsList: document.getElementById("adminLogsList"),
  toastContainer: document.getElementById("toastContainer")
};

// ==========================================================================
// Static / GitHub Pages Fallback Store & Answer Engine
// ==========================================================================
const DEFAULT_STATIC_CONFIG = {
  botName: "AI Assistant",
  ownerName: "Naresh Behra",
  tagline: "Ask anything — clear, thoughtful, accurate answers",
  greeting: "Hello! 👋 How can I help you today? Feel free to ask me any question—general knowledge, coding, math, definitions, or about Naresh Behra.",
  systemPrompt: "You are a thoughtful, clear, and highly accurate AI assistant.",
  suggestedPrompts: [
    "What is the main purpose of AI?",
    "Who is Naresh Behra?",
    "Python code for Fibonacci",
    "Calculate 15% of 2400"
  ],
  aiProvider: "gemini",
  apiKey: "",
  modelName: "gemini-2.5-flash",
  allowWebLookup: true,
  pinPlainFallback: "1234",
  kb: [
    {
      id: "kb_1",
      keywords: "who is naresh, naresh behra, owner, about naresh, developer, creator, bio, linkedin",
      question: "Who is Naresh Behra?",
      answer: "Naresh Behra is a developer.\n\n• **GitHub:** https://github.com/NB-CSE\n• **LinkedIn:** https://www.linkedin.com/in/naresh-behra-b25269381"
    },
    {
      id: "kb_2",
      keywords: "projects, portfolio, github, built, contact book, documind",
      question: "What projects has Naresh built?",
      answer: "Here are some key projects built by Naresh:\n\n1. **Simple Contact Book** — Live at https://nb-cse.github.io/CONTACT_BOOK/ (Source: https://github.com/NB-CSE/CONTACT_BOOK)\n2. **DocuMind AI** — Enterprise RAG Knowledge Copilot & Multi-Agent Workspace.\n3. **Personal AI Assistant** — Interactive chatbot with owner-locked admin settings."
    },
    {
      id: "kb_3",
      keywords: "contact naresh, email naresh, reach naresh, hire, connect",
      question: "How can I contact Naresh?",
      answer: "You can reach Naresh Behra through:\n• **Email:** `nareshbehra911@gmail.com`\n• **GitHub:** https://github.com/NB-CSE\n• **LinkedIn:** https://www.linkedin.com/in/naresh-behra-b25269381"
    },
    {
      id: "kb_4",
      keywords: "naresh skills, tech stack, languages, programming",
      question: "What are Naresh's technical skills?",
      answer: "Naresh works across modern web and AI engineering:\n• **Frontend:** HTML5, CSS3, JavaScript (ES6+), Responsive UI\n• **Backend & AI:** Python, REST APIs, RAG pipelines, AI Agent workflows\n• **Tools:** Git, GitHub, GitHub Pages"
    }
  ],
  logs: []
};

function getStaticConfig() {
  try {
    const raw = localStorage.getItem(STATIC_STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") return parsed;
    }
  } catch (_) {}
  localStorage.setItem(STATIC_STORE_KEY, JSON.stringify(DEFAULT_STATIC_CONFIG));
  return JSON.parse(JSON.stringify(DEFAULT_STATIC_CONFIG));
}

function saveStaticConfig(cfg) {
  localStorage.setItem(STATIC_STORE_KEY, JSON.stringify(cfg));
}

function normalizeHinglish(text) {
  let q = String(text || "").trim().toLowerCase().replace(/[!?.,]+$/, "").trim();
  q = q.replace(/(.)\1{2,}/g, "$1$1");
  const map = [
    [/\bbadiya+\b/g, "badhiya"], [/\bbadhia+\b/g, "badhiya"], [/\bbadya+\b/g, "badhiya"],
    [/\bekdum\b/g, "ekdam"], [/\btheek\b/g, "thik"], [/\bthk\b/g, "thik"],
    [/\bnhi\b/g, "nahi"], [/\bkch\b/g, "kuch"], [/\bkr\b/g, "kar"],
    [/\bkia\b/g, "kya"], [/\brha\b/g, "raha"], [/\brhe\b/g, "rahe"],
    [/\bhun\b/g, "hoon"], [/\bhu\b/g, "hoon"], [/\byr\b/g, "yaar"], [/\bbro+\b/g, "bro"]
  ];
  map.forEach(([pat, rep]) => { q = q.replace(pat, rep); });
  return q;
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function matchStaticHumanChat(msg) {
  const q = normalizeHinglish(msg);
  if (/^(h+i+|h+e+y+|h+e+l+o+|h+l+o+|y+o+|s+u+p+|hy+|namaste|hola|hi there|hey there|hello there)(\s+(bro|buddy|friend|yaar|ji|sir|mate))?$/.test(q)) {
    return [pick(["Hello! 👋 Kaise ho? Batao aaj kya chal raha hai?", "Hey! 😊 How's it going? What's on your mind today?"]), "Chat"];
  }
  if (q.includes("good morning") || q === "gm") return ["Good morning! ☀️ Hope you have a great day ahead!", "Chat"];
  if (q.includes("good night") || q === "gn") return ["Good night! 🌙 Sleep well and take care!", "Chat"];
  if (["kya kar rahe", "kya kar raha", "kar rahe ho", "kya chal raha", "kya ho raha", "aur batao", "or batao"].some((p) => q.includes(p))) {
    return [pick(["Bas yahin hoon, aapke messages ka wait kar raha tha! 😊 Aap batao kya kar rahe ho abhi?", "Kuch khaas nahi, bas fresh ideas aur sawalon ke liye ready baitha hoon! 😄 Aap sunao!"]), "Chat"];
  }
  if (["what are you doing", "what r u doing", "wyd", "what's up", "whats up"].some((p) => q.includes(p))) {
    return ["Just hanging out here and ready to chat! 😊 What are you up to today?", "Chat"];
  }
  if (["kaise ho", "kya haal", "kaisa hai", "sab thik", "sab badhiya"].some((p) => q.includes(p))) {
    return ["Main ekdam badhiya hoon! 😊 Aap sunao, aap kaise ho?", "Chat"];
  }
  if (["how are you", "how r u", "how's it going"].some((p) => q.includes(p))) {
    return ["I'm doing great, thanks for asking! 😊 How about you?", "Chat"];
  }
  if (["ekdam badhiya", "ekdam mast", "ekdam thik", "sab badhiya", "sab mast", "i am fine", "im fine", "i'm fine"].some((p) => q.includes(p)) || ["fine", "good", "great", "mast", "badhiya", "thik", "awesome"].includes(q)) {
    return [pick(["Arre wah, sun kar accha laga! 😄 Batao, aaj kis topic par baat karein?", "Sahi hai! 😎 Koi sawal hai, coding karni hai, ya bas chill chat?"]), "Chat"];
  }
  if (["kuch nahi", "nothing", "nothing much", "nm", "chill", "chilling", "just chilling", "timepass"].includes(q)) {
    return ["Haha, chill time bhi zaroori hai! 😄 Chaho toh koi random fact, tech topic, ya coding puzzle try karein?", "Chat"];
  }
  if (q.split(/\s+/).some((w) => ["haha", "hahaha", "lol", "lmao", "hehe"].includes(w))) {
    return ["Haha 😄", "Chat"];
  }
  if (["nice", "cool", "wah", "sahi hai", "ok", "okay", "hmm", "acha", "accha", "haan", "ha", "yes", "no", "nahi"].includes(q)) {
    return ["Cool! 😊 Aur kuch poochhna ya discuss karna ho toh batao.", "Chat"];
  }
  if (["khana khaya", "lunch", "dinner", "breakfast"].some((p) => q.includes(p))) {
    return ["Haha, main toh digital hoon—electricity aur code hi mera khana hai! 😄 Aapne khaya?", "Chat"];
  }
  if (/^(thanks|thank you|thx|shukriya|dhanyawad)/.test(q)) {
    return ["You're very welcome! 😊 Anytime!", "Chat"];
  }
  if (/^(bye|byee|tata|see you|alvida)/.test(q)) {
    return ["Bye! 👋 Take care and come back anytime!", "Chat"];
  }
  return [null, null];
}

function matchStaticKb(query, kbItems) {
  const qLower = query.toLowerCase();
  const qWords = new Set(qLower.match(/[a-z0-9]+/g) || []);
  let best = null;
  let bestScore = 0;

  kbItems.forEach((item) => {
    const kwTokens = new Set((item.keywords || "").toLowerCase().match(/[a-z0-9]+/g) || []);
    const qTokens = new Set((item.question || "").toLowerCase().match(/[a-z0-9]+/g) || []);
    let score = 0;
    qWords.forEach((w) => {
      if (kwTokens.has(w)) score += 3;
      else if (qTokens.has(w) && w.length > 2) score += 2;
    });
    (item.keywords || "").split(",").forEach((kw) => {
      const k = kw.trim().toLowerCase();
      if (k && qLower.includes(k)) score += 6;
    });
    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  });
  return bestScore >= 4 ? best : null;
}

const STATIC_TOPICS = [
  [["purpose of ai", "main purpose of ai", "what is ai", "artificial intelligence"], "Artificial Intelligence (AI) is designed to perform tasks requiring human intelligence—automation, assisting coding & research, data-driven decisions, and natural human-computer interaction."],
  [["machine learning", "what is ml", "deep learning"], "**Machine Learning (ML)** teaches computers to learn patterns from data (**Supervised**, **Unsupervised**, and **Reinforcement Learning**). **Deep Learning** uses multi-layered neural networks for vision, speech, and LLMs."],
  [["what is rag", "rag in ai", "retrieval augmented"], "**RAG (Retrieval-Augmented Generation)** retrieves relevant facts from external documents before generating an answer—improving accuracy and reducing hallucinations."],
  [["fibonacci"], "Here is **Fibonacci** in Python:\n\n```python\ndef fibonacci(n):\n    a, b = 0, 1\n    res = []\n    for _ in range(n):\n        res.append(a)\n        a, b = b, a + b\n    return res\n\nprint(fibonacci(10))\n```"],
  [["palindrome"], "Palindrome check in Python:\n\n```python\ndef is_palindrome(s):\n    c = ''.join(ch.lower() for ch in str(s) if ch.isalnum())\n    return c == c[::-1]\n```"],
  [["what is api", "rest api", "api"], "An **API** lets software systems communicate. **REST APIs** use HTTP (`GET`, `POST`, `PUT`, `DELETE`) with JSON payloads."],
  [["what is html", "html"], "**HTML** defines the structure of web pages using semantic tags (`<header>`, `<main>`, `<section>`, `<form>`)."],
  [["what is css", "css"], "**CSS** controls layout, colors, typography, and responsiveness using Flexbox, CSS Grid, and Media Queries."],
  [["javascript", "what is js"], "**JavaScript** powers interactive web pages, DOM manipulation, `fetch` API calls, and server-side apps via Node.js."],
  [["python", "what is python"], "**Python** is a versatile, readable programming language used for AI/ML, backend APIs (FastAPI/Django), data science, and automation."],
  [["git", "github"], "**Git** tracks code history (`git add`, `git commit`, `git push`), while **GitHub** hosts repositories for collaboration and GitHub Pages."]
];

const STATIC_CAPITALS = {
  india: "New Delhi", usa: "Washington, D.C.", "united states": "Washington, D.C.",
  uk: "London", france: "Paris", germany: "Berlin", japan: "Tokyo",
  china: "Beijing", australia: "Canberra", canada: "Ottawa", nepal: "Kathmandu"
};

async function staticGenerateReply(message, cfg) {
  const qLower = message.trim().toLowerCase();

  // Optional browser-side Gemini API if owner configured a key in Static Mode
  if ((cfg.apiKey || "").trim() && cfg.aiProvider === "gemini") {
    try {
      const kbCtx = (cfg.kb || []).map((i) => `- ${i.question}: ${i.answer}`).join("\n");
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(cfg.modelName || "gemini-2.5-flash")}:generateContent?key=${encodeURIComponent(cfg.apiKey.trim())}`;
      const resp = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: `${cfg.systemPrompt}\n\nKnowledge Base:\n${kbCtx}` }] },
          contents: [{ role: "user", parts: [{ text: message }] }]
        })
      });
      if (resp.ok) {
        const d = await resp.json();
        const txt = d?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (txt) return [txt.trim(), "Live AI (Gemini)"];
      }
    } catch (_) {}
  }

  const [chatR, chatS] = matchStaticHumanChat(message);
  if (chatR) return [chatR, chatS];

  const kbHit = matchStaticKb(message, cfg.kb || []);
  if (kbHit) return [kbHit.answer, `Knowledge • ${kbHit.question}`];

  // Percentage
  const mPct = qLower.match(/(\d+(?:\.\d+)?)\s*(?:%|percent)\s+of\s+(\d+(?:\.\d+)?)/);
  if (mPct) {
    const val = (parseFloat(mPct[1]) / 100) * parseFloat(mPct[2]);
    return [`**${mPct[1]}% of ${mPct[2]}** is **${Number.isInteger(val) ? val : val.toFixed(4)}**.`, "Calculator"];
  }

  // Unit conversions (km <-> miles)
  const mConv = qLower.match(/(-?\d+(?:\.\d+)?)\s*(km|miles?|kg|lbs?|c|f)\s+(?:to|in|into)\s+(km|miles?|kg|lbs?|c|f)\b/);
  if (mConv) {
    const v = parseFloat(mConv[1]);
    const s = mConv[2].replace(/s$/, ""), d = mConv[3].replace(/s$/, "");
    let out = null;
    if (s === "km" && d === "mile") out = v * 0.621371;
    else if (s === "mile" && d === "km") out = v * 1.60934;
    else if (s === "kg" && d === "lb") out = v * 2.20462;
    else if (s === "lb" && d === "kg") out = v * 0.453592;
    else if (s === "c" && d === "f") out = (v * 9) / 5 + 32;
    else if (s === "f" && d === "c") out = ((v - 32) * 5) / 9;
    if (out !== null) return [`**${mConv[1]} ${mConv[2]}** is equal to **${Number(out.toFixed(4))} ${mConv[3]}**.`, "Unit Converter"];
  }

  // Safe arithmetic
  const mathExpr = qLower.replace(/^(calculate|solve|what is|eval|compute)\s+/, "").replace(/[?=.]+$/, "").trim();
  if (/^[0-9+\-*/().\s]+$/.test(mathExpr) && /\d/.test(mathExpr)) {
    try {
      const res = Function(`"use strict"; return (${mathExpr})`)();
      if (typeof res === "number" && Number.isFinite(res)) {
        return [`\`${mathExpr}\` equals **${Number.isInteger(res) ? res : Number(res.toFixed(6))}**.`, "Calculator"];
      }
    } catch (_) {}
  }

  // Capitals
  const mCap = qLower.match(/capital of\s+([a-z\s]+)/);
  if (mCap) {
    const c = mCap[1].replace(/[?!.]+$/, "").trim();
    if (STATIC_CAPITALS[c]) return [`The capital of **${c.replace(/\b\w/g, (l) => l.toUpperCase())}** is **${STATIC_CAPITALS[c]}**.`, "Fact Lookup"];
  }

  // Topics
  for (const [kws, ans] of STATIC_TOPICS) {
    if (kws.some((k) => qLower.includes(k))) return [ans, "AI Assistant"];
  }

  // CORS Dictionary + Wikipedia Lookup
  if (cfg.allowWebLookup !== false) {
    const dictMatch = message.trim().match(/^(?:define|meaning of)\s+([a-zA-Z]+)[?!.]*$/i);
    if (dictMatch) {
      try {
        const dr = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(dictMatch[1])}`);
        if (dr.ok) {
          const dd = await dr.json();
          const def = dd?.[0]?.meanings?.[0]?.definitions?.[0]?.definition;
          if (def) return [`**${dd[0].word}** ${dd[0].phonetic || ""}\n• ${def}`, "Dictionary"];
        }
      } catch (_) {}
    }

    try {
      const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srlimit=1&format=json&origin=*&srsearch=${encodeURIComponent(message.trim())}`;
      const wr = await fetch(searchUrl);
      if (wr.ok) {
        const wd = await wr.json();
        const title = wd?.query?.search?.[0]?.title;
        if (title) {
          const sr = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, "_"))}`);
          if (sr.ok) {
            const sd = await sr.json();
            if (sd.extract) {
              const pageUrl = sd?.content_urls?.desktop?.page || "";
              return [`**${sd.title}**\n\n${sd.extract}${pageUrl ? `\n\nSource: ${pageUrl}` : ""}`, "Knowledge Lookup"];
            }
          }
        }
      }
    } catch (_) {}
  }

  return ["Got it! Tell me a little more about what you're looking for so I can give you the best answer. 😊", "Chat"];
}

// ==========================================================================
// Helpers
// ==========================================================================
function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatMessageText(text) {
  let html = escapeHtml(text);
  html = html.replace(/```(?:\w+)?\n([\s\S]*?)```/g, '<pre class="chat-code"><code>$1</code></pre>');
  html = html.replace(/`([^`]+)`/g, "<code>$1</code>");
  html = html.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/\*(.+?)\*/g, "<em>$1</em>");
  html = html.replace(/(https?:\/\/[^\s<]+?)([.,!?;:)\]]*)(?=\s|<br>|$)/g, '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>$2');
  html = html.replace(/\n/g, "<br>").replace(/<\/pre><br>/g, "</pre>");
  return html;
}

function getInitials(name) {
  const parts = String(name || "AI").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function showToast(msg) {
  const t = document.createElement("div");
  t.className = "toast";
  t.textContent = msg;
  els.toastContainer.appendChild(t);
  setTimeout(() => t.remove(), 3000);
}

// ==========================================================================
// Public Chat Initialization & Messaging
// ==========================================================================
function applyPublicInfoToUI(info, resetMessages) {
  state.publicInfo = info;
  const initials = getInitials(info.ownerName || info.botName);
  els.headerAvatar.textContent = initials;
  els.typingAvatar.textContent = initials;
  els.botNameDisplay.textContent = info.botName || "AI Assistant";
  els.botTaglineDisplay.textContent = info.tagline || "";
  els.modeBadge.textContent = info.liveAiEnabled ? "Live AI Active" : "Online";
  document.title = `${info.botName} — Personal Chatbot`;

  const prompts = info.suggestedPrompts || [];
  els.suggestionsBar.innerHTML = prompts
    .map((p) => `<button type="button" class="suggest-chip" data-prompt="${escapeHtml(p)}">${escapeHtml(p)}</button>`)
    .join("");

  if (resetMessages || els.chatMessages.children.length === 0) {
    els.chatMessages.innerHTML = "";
    state.history = [];
    appendMessage("bot", info.greeting || "Hello! Ask me anything.", "Welcome");
  }
}

async function loadPublicInfo(resetMessages = false) {
  try {
    const res = await fetch("/api/public/info");
    const ctype = res.headers.get("content-type") || "";
    if (!res.ok || !ctype.includes("application/json")) {
      throw new Error("Static hosting detected");
    }
    state.staticMode = false;
    const info = await res.json();
    applyPublicInfoToUI(info, resetMessages);
  } catch (_) {
    // Running on GitHub Pages / static host
    state.staticMode = true;
    const cfg = getStaticConfig();
    applyPublicInfoToUI({
      botName: cfg.botName,
      ownerName: cfg.ownerName,
      tagline: cfg.tagline,
      greeting: cfg.greeting,
      suggestedPrompts: cfg.suggestedPrompts,
      liveAiEnabled: Boolean((cfg.apiKey || "").trim())
    }, resetMessages);
  }
}

function appendMessage(role, text, metaLabel = "") {
  const row = document.createElement("div");
  row.className = `msg-row ${role === "user" ? "user" : "bot"}`;

  const initials = role === "user" ? "YOU" : getInitials(state.publicInfo?.ownerName || "AI");
  const bodyHtml = role === "user" ? escapeHtml(text) : formatMessageText(text);

  row.innerHTML = `
    <div class="msg-avatar">${escapeHtml(initials)}</div>
    <div class="msg-content">
      <div class="msg-bubble">${bodyHtml}</div>
      ${metaLabel ? `<div class="msg-meta">${escapeHtml(metaLabel)}</div>` : ""}
    </div>
  `;

  els.chatMessages.appendChild(row);
  els.chatMessages.scrollTop = els.chatMessages.scrollHeight;
}

async function sendMessage(text) {
  const clean = text.trim();
  if (!clean) return;

  appendMessage("user", clean);
  els.chatInput.value = "";
  els.sendBtn.disabled = true;
  els.typingRow.style.display = "flex";
  els.chatMessages.scrollTop = els.chatMessages.scrollHeight;

  try {
    if (state.staticMode) {
      const cfg = getStaticConfig();
      const [reply, source] = await staticGenerateReply(clean, cfg);
      const timeStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      cfg.logs.unshift({ query: clean.slice(0, 100), source, timestamp: timeStr });
      cfg.logs = cfg.logs.slice(0, 50);
      saveStaticConfig(cfg);
      state.history.push({ role: "user", text: clean });
      state.history.push({ role: "assistant", text: reply });
      appendMessage("bot", reply, `${source} • ${timeStr}`);
    } else {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: clean, history: state.history })
      });
      const data = await res.json();

      if (!res.ok) {
        appendMessage("bot", data.error || "Sorry, something went wrong.", "Error");
      } else {
        state.history.push({ role: "user", text: clean });
        state.history.push({ role: "assistant", text: data.reply });
        appendMessage("bot", data.reply, `${data.source} • ${data.timestamp}`);
      }
    }
  } catch (err) {
    appendMessage("bot", "Could not process your request right now. Please try again.", "Notice");
  } finally {
    els.typingRow.style.display = "none";
    els.sendBtn.disabled = false;
    els.chatInput.focus();
  }
}

els.chatForm.addEventListener("submit", (e) => {
  e.preventDefault();
  sendMessage(els.chatInput.value);
});

els.suggestionsBar.addEventListener("click", (e) => {
  const chip = e.target.closest(".suggest-chip");
  if (chip) sendMessage(chip.dataset.prompt);
});

els.newChatBtn.addEventListener("click", () => {
  loadPublicInfo(true);
  showToast("Started a fresh chat.");
});

// ==========================================================================
// Owner Authentication & Settings Panel
// ==========================================================================
function openModal(modal) {
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
}

function closeModal(modal) {
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
}

els.ownerSettingsBtn.addEventListener("click", async () => {
  if (state.adminToken) {
    const ok = await loadAdminSettings();
    if (ok) {
      openModal(els.settingsModal);
      return;
    }
  }
  els.loginError.textContent = "";
  els.ownerPinInput.value = "";
  openModal(els.loginModal);
  setTimeout(() => els.ownerPinInput.focus(), 100);
});

els.closeLoginBtn.addEventListener("click", () => closeModal(els.loginModal));
els.closeSettingsBtn.addEventListener("click", () => closeModal(els.settingsModal));

els.loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  els.loginError.textContent = "";
  const pin = els.ownerPinInput.value.trim();

  if (state.staticMode) {
    const cfg = getStaticConfig();
    if (pin !== (cfg.pinPlainFallback || "1234")) {
      els.loginError.textContent = "Incorrect Owner PIN.";
      return;
    }
    state.adminToken = "static_admin_ok";
    sessionStorage.setItem(SESSION_TOKEN_KEY, state.adminToken);
    closeModal(els.loginModal);
    await loadAdminSettings();
    openModal(els.settingsModal);
    showToast("Owner settings unlocked.");
    return;
  }

  try {
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin })
    });
    const data = await res.json();
    if (!res.ok) {
      els.loginError.textContent = data.error || "Invalid PIN.";
      return;
    }

    state.adminToken = data.token;
    sessionStorage.setItem(SESSION_TOKEN_KEY, data.token);
    closeModal(els.loginModal);
    await loadAdminSettings();
    openModal(els.settingsModal);
    showToast("Owner settings unlocked.");
  } catch (err) {
    els.loginError.textContent = "Server error during login.";
  }
});

els.logoutBtn.addEventListener("click", async () => {
  if (!state.staticMode) {
    try {
      await fetch("/api/admin/logout", {
        method: "POST",
        headers: { Authorization: `Bearer ${state.adminToken}` }
      });
    } catch (_) {}
  }
  state.adminToken = "";
  sessionStorage.removeItem(SESSION_TOKEN_KEY);
  closeModal(els.settingsModal);
  showToast("Owner settings locked.");
});

els.adminTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    const target = tab.dataset.tab;
    els.adminTabs.forEach((t) => t.classList.remove("active"));
    els.adminPanes.forEach((p) => p.classList.remove("active"));
    tab.classList.add("active");
    document.getElementById(`pane-${target}`).classList.add("active");
  });
});

async function loadAdminSettings() {
  if (state.staticMode) {
    const data = getStaticConfig();
    populateAdminFields(data);
    return true;
  }

  try {
    const res = await fetch("/api/admin/settings", {
      headers: { Authorization: `Bearer ${state.adminToken}` }
    });
    if (res.status === 401) {
      state.adminToken = "";
      sessionStorage.removeItem(SESSION_TOKEN_KEY);
      return false;
    }
    const data = await res.json();
    populateAdminFields(data);
    return true;
  } catch (err) {
    showToast("Could not load admin settings.");
    return false;
  }
}

function populateAdminFields(data) {
  els.setBotName.value = data.botName || "";
  els.setOwnerName.value = data.ownerName || "";
  els.setTagline.value = data.tagline || "";
  els.setGreeting.value = data.greeting || "";
  els.setPrompts.value = (data.suggestedPrompts || []).join("\n");

  els.setSystemPrompt.value = data.systemPrompt || "";
  els.setProvider.value = data.aiProvider || "gemini";
  els.setModelName.value = data.modelName || "gemini-2.5-flash";
  els.setApiKey.value = "";
  const hasKey = Boolean(data.hasApiKey || (data.apiKey || "").trim());
  els.apiKeyStatusBadge.textContent = hasKey ? `(Active: ${data.maskedApiKey || "Configured"})` : "(Not configured — using built-in engine)";
  els.setAllowWeb.checked = Boolean(data.allowWebLookup);
  els.setNewPin.value = "";

  renderAdminKb(data.kb || []);
  renderAdminLogs(data.logs || []);
}

function renderAdminKb(items) {
  if (!items.length) {
    els.adminKbList.innerHTML = `<p class="muted-note">No custom Q&amp;A added yet.</p>`;
    return;
  }
  els.adminKbList.innerHTML = items
    .map(
      (item) => `
      <div class="kb-item">
        <div>
          <strong>${escapeHtml(item.question)}</strong>
          <div class="muted-note">Keywords: ${escapeHtml(item.keywords)}</div>
          <p>${escapeHtml(item.answer)}</p>
        </div>
        <button type="button" class="btn-del-sm" data-del-kb="${escapeHtml(item.id)}">Delete</button>
      </div>
    `
    )
    .join("");
}

function renderAdminLogs(logs) {
  if (!logs.length) {
    els.adminLogsList.innerHTML = `<p class="muted-note">No visitor questions logged yet.</p>`;
    return;
  }
  els.adminLogsList.innerHTML = logs
    .map(
      (l) => `
      <div class="log-item">
        <div>
          <strong>${escapeHtml(l.query)}</strong>
          <div class="muted-note">Answered via: ${escapeHtml(l.source)}</div>
        </div>
        <span class="muted-note">${escapeHtml(l.timestamp)}</span>
      </div>
    `
    )
    .join("");
}

els.panePersona.addEventListener("submit", async (e) => {
  e.preventDefault();
  const payload = {
    botName: els.setBotName.value.trim(),
    ownerName: els.setOwnerName.value.trim(),
    tagline: els.setTagline.value.trim(),
    greeting: els.setGreeting.value.trim(),
    suggestedPrompts: els.setPrompts.value.split("\n").map((s) => s.trim()).filter(Boolean)
  };
  await saveAdminPayload(payload, "Persona settings saved!");
  loadPublicInfo(false);
});

els.paneEngine.addEventListener("submit", async (e) => {
  e.preventDefault();
  const payload = {
    systemPrompt: els.setSystemPrompt.value.trim(),
    aiProvider: els.setProvider.value,
    modelName: els.setModelName.value.trim(),
    allowWebLookup: els.setAllowWeb.checked
  };
  if (els.setApiKey.value.trim()) payload.apiKey = els.setApiKey.value.trim();
  if (els.setNewPin.value.trim()) payload.newPin = els.setNewPin.value.trim();

  const ok = await saveAdminPayload(payload, "Engine & security settings saved!");
  if (ok) {
    loadAdminSettings();
    loadPublicInfo(false);
  }
});

els.clearApiKeyBtn.addEventListener("click", async () => {
  const ok = await saveAdminPayload({ apiKey: "__CLEAR__" }, "API Key removed.");
  if (ok) {
    loadAdminSettings();
    loadPublicInfo(false);
  }
});

async function saveAdminPayload(payload, successMsg) {
  if (state.staticMode) {
    const cfg = getStaticConfig();
    Object.keys(payload).forEach((k) => {
      if (k === "newPin") cfg.pinPlainFallback = payload[k];
      else if (k === "apiKey" && payload[k] === "__CLEAR__") cfg.apiKey = "";
      else cfg[k] = payload[k];
    });
    saveStaticConfig(cfg);
    showToast(successMsg);
    return true;
  }

  try {
    const res = await fetch("/api/admin/settings", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${state.adminToken}`
      },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Failed to save settings.");
      return false;
    }
    showToast(successMsg);
    return true;
  } catch (err) {
    showToast("Network error saving settings.");
    return false;
  }
}

els.addKbForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const itemPayload = {
    question: els.kbQuestion.value.trim(),
    keywords: els.kbKeywords.value.trim(),
    answer: els.kbAnswer.value.trim()
  };

  if (state.staticMode) {
    const cfg = getStaticConfig();
    cfg.kb.unshift({ id: "kb_" + Date.now(), ...itemPayload });
    saveStaticConfig(cfg);
    els.addKbForm.reset();
    showToast("Knowledge Base updated!");
    loadAdminSettings();
    return;
  }

  const res = await fetch("/api/admin/kb", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${state.adminToken}`
    },
    body: JSON.stringify(itemPayload)
  });
  const data = await res.json();
  if (!res.ok) {
    showToast(data.error || "Failed to add Q&A.");
    return;
  }
  els.addKbForm.reset();
  showToast("Knowledge Base updated!");
  loadAdminSettings();
});

els.adminKbList.addEventListener("click", async (e) => {
  const btn = e.target.closest("[data-del-kb]");
  if (!btn) return;
  const id = btn.dataset.delKb;

  if (state.staticMode) {
    const cfg = getStaticConfig();
    cfg.kb = cfg.kb.filter((x) => x.id !== id);
    saveStaticConfig(cfg);
    showToast("Entry deleted.");
    loadAdminSettings();
    return;
  }

  const res = await fetch(`/api/admin/kb/${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${state.adminToken}` }
  });
  if (res.ok) {
    showToast("Entry deleted.");
    loadAdminSettings();
  }
});

[els.loginModal, els.settingsModal].forEach((m) => {
  m.addEventListener("click", (e) => {
    if (e.target === m) closeModal(m);
  });
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeModal(els.loginModal);
    closeModal(els.settingsModal);
  }
});

loadPublicInfo(true);
