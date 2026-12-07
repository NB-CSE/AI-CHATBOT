/**
 * app.js — AuraMind UI Controller
 * Handles threads, Markdown rendering, streaming, Artifact Canvas,
 * voice I/O, drag-drop file attachments, and Studio settings.
 */

const THREADS_KEY = "auramind_threads_v1";
const THEME_KEY = "auramind_theme_v1";
const SERVER_TOKEN_KEY = "auramind_server_token";

const appState = {
  backendMode: false,
  serverLiveAi: false,
  serverToken: sessionStorage.getItem(SERVER_TOKEN_KEY) || "",
  cfg: window.AuraEngine.loadConfig(),
  mode: "twin",
  threads: [],
  activeThreadId: null,
  attachedFile: null,
  isGenerating: false,
  abortStream: false,
  lastArtifactHtml: "",
  speechRec: null,
  isListening: false,
  codeRegistry: {}
};

const dom = {
  sidebar: document.getElementById("sidebar"),
  sidebarScrim: document.getElementById("sidebarScrim"),
  toggleSidebarBtn: document.getElementById("toggleSidebarBtn"),
  closeSidebarBtn: document.getElementById("closeSidebarBtn"),
  sidebarLogo: document.getElementById("sidebarLogo"),
  sidebarBrandName: document.getElementById("sidebarBrandName"),
  newChatBtn: document.getElementById("newChatBtn"),
  threadSearchInput: document.getElementById("threadSearchInput"),
  threadList: document.getElementById("threadList"),
  exportChatBtn: document.getElementById("exportChatBtn"),
  openStudioBtn: document.getElementById("openStudioBtn"),
  headerStudioBtn: document.getElementById("headerStudioBtn"),

  botNameDisplay: document.getElementById("botNameDisplay"),
  botTaglineDisplay: document.getElementById("botTaglineDisplay"),
  engineStatusBadge: document.getElementById("engineStatusBadge"),
  themeToggleBtn: document.getElementById("themeToggleBtn"),
  themeIconSun: document.getElementById("themeIconSun"),
  themeIconMoon: document.getElementById("themeIconMoon"),
  toggleCanvasBtn: document.getElementById("toggleCanvasBtn"),

  modePills: document.querySelectorAll(".mode-pill"),
  chatDropZone: document.getElementById("chatDropZone"),
  dropOverlay: document.getElementById("dropOverlay"),
  chatMessages: document.getElementById("chatMessages"),
  typingRow: document.getElementById("typingRow"),
  typingAvatar: document.getElementById("typingAvatar"),
  typingLabel: document.getElementById("typingLabel"),
  suggestionsBar: document.getElementById("suggestionsBar"),

  attachmentBar: document.getElementById("attachmentBar"),
  attachmentName: document.getElementById("attachmentName"),
  attachmentSize: document.getElementById("attachmentSize"),
  removeAttachmentBtn: document.getElementById("removeAttachmentBtn"),

  chatForm: document.getElementById("chatForm"),
  fileInput: document.getElementById("fileInput"),
  attachBtn: document.getElementById("attachBtn"),
  chatInput: document.getElementById("chatInput"),
  micBtn: document.getElementById("micBtn"),
  sendBtn: document.getElementById("sendBtn"),
  sendIcon: document.getElementById("sendIcon"),
  stopIcon: document.getElementById("stopIcon"),

  canvasPane: document.getElementById("canvasPane"),
  canvasTitle: document.getElementById("canvasTitle"),
  canvasFrame: document.getElementById("canvasFrame"),
  canvasCodeView: document.getElementById("canvasCodeView"),
  downloadArtifactBtn: document.getElementById("downloadArtifactBtn"),
  closeCanvasBtn: document.getElementById("closeCanvasBtn"),
  canvasSegBtns: document.querySelectorAll("[data-canvas-view]"),

  loginModal: document.getElementById("loginModal"),
  closeLoginBtn: document.getElementById("closeLoginBtn"),
  loginForm: document.getElementById("loginForm"),
  ownerPinInput: document.getElementById("ownerPinInput"),
  loginError: document.getElementById("loginError"),

  settingsModal: document.getElementById("settingsModal"),
  closeSettingsBtn: document.getElementById("closeSettingsBtn"),
  logoutBtn: document.getElementById("logoutBtn"),
  studioScopeNote: document.getElementById("studioScopeNote"),
  tabBtns: document.querySelectorAll(".tab-btn"),
  tabPanes: document.querySelectorAll(".tab-pane"),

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
  testApiBtn: document.getElementById("testApiBtn"),
  clearApiKeyBtn: document.getElementById("clearApiKeyBtn"),
  setAllowWeb: document.getElementById("setAllowWeb"),
  setAllowWeather: document.getElementById("setAllowWeather"),
  pinChangeWrap: document.getElementById("pinChangeWrap"),
  setNewPin: document.getElementById("setNewPin"),

  exportConfigBtn: document.getElementById("exportConfigBtn"),
  importConfigInput: document.getElementById("importConfigInput"),
  resetDefaultsBtn: document.getElementById("resetDefaultsBtn"),
  adminLogsList: document.getElementById("adminLogsList"),
  toastContainer: document.getElementById("toastContainer")
};

// =========================================================================
// Helpers & Markdown Renderer
// =========================================================================
function escapeHtml(text) {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function initials(name) {
  const parts = String(name || "NB").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function showToast(msg) {
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = msg;
  dom.toastContainer.appendChild(el);
  setTimeout(() => el.remove(), 2800);
}

function formatInlineMarkdown(text) {
  let out = escapeHtml(text);
  out = out.replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>');
  out = out.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/\*(.+?)\*/g, "<em>$1</em>");
  out = out.replace(
    /(https?:\/\/[^\s<]+?)([.,!?;:)\]]*)(?=\s|$)/g,
    '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>$2'
  );
  return out;
}

