# AuraMind — Personal AI Studio

**Live Web App (Mobile & Desktop):** [https://nb-cse.github.io/AI-CHATBOT/](https://nb-cse.github.io/AI-CHATBOT/)  
**GitHub Repository:** [https://github.com/NB-CSE/AI-CHATBOT](https://github.com/NB-CSE/AI-CHATBOT)

A multi-mode, mobile-first AI workspace featuring a **Live Interactive Artifact Canvas**, **Client-Side Document Mini-RAG**, **Voice I/O**, **Live Weather & Research Tools**, and **Multi-Provider LLM routing** (Google Gemini, Groq, OpenAI, and OpenRouter).

Runs **100% client-side** on GitHub Pages with zero backend required, and includes an optional Python server (`server.py`) for self-hosting.

---

## What Makes AuraMind Unique

- **4 Cognitive Modes** — Switch between *Personal Twin*, *Code Studio*, *Math & Units*, and *Live Explorer* with adaptive UI accents and tailored starter prompts.
- **Live Interactive Canvas** — Preview generated HTML/CSS/SVG components side-by-side inside a sandboxed iframe, inspect code, or download as `.html`.
- **Drop & Chat Mini-RAG** — Drag and drop `.txt`, `.md`, `.json`, `.csv`, `.py`, `.js`, `.html`, or `.css` files to summarize, inspect structure, and query snippets directly in the browser.
- **Embedded Live Tools** — Zero-key Open-Meteo weather cards, Free Dictionary definitions, Wikipedia summaries, and a safe recursive-descent scientific math & unit converter.
- **Voice Input & Read Aloud** — Built-in Web Speech API microphone dictation and speech synthesis playback.
- **Dual Theme & Mobile-First UI** — Obsidian Dark and Warm Editorial Light themes, `100dvh` mobile layout, persistent multi-thread chat history, and Markdown export.
- **Multi-Provider Live AI** — Configure Gemini, Groq, OpenAI, or OpenRouter keys in **Studio & Keys** with full multi-turn conversation memory and a built-in connection tester.

---

## Running Locally

### Option 1: Static Server (Browser Engine)
```bash
python -m http.server 8000
```
Open `http://localhost:8000`.

### Option 2: Optional Python Backend (`server.py`)
```bash
python server.py
```
Starts on `http://127.0.0.1:5050` with PBKDF2-SHA256 PIN protection (default PIN: `1234`).

---

## Running Tests

```bash
python -m unittest -v test_chatbot.py
```
