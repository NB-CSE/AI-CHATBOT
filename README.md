# AuraMind v2.0 — All-in-One AI Assistant (Foundation)

> "One AI platform. Unlimited possibilities. Smarter solutions for everyone."

## Implemented Core Modules (PRD Section 4 + Cross-Cutting Modes)

- **Modern Dashboard & Responsive Shell**: Desktop collapsible sidebar, tablet/mobile navigation drawer, Dark/Light themes, Focus Mode, and Accessibility controls (High Contrast, Larger Text, Reduced Motion).
- **4.1 AI Chat Interface**: Real-time streaming responses, conversation folders, search, create/rename/delete, copy/regenerate/share, Markdown + syntax-highlighted code blocks, smart prompt suggestions, Hindi/English/Hinglish modes, response feedback, and Web Speech voice input/output controls.
- **4.2 Personal AI Twin**: Customize assistant name, tagline, avatar badge, communication style, custom system instructions, welcome message, and FAQs.
- **4.3 File Upload & Document Assistant**: Client-side parsing for PDF (`pdfjs-dist`), DOCX (`mammoth`), TXT, MD, CSV, JSON, and code files; instant summarization, key info extraction, study notes generation, and multi-document chat attachments.
- **4.4 Live Canvas & Code Studio**: HTML/CSS/JS tabbed code editor, sandboxed live iframe preview, real-time console & syntax error capture, AI code generator, line-by-line explainer, and standalone `.html` / `.zip` export.
- **4.5 Math & Units Assistant**: Step-by-step arithmetic, linear/quadratic equations, basic calculus derivatives (`d/dx(...)`), scientific keypad, bidirectional unit converter, and interactive formula library.
- **4.6 Live Explorer**: Live Wikipedia summaries, English dictionary definitions, and Open-Meteo city weather with source links and graceful offline/error handling.
- **4.7 Knowledge Base**: Full CRUD management for custom topics, questions, keywords, and responses automatically injected into AI Chat with citation badges.
- **4.8 AI Engine & Provider Settings**: Built-in Offline Engine (works immediately with zero keys) plus Google Gemini, OpenAI, Anthropic Claude, OpenRouter, Ollama, and Custom OpenAI-compatible endpoints, connection testing, and JSON config export/import.

## Running Locally

```powershell
cd auramind
npm install
npm run dev
```

## Verification Commands

```powershell
npm test
npm run build
```