function renderMarkdown(rawText, registerCode = true) {
  const codePlaceholders = [];
  let textWithTokens = String(rawText || "").replace(/```(\w*)\r?\n([\s\S]*?)```/g, (_, lang, code) => {
    const idx = codePlaceholders.length;
    const cleanLang = (lang || "code").toLowerCase();
    const id = `code_${Date.now()}_${Math.random().toString(36).slice(2, 7)}_${idx}`;
    if (registerCode) {
      appState.codeRegistry[id] = { lang: cleanLang, code: code.trimEnd() };
    }
    const canPreview = cleanLang === "html" || cleanLang === "svg" || code.trim().startsWith("<!DOCTYPE") || code.trim().startsWith("<svg");

    const blockHtml = `
      <div class="code-block-card">
        <div class="code-block-head">
          <span>${escapeHtml(cleanLang)}</span>
          <div class="code-actions">
            ${canPreview ? `<button type="button" class="code-btn preview-btn" data-preview-id="${id}">Preview Live</button>` : ""}
            <button type="button" class="code-btn" data-copy-id="${id}">Copy</button>
          </div>
        </div>
        <pre><code>${escapeHtml(code.trimEnd())}</code></pre>
      </div>`;
    codePlaceholders.push(blockHtml);
    return `\n@@CODE_BLOCK_${idx}@@\n`;
  });

  const lines = textWithTokens.split(/\r?\n/);
  const htmlParts = [];
  let inUl = false;
  let inOl = false;

  const closeLists = () => {
    if (inUl) { htmlParts.push("</ul>"); inUl = false; }
    if (inOl) { htmlParts.push("</ol>"); inOl = false; }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      closeLists();
      continue;
    }

    const tokenMatch = line.match(/^@@CODE_BLOCK_(\d+)@@$/);
    if (tokenMatch) {
      closeLists();
      htmlParts.push(codePlaceholders[Number(tokenMatch[1])]);
      continue;
    }

    if (line.startsWith("### ")) {
      closeLists();
      htmlParts.push(`<h3>${formatInlineMarkdown(line.slice(4))}</h3>`);
    } else if (line.startsWith("## ") || line.startsWith("# ")) {
      closeLists();
      const content = line.replace(/^#{1,3}\s+/, "");
      htmlParts.push(`<h2>${formatInlineMarkdown(content)}</h2>`);
    } else if (line.startsWith("> ")) {
      closeLists();
      htmlParts.push(`<blockquote>${formatInlineMarkdown(line.slice(2))}</blockquote>`);
    } else if (/^[-*•]\s+/.test(line)) {
      if (inOl) { htmlParts.push("</ol>"); inOl = false; }
      if (!inUl) { htmlParts.push("<ul>"); inUl = true; }
      htmlParts.push(`<li>${formatInlineMarkdown(line.replace(/^[-*•]\s+/, ""))}</li>`);
    } else if (/^\d+\.\s+/.test(line)) {
      if (inUl) { htmlParts.push("</ul>"); inUl = false; }
      if (!inOl) { htmlParts.push("<ol>"); inOl = true; }
      htmlParts.push(`<li>${formatInlineMarkdown(line.replace(/^\d+\.\s+/, ""))}</li>`);
    } else {
      closeLists();
      htmlParts.push(`<p>${formatInlineMarkdown(line)}</p>`);
    }
  }
  closeLists();
  return htmlParts.join("");
}

function renderToolCardHtml(card) {
  if (!card) return "";
  if (card.type === "weather") {
    const loc = [card.city, card.region, card.country].filter(Boolean).join(", ");
    return `
      <div class="tool-card">
        <div class="weather-widget-top">
          <div>
            <strong>${escapeHtml(loc)}</strong>
            <div class="note-muted">${escapeHtml(card.desc)} &bull; ${card.isDay ? "Daytime" : "Nighttime"}</div>
          </div>
          <div class="weather-temp-big">${card.icon} ${Number(card.temp).toFixed(1)}°C</div>
        </div>
        <div class="weather-grid">
          <div class="weather-stat"><span>Feels Like</span><strong>${Number(card.apparent).toFixed(1)}°C</strong></div>
          <div class="weather-stat"><span>Humidity</span><strong>${card.humidity}%</strong></div>
          <div class="weather-stat"><span>Wind</span><strong>${card.wind} km/h</strong></div>
        </div>
      </div>`;
  }
  if (card.type === "dictionary") {
    return `
      <div class="tool-card">
        <div><strong>${escapeHtml(card.word)}</strong> <span class="note-muted">${escapeHtml(card.phonetic)} &bull; <em>${escapeHtml(card.partOfSpeech)}</em></span></div>
        <p style="margin-top:6px;">${escapeHtml(card.definition)}</p>
        ${card.example ? `<p class="note-muted" style="margin-top:4px;">"${escapeHtml(card.example)}"</p>` : ""}
      </div>`;
  }
  if (card.type === "wiki") {
    return `
      <div class="tool-card">
        <div><strong>${escapeHtml(card.title)}</strong></div>
        ${card.description ? `<div class="note-muted">${escapeHtml(card.description)}</div>` : ""}
        ${card.url ? `<div style="margin-top:6px;"><a href="${escapeHtml(card.url)}" target="_blank" rel="noopener noreferrer">Read full article on Wikipedia &rarr;</a></div>` : ""}
      </div>`;
  }
  return "";
}

