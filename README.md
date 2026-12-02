# AI Assistant — Personal Chatbot

A modern, black-themed personal AI chatbot web application where **anyone can chat freely**, while **only the owner** can unlock and modify settings, custom Q&A knowledge base, and AI provider configuration.

## Live Demo
- **GitHub Pages:** https://nb-cse.github.io/AI-CHATBOT/

## Dual-Mode Architecture
1. **Full Python Backend Mode (`server.py`):**
   - Runs locally or on any Python host (`python server.py`) with PBKDF2-SHA256 hashed PIN authentication, Bearer tokens, and persistent JSON storage (`data/bot_config.json`).
2. **Static / GitHub Pages Mode (`app.js`):**
   - Automatically activates on GitHub Pages with full Hinglish/English conversational responses, Knowledge Base, calculator, unit conversions, coding snippets, and live CORS Wikipedia & Dictionary lookups.

## Owner Settings
- **Default Owner PIN:** `1234` *(Change immediately inside **Owner Settings → AI Engine & PIN**)*
- Supports optional **Google Gemini**, **Groq (Llama 3.3)**, or **OpenAI** API keys.