// =========================================================================
// Theme & Mode Setup
// =========================================================================
function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem(THEME_KEY, theme);
  const isDark = theme === "dark";
  dom.themeIconSun.style.display = isDark ? "block" : "none";
  dom.themeIconMoon.style.display = isDark ? "none" : "block";
}

function setMode(mode) {
  appState.mode = mode;
  document.documentElement.setAttribute("data-mode", mode);
  dom.modePills.forEach((btn) => {
    const active = btn.dataset.mode === mode;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-selected", String(active));
  });
  renderSuggestions();
}

// =========================================================================
// Thread Persistence & Sidebar
// =========================================================================
function loadThreads() {
  try {
    const raw = localStorage.getItem(THREADS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length) {
        appState.threads = parsed;
        appState.activeThreadId = parsed[0].id;
        return;
      }
    }
  } catch (_) {}
  createNewThread(false);
}

function saveThreads() {
  localStorage.setItem(THREADS_KEY, JSON.stringify(appState.threads.slice(0, 30)));
}

function getActiveThread() {
  return appState.threads.find((t) => t.id === appState.activeThreadId) || appState.threads[0];
}

function createNewThread(switchNow = true) {
  const thread = {
    id: "thr_" + Date.now(),
    title: "New Conversation",
    updatedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    messages: []
  };
  appState.threads.unshift(thread);
  appState.activeThreadId = thread.id;
  saveThreads();
  if (switchNow) {
    renderThreadList();
    renderChatView();
    closeMobileSidebar();
  }
}

function deleteThread(id) {
  appState.threads = appState.threads.filter((t) => t.id !== id);
  if (!appState.threads.length) {
    createNewThread(false);
  } else if (appState.activeThreadId === id) {
    appState.activeThreadId = appState.threads[0].id;
  }
  saveThreads();
  renderThreadList();
  renderChatView();
}

function renderThreadList() {
  const filter = (dom.threadSearchInput.value || "").trim().toLowerCase();
  const visible = appState.threads.filter((t) => t.title.toLowerCase().includes(filter));

  if (!visible.length) {
    dom.threadList.innerHTML = `<div class="note-muted" style="padding:8px;">No matching chats.</div>`;
    return;
  }

  dom.threadList.innerHTML = visible
    .map(
      (t) => `
      <div class="thread-item ${t.id === appState.activeThreadId ? "active" : ""}" data-thread-id="${escapeHtml(t.id)}">
        <div class="thread-info">
          <div class="thread-title">${escapeHtml(t.title)}</div>
          <div class="thread-meta">${escapeHtml(t.updatedAt)} &bull; ${t.messages.length} msgs</div>
        </div>
        <button type="button" class="thread-del" data-del-thread="${escapeHtml(t.id)}" title="Delete">&times;</button>
      </div>`
    )
    .join("");
}

function renderSuggestions() {
  const modePrompts = window.AuraEngine.MODE_CONFIG[appState.mode]?.prompts || [];
  const prompts = appState.mode === "twin" && appState.cfg.suggestedPrompts?.length
    ? appState.cfg.suggestedPrompts
    : modePrompts;

  dom.suggestionsBar.innerHTML = prompts
    .map((p) => `<button type="button" class="suggest-chip" data-prompt="${escapeHtml(p)}">${escapeHtml(p)}</button>`)
    .join("");
}

// =========================================================================
// Chat Rendering & Streaming
// =========================================================================
function applyBrandingToUI() {
  const cfg = appState.cfg;
  const init = initials(cfg.ownerName || cfg.botName);
  dom.sidebarLogo.textContent = init;
  dom.typingAvatar.textContent = init;
  dom.sidebarBrandName.textContent = cfg.botName || "AuraMind";
  dom.botNameDisplay.textContent = cfg.botName || "AuraMind";
  dom.botTaglineDisplay.textContent = cfg.tagline || "";
  document.title = `${cfg.botName || "AuraMind"} — Personal AI Studio`;

  const hasKey = Boolean((cfg.apiKey || "").trim()) || appState.backendMode;
  dom.engineStatusBadge.textContent = (cfg.apiKey || "").trim()
    ? `${cfg.aiProvider.toUpperCase()} Live`
    : appState.backendMode
      ? "Backend Active"
      : "Smart Engine";
}

function buildMessageElement(msg, index) {
  const row = document.createElement("div");
  row.className = `msg-row ${msg.role === "user" ? "user" : "bot"}`;
  const init = msg.role === "user" ? "YOU" : initials(appState.cfg.ownerName || "AI");

  const contentHtml = msg.role === "user"
    ? `<p>${escapeHtml(msg.text)}</p>${msg.attachmentName ? `<div class="note-muted" style="margin-top:6px;">📎 Attached: ${escapeHtml(msg.attachmentName)}</div>` : ""}`
    : `${renderMarkdown(msg.text)}${renderToolCardHtml(msg.toolCard)}`;

  const actionsHtml = msg.role === "bot"
    ? `<div class="msg-actions">
         <button type="button" class="msg-act-btn" data-speak-idx="${index}">Speak</button>
         <button type="button" class="msg-act-btn" data-copy-msg="${index}">Copy</button>
         ${index > 0 ? `<button type="button" class="msg-act-btn" data-regen-idx="${index}">Retry</button>` : ""}
       </div>`
    : "";

  row.innerHTML = `
    <div class="avatar-badge ${msg.role === "user" ? "user" : "bot"}">${escapeHtml(init)}</div>
    <div class="msg-body-wrap">
      <div class="msg-bubble">${contentHtml}</div>
      <div class="msg-footer">
        <span class="msg-meta">${escapeHtml(msg.meta || "")}</span>
        ${actionsHtml}
      </div>
    </div>
  `;
  return row;
}

function renderChatView() {
  appState.codeRegistry = {};
  const thread = getActiveThread();
  dom.chatMessages.innerHTML = "";

  if (!thread.messages.length) {
    const hero = document.createElement("div");
    hero.className = "welcome-hero";
    hero.innerHTML = `
      <h2>Welcome to ${escapeHtml(appState.cfg.botName)}</h2>
      <div class="welcome-greeting" style="margin-bottom:14px;color:var(--muted);font-size:0.88rem;line-height:1.55;">${renderMarkdown(appState.cfg.greeting, false)}</div>
      <div class="capability-grid">
        <button type="button" class="cap-card" data-quick-mode="explorer" data-quick-prompt="Weather in Delhi">
          <span class="cap-title">🌤️ Live Weather Card</span>
          <span class="cap-sub">Real-time Open-Meteo metrics in chat</span>
        </button>
        <button type="button" class="cap-card" data-quick-mode="coder" data-quick-prompt="Build a live digital clock widget in HTML">
          <span class="cap-title">🎨 Live Artifact Canvas</span>
          <span class="cap-sub">Run generated HTML/CSS/JS side-by-side</span>
        </button>
        <button type="button" class="cap-card" data-quick-mode="math" data-quick-prompt="Calculate (45 * 12) + sqrt(144)">
          <span class="cap-title">🧮 Math &amp; Unit Engine</span>
          <span class="cap-sub">Safe expression solver &amp; unit converter</span>
        </button>
        <button type="button" class="cap-card" data-quick-action="attach">
          <span class="cap-title">📎 Drop &amp; Chat (Mini-RAG)</span>
          <span class="cap-sub">Attach .txt, .py, .json, .csv &amp; ask questions</span>
        </button>
      </div>
    `;
    dom.chatMessages.appendChild(hero);
  } else {
    thread.messages.forEach((msg, idx) => {
      dom.chatMessages.appendChild(buildMessageElement(msg, idx));
    });
  }

  dom.chatMessages.scrollTop = dom.chatMessages.scrollHeight;
}

function setGeneratingState(active) {
  appState.isGenerating = active;
  dom.sendIcon.style.display = active ? "none" : "block";
  dom.stopIcon.style.display = active ? "block" : "none";
  dom.typingRow.style.display = active ? "flex" : "none";
  dom.sendBtn.setAttribute("aria-label", active ? "Stop generating" : "Send message");
}

async function streamBotMessage(fullText, meta, toolCard) {
  const thread = getActiveThread();
  const msgObj = { role: "bot", text: "", meta, toolCard };
  thread.messages.push(msgObj);
  const idx = thread.messages.length - 1;

  // Create live row
  const rowEl = buildMessageElement(msgObj, idx);
  const bubbleEl = rowEl.querySelector(".msg-bubble");
  dom.chatMessages.appendChild(rowEl);

  const words = fullText.split(/(\s+)/);
  let built = "";
  const chunkSize = words.length > 140 ? 6 : 3;

  for (let i = 0; i < words.length; i += chunkSize) {
    if (appState.abortStream) break;
    built += words.slice(i, i + chunkSize).join("");
    msgObj.text = built;
    bubbleEl.innerHTML = renderMarkdown(built, false);
    dom.chatMessages.scrollTop = dom.chatMessages.scrollHeight;
    await new Promise((r) => setTimeout(r, 16));
  }

  msgObj.text = appState.abortStream ? built + " *(stopped)*" : fullText;
  bubbleEl.innerHTML = `${renderMarkdown(msgObj.text)}${renderToolCardHtml(toolCard)}`;

  // Auto-open Canvas if an HTML artifact was generated
  const codeIds = Object.keys(appState.codeRegistry);
  const lastId = codeIds[codeIds.length - 1];
  if (lastId && (appState.codeRegistry[lastId].lang === "html" || appState.codeRegistry[lastId].lang === "svg")) {
    const code = appState.codeRegistry[lastId].code;
    if (code.includes("<!DOCTYPE") || code.includes("<svg") || code.includes("<style")) {
      openCanvas(code, "Interactive Preview");
    }
  }

  saveThreads();
  renderThreadList();
  dom.chatMessages.scrollTop = dom.chatMessages.scrollHeight;
}

async function handleUserMessage(rawText) {
  const clean = rawText.trim();
  if (!clean || appState.isGenerating) return;

  const thread = getActiveThread();
  if (thread.messages.length === 0) {
    thread.title = clean.slice(0, 38) + (clean.length > 38 ? "..." : "");
    // Remove welcome hero on first message
    dom.chatMessages.innerHTML = "";
  }

  const timeStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const userMsg = {
    role: "user",
    text: clean,
    meta: timeStr,
    attachmentName: appState.attachedFile?.name || ""
  };
  thread.messages.push(userMsg);
  thread.updatedAt = timeStr;
  dom.chatMessages.appendChild(buildMessageElement(userMsg, thread.messages.length - 1));

  const currentAttachment = appState.attachedFile;
  clearAttachment();
  dom.chatInput.value = "";
  dom.chatInput.style.height = "auto";
  dom.chatMessages.scrollTop = dom.chatMessages.scrollHeight;

  appState.abortStream = false;
  setGeneratingState(true);
  dom.typingLabel.textContent = currentAttachment ? `Analyzing ${currentAttachment.name}...` : "Thinking...";

  try {
    let replyData;
    if (appState.backendMode && appState.serverLiveAi && !(appState.cfg.apiKey || "").trim() && !currentAttachment) {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: clean,
          mode: appState.mode,
          history: thread.messages.slice(-10).map((m) => ({ role: m.role === "user" ? "user" : "assistant", text: m.text }))
        })
      });
      if (res.ok) {
        const d = await res.json();
        replyData = { text: d.reply, source: d.source || "Server", toolCard: d.toolCard };
      }
    }

    if (!replyData) {
      const history = thread.messages.slice(0, -1).map((m) => ({
        role: m.role === "user" ? "user" : "assistant",
        text: m.text
      }));
      replyData = await window.AuraEngine.generateAssistantResponse({
        message: clean,
        history,
        cfg: appState.cfg,
        mode: appState.mode,
        attachedFile: currentAttachment
      });
    }

    // Save log
    appState.cfg.logs = [
      { query: clean.slice(0, 90), source: replyData.source, time: timeStr },
      ...(appState.cfg.logs || [])
    ].slice(0, 40);
    window.AuraEngine.saveConfig(appState.cfg);

    dom.typingRow.style.display = "none";
    await streamBotMessage(replyData.text, `${replyData.source} • ${timeStr}`, replyData.toolCard);
  } catch (err) {
    dom.typingRow.style.display = "none";
    await streamBotMessage("Something went wrong while generating a reply. Please try again.", "Notice");
  } finally {
    setGeneratingState(false);
    dom.chatInput.focus();
  }
}

// =========================================================================
// Live Artifact Canvas
// =========================================================================
function openCanvas(code, title = "Live Canvas") {
  appState.lastArtifactHtml = code;
  dom.canvasTitle.textContent = title;
  dom.canvasFrame.srcdoc = code;
  dom.canvasCodeView.querySelector("code").textContent = code;
  dom.canvasPane.classList.add("open");
  dom.toggleCanvasBtn.style.display = "inline-flex";
}

function closeCanvas() {
  dom.canvasPane.classList.remove("open");
}

dom.closeCanvasBtn.addEventListener("click", closeCanvas);
dom.toggleCanvasBtn.addEventListener("click", () => {
  dom.canvasPane.classList.toggle("open");
});

dom.canvasSegBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    dom.canvasSegBtns.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    const isCode = btn.dataset.canvasView === "code";
    dom.canvasFrame.style.display = isCode ? "none" : "block";
    dom.canvasCodeView.style.display = isCode ? "block" : "none";
  });
});

dom.downloadArtifactBtn.addEventListener("click", () => {
  if (!appState.lastArtifactHtml) return;
  const blob = new Blob([appState.lastArtifactHtml], { type: "text/html" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "auramind-artifact.html";
  a.click();
  URL.revokeObjectURL(url);
  showToast("Downloaded auramind-artifact.html");
});

// =========================================================================
// Attachments & Drag-and-Drop
// =========================================================================
function handleFileObject(file) {
  if (!file) return;
  if (file.size > 260000) {
    showToast("File is too large (max 250 KB).");
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    appState.attachedFile = { name: file.name, size: file.size, content: String(reader.result || "") };
    dom.attachmentName.textContent = file.name;
    dom.attachmentSize.textContent = `${Math.max(1, Math.round(file.size / 1024))} KB`;
    dom.attachmentBar.style.display = "block";
    showToast(`Attached ${file.name}`);
  };
  reader.readAsText(file);
}

function clearAttachment() {
  appState.attachedFile = null;
  dom.attachmentBar.style.display = "none";
  dom.fileInput.value = "";
}

dom.attachBtn.addEventListener("click", () => dom.fileInput.click());
dom.fileInput.addEventListener("change", (e) => handleFileObject(e.target.files[0]));
dom.removeAttachmentBtn.addEventListener("click", clearAttachment);

["dragenter", "dragover"].forEach((evt) => {
  dom.chatDropZone.addEventListener(evt, (e) => {
    e.preventDefault();
    dom.dropOverlay.classList.add("active");
  });
});

["dragleave", "drop"].forEach((evt) => {
  dom.chatDropZone.addEventListener(evt, (e) => {
    e.preventDefault();
    dom.dropOverlay.classList.remove("active");
  });
});

dom.chatDropZone.addEventListener("drop", (e) => {
  const file = e.dataTransfer?.files?.[0];
  if (file) handleFileObject(file);
});

// =========================================================================
// Voice Input & Speech Output
// =========================================================================
function setupVoiceInput() {
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRec) {
    dom.micBtn.style.display = "none";
    return;
  }

  const rec = new SpeechRec();
  rec.lang = "en-US";
  rec.interimResults = true;

  rec.onresult = (event) => {
    let transcript = "";
    for (let i = 0; i < event.results.length; i++) {
      transcript += event.results[i][0].transcript;
    }
    dom.chatInput.value = transcript;
  };

  rec.onend = () => {
    appState.isListening = false;
    dom.micBtn.classList.remove("listening");
  };

  rec.onerror = () => {
    appState.isListening = false;
    dom.micBtn.classList.remove("listening");
    showToast("Microphone permission denied or unavailable.");
  };

  appState.speechRec = rec;
}

dom.micBtn.addEventListener("click", () => {
  if (!appState.speechRec) return;
  if (appState.isListening) {
    appState.speechRec.stop();
    appState.isListening = false;
    dom.micBtn.classList.remove("listening");
  } else {
    appState.isListening = true;
    dom.micBtn.classList.add("listening");
    appState.speechRec.start();
  }
});

// =========================================================================
// Event Delegation in Chat Area & Sidebar
// =========================================================================
dom.chatMessages.addEventListener("click", async (e) => {
  const copyBtn = e.target.closest("[data-copy-id]");
  if (copyBtn) {
    const entry = appState.codeRegistry[copyBtn.dataset.copyId];
    if (entry) {
      await navigator.clipboard.writeText(entry.code);
      copyBtn.textContent = "Copied!";
      setTimeout(() => { copyBtn.textContent = "Copy"; }, 1400);
    }
    return;
  }

  const previewBtn = e.target.closest("[data-preview-id]");
  if (previewBtn) {
    const entry = appState.codeRegistry[previewBtn.dataset.previewId];
    if (entry) openCanvas(entry.code, "Live Preview");
    return;
  }

  const copyMsgBtn = e.target.closest("[data-copy-msg]");
  if (copyMsgBtn) {
    const msg = getActiveThread().messages[Number(copyMsgBtn.dataset.copyMsg)];
    if (msg) {
      await navigator.clipboard.writeText(msg.text);
      showToast("Reply copied to clipboard.");
    }
    return;
  }

  const speakBtn = e.target.closest("[data-speak-idx]");
  if (speakBtn && "speechSynthesis" in window) {
    const msg = getActiveThread().messages[Number(speakBtn.dataset.speakIdx)];
    if (!msg) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(msg.text.replace(/```[\s\S]*?```/g, "code snippet").replace(/[*`#]/g, ""));
    window.speechSynthesis.speak(utter);
    showToast("Reading message aloud...");
    return;
  }

  const regenBtn = e.target.closest("[data-regen-idx]");
  if (regenBtn && !appState.isGenerating) {
    const idx = Number(regenBtn.dataset.regenIdx);
    const thread = getActiveThread();
    const prevUser = thread.messages[idx - 1];
    if (prevUser && prevUser.role === "user") {
      thread.messages.splice(idx - 1);
      renderChatView();
      handleUserMessage(prevUser.text);
    }
    return;
  }

  const capBtn = e.target.closest(".cap-card");
  if (capBtn) {
    if (capBtn.dataset.quickAction === "attach") {
      dom.fileInput.click();
      return;
    }
    if (capBtn.dataset.quickMode) setMode(capBtn.dataset.quickMode);
    if (capBtn.dataset.quickPrompt) handleUserMessage(capBtn.dataset.quickPrompt);
  }
});

dom.suggestionsBar.addEventListener("click", (e) => {
  const chip = e.target.closest(".suggest-chip");
  if (chip) handleUserMessage(chip.dataset.prompt);
});

dom.chatForm.addEventListener("submit", (e) => {
  e.preventDefault();
  if (appState.isGenerating) {
    appState.abortStream = true;
    return;
  }
  handleUserMessage(dom.chatInput.value);
});

dom.chatInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    if (!appState.isGenerating) handleUserMessage(dom.chatInput.value);
  }
});

dom.chatInput.addEventListener("input", () => {
  dom.chatInput.style.height = "auto";
  dom.chatInput.style.height = Math.min(dom.chatInput.scrollHeight, 140) + "px";
});

// Sidebar & Topbar controls
function closeMobileSidebar() {
  dom.sidebar.classList.remove("mobile-open");
  dom.sidebarScrim.classList.remove("open");
}

dom.toggleSidebarBtn.addEventListener("click", () => {
  if (window.innerWidth <= 820) {
    dom.sidebar.classList.toggle("mobile-open");
    dom.sidebarScrim.classList.toggle("open");
  } else {
    dom.sidebar.classList.toggle("collapsed");
  }
});

dom.closeSidebarBtn.addEventListener("click", closeMobileSidebar);
dom.sidebarScrim.addEventListener("click", closeMobileSidebar);
dom.newChatBtn.addEventListener("click", () => createNewThread(true));
dom.threadSearchInput.addEventListener("input", renderThreadList);

dom.threadList.addEventListener("click", (e) => {
  const delBtn = e.target.closest("[data-del-thread]");
  if (delBtn) {
    e.stopPropagation();
    deleteThread(delBtn.dataset.delThread);
    return;
  }
  const item = e.target.closest("[data-thread-id]");
  if (item) {
    appState.activeThreadId = item.dataset.threadId;
    renderThreadList();
    renderChatView();
    closeMobileSidebar();
  }
});

dom.exportChatBtn.addEventListener("click", () => {
  const thread = getActiveThread();
  if (!thread.messages.length) {
    showToast("Nothing to export in this conversation yet.");
    return;
  }
  const md = `# ${thread.title}\n\n` + thread.messages
    .map((m) => `### ${m.role === "user" ? "User" : appState.cfg.botName} (${m.meta || ""})\n\n${m.text}\n`)
    .join("\n---\n\n");
  const blob = new Blob([md], { type: "text/markdown" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "auramind-chat.md";
  a.click();
  URL.revokeObjectURL(url);
  showToast("Exported conversation as Markdown!");
});

dom.themeToggleBtn.addEventListener("click", () => {
  const cur = document.documentElement.getAttribute("data-theme") || "dark";
  applyTheme(cur === "dark" ? "light" : "dark");
});

dom.modePills.forEach((pill) => {
  pill.addEventListener("click", () => setMode(pill.dataset.mode));
});

// =========================================================================
// Studio Modal (Customization, KB, AI Keys, Export/Import)
// =========================================================================
function openModal(modal) {
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
}

function closeModal(modal) {
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
}

function populateStudioFields() {
  const cfg = appState.cfg;
  dom.setBotName.value = cfg.botName || "";
  dom.setOwnerName.value = cfg.ownerName || "";
  dom.setTagline.value = cfg.tagline || "";
  dom.setGreeting.value = cfg.greeting || "";
  dom.setPrompts.value = (cfg.suggestedPrompts || []).join("\n");

  dom.setSystemPrompt.value = cfg.systemPrompt || "";
  dom.setProvider.value = cfg.aiProvider || "gemini";
  dom.setModelName.value = cfg.modelName || "gemini-2.5-flash";
  dom.setApiKey.value = "";
  dom.apiKeyStatusBadge.textContent = (cfg.apiKey || "").trim() ? "(Configured)" : "(Optional — built-in engine active)";
  dom.setAllowWeb.checked = cfg.allowWebLookup !== false;
  dom.setAllowWeather.checked = cfg.allowWeatherLookup !== false;
  dom.pinChangeWrap.style.display = appState.backendMode ? "block" : "none";
  dom.logoutBtn.style.display = appState.backendMode ? "inline-flex" : "none";

  renderStudioKB();
  renderStudioLogs();
}

function renderStudioKB() {
  const items = appState.cfg.kb || [];
  if (!items.length) {
    dom.adminKbList.innerHTML = `<div class="note-muted">No knowledge entries yet.</div>`;
    return;
  }
  dom.adminKbList.innerHTML = items
    .map(
      (k) => `
      <div class="list-row">
        <div>
          <strong>${escapeHtml(k.question)}</strong>
          <div class="note-muted">Keywords: ${escapeHtml(k.keywords)}</div>
          <div style="margin-top:4px;">${escapeHtml(k.answer)}</div>
        </div>
        <button type="button" class="btn-outline danger" data-del-kb="${escapeHtml(k.id)}">Delete</button>
      </div>`
    )
    .join("");
}

function renderStudioLogs() {
  const logs = appState.cfg.logs || [];
  if (!logs.length) {
    dom.adminLogsList.innerHTML = `<div class="note-muted">No visitor questions recorded yet.</div>`;
    return;
  }
  dom.adminLogsList.innerHTML = logs
    .map(
      (l) => `
      <div class="list-row">
        <div>
          <strong>${escapeHtml(l.query)}</strong>
          <div class="note-muted">Source: ${escapeHtml(l.source)}</div>
        </div>
        <span class="note-muted">${escapeHtml(l.time || "")}</span>
      </div>`
    )
    .join("");
}

async function fetchServerSettings() {
  if (!appState.backendMode || !appState.serverToken) return false;
  try {
    const res = await fetch("/api/admin/settings", {
      headers: { Authorization: `Bearer ${appState.serverToken}` }
    });
    if (!res.ok) {
      appState.serverToken = "";
      sessionStorage.removeItem(SERVER_TOKEN_KEY);
      return false;
    }
    const data = await res.json();
    appState.cfg = { ...appState.cfg, ...data, apiKey: "" };
    return true;
  } catch (_) {
    return false;
  }
}

async function openStudio() {
  if (appState.backendMode) {
    if (!appState.serverToken || !(await fetchServerSettings())) {
      dom.loginError.textContent = "";
      dom.ownerPinInput.value = "";
      openModal(dom.loginModal);
      return;
    }
  }
  populateStudioFields();
  openModal(dom.settingsModal);
}

dom.openStudioBtn.addEventListener("click", openStudio);
dom.headerStudioBtn.addEventListener("click", openStudio);
dom.closeLoginBtn.addEventListener("click", () => closeModal(dom.loginModal));
dom.closeSettingsBtn.addEventListener("click", () => closeModal(dom.settingsModal));

dom.loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  try {
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin: dom.ownerPinInput.value.trim() })
    });
    const d = await res.json();
    if (!res.ok) {
      dom.loginError.textContent = d.error || "Incorrect PIN.";
      return;
    }
    appState.serverToken = d.token;
    sessionStorage.setItem(SERVER_TOKEN_KEY, d.token);
    await fetchServerSettings();
    closeModal(dom.loginModal);
    populateStudioFields();
    openModal(dom.settingsModal);
  } catch (_) {
    dom.loginError.textContent = "Server error.";
  }
});

dom.logoutBtn.addEventListener("click", () => {
  appState.serverToken = "";
  sessionStorage.removeItem(SERVER_TOKEN_KEY);
  closeModal(dom.settingsModal);
  showToast("Studio locked.");
});

dom.tabBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    dom.tabBtns.forEach((b) => b.classList.remove("active"));
    dom.tabPanes.forEach((p) => p.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(`pane-${btn.dataset.tab}`).classList.add("active");
  });
});

dom.setProvider.addEventListener("change", () => {
  const defaults = {
    gemini: "gemini-2.5-flash",
    groq: "llama-3.3-70b-versatile",
    openai: "gpt-4o-mini",
    openrouter: "meta-llama/llama-3.3-70b-instruct:free"
  };
  dom.setModelName.value = defaults[dom.setProvider.value] || "";
});

async function syncServerSettings(payload) {
  if (!appState.backendMode || !appState.serverToken) return true;
  try {
    const res = await fetch("/api/admin/settings", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${appState.serverToken}`
      },
      body: JSON.stringify(payload)
    });
    return res.ok;
  } catch (_) {
    return false;
  }
}

dom.panePersona.addEventListener("submit", async (e) => {
  e.preventDefault();
  appState.cfg.botName = dom.setBotName.value.trim() || "AuraMind";
  appState.cfg.ownerName = dom.setOwnerName.value.trim() || "Naresh Behra";
  appState.cfg.tagline = dom.setTagline.value.trim();
  appState.cfg.greeting = dom.setGreeting.value.trim();
  appState.cfg.suggestedPrompts = dom.setPrompts.value.split("\n").map((s) => s.trim()).filter(Boolean);
  window.AuraEngine.saveConfig(appState.cfg);
  await syncServerSettings({
    botName: appState.cfg.botName,
    ownerName: appState.cfg.ownerName,
    tagline: appState.cfg.tagline,
    greeting: appState.cfg.greeting,
    suggestedPrompts: appState.cfg.suggestedPrompts
  });
  applyBrandingToUI();
  renderSuggestions();
  showToast("Persona updated!");
});

dom.addKbForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const entry = {
    id: "kb_" + Date.now(),
    question: dom.kbQuestion.value.trim(),
    keywords: dom.kbKeywords.value.trim(),
    answer: dom.kbAnswer.value.trim()
  };
  appState.cfg.kb.unshift(entry);
  window.AuraEngine.saveConfig(appState.cfg);
  if (appState.backendMode && appState.serverToken) {
    await fetch("/api/admin/kb", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${appState.serverToken}`
      },
      body: JSON.stringify(entry)
    }).catch(() => {});
  }
  dom.addKbForm.reset();
  renderStudioKB();
  showToast("Added to Knowledge Base!");
});

dom.adminKbList.addEventListener("click", async (e) => {
  const btn = e.target.closest("[data-del-kb]");
  if (!btn) return;
  const id = btn.dataset.delKb;
  appState.cfg.kb = appState.cfg.kb.filter((x) => x.id !== id);
  window.AuraEngine.saveConfig(appState.cfg);
  if (appState.backendMode && appState.serverToken) {
    await fetch(`/api/admin/kb/${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${appState.serverToken}` }
    }).catch(() => {});
  }
  renderStudioKB();
  showToast("Entry removed.");
});

dom.paneEngine.addEventListener("submit", async (e) => {
  e.preventDefault();
  appState.cfg.systemPrompt = dom.setSystemPrompt.value.trim();
  appState.cfg.aiProvider = dom.setProvider.value;
  appState.cfg.modelName = dom.setModelName.value.trim();
  appState.cfg.allowWebLookup = dom.setAllowWeb.checked;
  appState.cfg.allowWeatherLookup = dom.setAllowWeather.checked;
  if (dom.setApiKey.value.trim()) appState.cfg.apiKey = dom.setApiKey.value.trim();
  window.AuraEngine.saveConfig(appState.cfg);

  const serverPayload = {
    systemPrompt: appState.cfg.systemPrompt,
    aiProvider: appState.cfg.aiProvider,
    modelName: appState.cfg.modelName,
    allowWebLookup: appState.cfg.allowWebLookup,
    allowWeatherLookup: appState.cfg.allowWeatherLookup
  };
  if (dom.setApiKey.value.trim()) serverPayload.apiKey = dom.setApiKey.value.trim();
  if (dom.setNewPin.value.trim()) serverPayload.newPin = dom.setNewPin.value.trim();
  await syncServerSettings(serverPayload);

  dom.setNewPin.value = "";
  applyBrandingToUI();
  populateStudioFields();
  showToast("Engine settings saved!");
});

dom.testApiBtn.addEventListener("click", async () => {
  const testKey = dom.setApiKey.value.trim() || appState.cfg.apiKey;
  if (!testKey) {
    showToast("Paste an API key first to test.");
    return;
  }
  const testCfg = {
    ...appState.cfg,
    aiProvider: dom.setProvider.value,
    modelName: dom.setModelName.value.trim(),
    apiKey: testKey
  };
  dom.testApiBtn.textContent = "Testing...";
  try {
    const res = await window.AuraEngine.callLiveLLM("Reply with exactly: OK", [], testCfg, "twin", null);
    showToast(res ? `Connected! Reply: ${res.text.slice(0, 30)}` : "No response received.");
  } catch (err) {
    showToast(`Test failed: ${err.message}`);
  } finally {
    dom.testApiBtn.textContent = "Test";
  }
});

dom.clearApiKeyBtn.addEventListener("click", async () => {
  appState.cfg.apiKey = "";
  window.AuraEngine.saveConfig(appState.cfg);
  await syncServerSettings({ apiKey: "__CLEAR__" });
  applyBrandingToUI();
  populateStudioFields();
  showToast("API Key cleared.");
});

dom.exportConfigBtn.addEventListener("click", () => {
  const safeCopy = { ...appState.cfg, apiKey: "" };
  const blob = new Blob([JSON.stringify(safeCopy, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "auramind-config.json";
  a.click();
  URL.revokeObjectURL(url);
});

dom.importConfigInput.addEventListener("change", (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const imported = JSON.parse(String(r.result));
      appState.cfg = { ...appState.cfg, ...imported };
      window.AuraEngine.saveConfig(appState.cfg);
      applyBrandingToUI();
      populateStudioFields();
      renderSuggestions();
      showToast("Config imported!");
    } catch (_) {
      showToast("Invalid JSON file.");
    }
  };
  r.readAsText(file);
});

dom.resetDefaultsBtn.addEventListener("click", () => {
  appState.cfg = JSON.parse(JSON.stringify(window.AuraEngine.DEFAULT_CONFIG));
  window.AuraEngine.saveConfig(appState.cfg);
  applyBrandingToUI();
  populateStudioFields();
  renderSuggestions();
  showToast("Reset to defaults.");
});

[dom.loginModal, dom.settingsModal].forEach((m) => {
  m.addEventListener("click", (e) => {
    if (e.target === m) closeModal(m);
  });
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeModal(dom.loginModal);
    closeModal(dom.settingsModal);
  }
});

// =========================================================================
// Boot
// =========================================================================
async function init() {
  applyTheme(localStorage.getItem(THEME_KEY) || "dark");
  setupVoiceInput();
  loadThreads();

  // Detect optional Python backend cleanly
  try {
    const res = await fetch("/api/public/info");
    if (res.ok && (res.headers.get("content-type") || "").includes("application/json")) {
      const serverInfo = await res.json();
      appState.backendMode = true;
      appState.serverLiveAi = Boolean(serverInfo.liveAiEnabled);
      appState.cfg = { ...appState.cfg, ...serverInfo };
    }
  } catch (_) {
    appState.backendMode = false;
  }

  applyBrandingToUI();
  setMode("twin");
  renderThreadList();
  renderChatView();
}

init();
