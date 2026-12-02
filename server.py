"""
Personal AI Assistant — Claude-Style Chatbot Application
- Public Chat Interface: Anyone can open and chat freely on any topic.
- Owner-Only Admin Settings: Protected by salted PBKDF2-SHA256 PIN + Bearer token auth.
- Multi-Layer Accurate Answer Engine:
    1. Optional Live LLM (Google Gemini, Groq Llama, or OpenAI configured privately by owner)
    2. Owner's Custom Knowledge Base (bio, links, custom Q&A)
    3. Smart Calculator, Percentage & Unit Converter
    4. Built-in Coding Examples & Software Engineering Knowledge
    5. World Capitals, Science Facts & Tech Topic Explanations
    6. Live Dictionary API, DuckDuckGo Instant Answer & Wikipedia Full-Text Search
"""

import ast
import hashlib
import hmac
import json
import math
import operator
import os
import random
import re
import secrets
import time
import urllib.parse
import urllib.request
import uuid
from datetime import datetime
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(BASE_DIR, "data")
CONFIG_PATH = os.path.join(DATA_DIR, "bot_config.json")

ADMIN_SESSIONS = {}
SESSION_TTL_SECONDS = 3600 * 6  # 6 hours

DEFAULT_PIN = "1234"

DEFAULT_KB = [
    {
        "id": "kb_1",
        "keywords": "who is naresh, naresh behra, owner, about naresh, developer, creator, bio, linkedin",
        "question": "Who is Naresh Behra?",
        "answer": (
            "Naresh Behra is a developer.\n\n"
            "• **GitHub:** https://github.com/NB-CSE\n"
            "• **LinkedIn:** https://www.linkedin.com/in/naresh-behra-b25269381"
        ),
    },
    {
        "id": "kb_2",
        "keywords": "projects, portfolio, github, built, contact book, documind",
        "question": "What projects has Naresh built?",
        "answer": (
            "Here are some key projects built by Naresh:\n\n"
            "1. **Simple Contact Book** — A responsive contact management web app live at https://nb-cse.github.io/CONTACT_BOOK/ (Source: https://github.com/NB-CSE/CONTACT_BOOK)\n"
            "2. **DocuMind AI** — An Enterprise RAG Knowledge Copilot & Multi-Agent Task Runner built with Python + Vanilla JS.\n"
            "3. **Personal AI Assistant** — This interactive chatbot with owner-locked admin settings."
        ),
    },
    {
        "id": "kb_3",
        "keywords": "contact naresh, email naresh, reach naresh, hire, connect",
        "question": "How can I contact Naresh?",
        "answer": (
            "You can reach Naresh Behra through:\n"
            "• **Email:** `nareshbehra911@gmail.com`\n"
            "• **GitHub:** https://github.com/NB-CSE\n"
            "• **LinkedIn:** https://www.linkedin.com/in/naresh-behra-b25269381"
        ),
    },
    {
        "id": "kb_4",
        "keywords": "naresh skills, tech stack, languages, programming",
        "question": "What are Naresh's technical skills?",
        "answer": (
            "Naresh works across modern web and AI engineering:\n"
            "• **Frontend:** HTML5, CSS3, JavaScript (ES6+), Responsive UI\n"
            "• **Backend & AI:** Python, REST APIs, RAG pipelines, AI Agent workflows\n"
            "• **Tools:** Git, GitHub, GitHub Pages"
        ),
    },
]

WORLD_CAPITALS = {
    "india": "New Delhi",
    "usa": "Washington, D.C.",
    "united states": "Washington, D.C.",
    "america": "Washington, D.C.",
    "uk": "London",
    "united kingdom": "London",
    "england": "London",
    "france": "Paris",
    "germany": "Berlin",
    "japan": "Tokyo",
    "china": "Beijing",
    "russia": "Moscow",
    "canada": "Ottawa",
    "australia": "Canberra",
    "brazil": "Brasilia",
    "italy": "Rome",
    "spain": "Madrid",
    "south korea": "Seoul",
    "nepal": "Kathmandu",
    "bangladesh": "Dhaka",
    "pakistan": "Islamabad",
    "sri lanka": "Sri Jayawardenepura Kotte (legislative) and Colombo (commercial)",
    "uae": "Abu Dhabi",
    "singapore": "Singapore",
    "switzerland": "Bern",
    "netherlands": "Amsterdam",
}

CODING_SNIPPETS = [
    (
        ["fibonacci"],
        "Here is a clean, efficient Python implementation to generate the **Fibonacci sequence**:\n\n"
        "```python\ndef fibonacci(n):\n    a, b = 0, 1\n    result = []\n    for _ in range(n):\n        result.append(a)\n        a, b = b, a + b\n    return result\n\nprint(fibonacci(10))  # [0, 1, 1, 2, 3, 5, 5+3=8, ...]\n```\n\n"
        "**Time Complexity:** O(n) | **Space Complexity:** O(n) (or O(1) if printing directly)."
    ),
    (
        ["palindrome"],
        "Here is how to check if a string or number is a **Palindrome**:\n\n"
        "```python\ndef is_palindrome(text):\n    cleaned = ''.join(ch.lower() for ch in str(text) if ch.isalnum())\n    return cleaned == cleaned[::-1]\n\nprint(is_palindrome('madam'))   # True\nprint(is_palindrome('hello'))   # False\n```"
    ),
    (
        ["prime number", "prime check", "is prime"],
        "Here is an optimized O(√n) Python function to check if a number is **prime**:\n\n"
        "```python\ndef is_prime(n):\n    if n < 2:\n        return False\n    for i in range(2, int(n ** 0.5) + 1):\n        if n % i == 0:\n            return False\n    return True\n\nprint(is_prime(29))  # True\n```"
    ),
    (
        ["factorial"],
        "Here is a clean Python function to calculate **Factorial**:\n\n"
        "```python\ndef factorial(n):\n    if n < 0:\n        raise ValueError('Factorial is undefined for negative numbers')\n    result = 1\n    for i in range(2, n + 1):\n        result *= i\n    return result\n\nprint(factorial(5))  # 120\n```"
    ),
    (
        ["binary search"],
        "Here is **Binary Search** in Python (works on sorted arrays in O(log n) time):\n\n"
        "```python\ndef binary_search(arr, target):\n    left, right = 0, len(arr) - 1\n    while left <= right:\n        mid = (left + right) // 2\n        if arr[mid] == target:\n            return mid\n        elif arr[mid] < target:\n            left = mid + 1\n        else:\n            right = mid - 1\n    return -1\n```"
    ),
    (
        ["reverse string", "reverse a string"],
        "In Python, you can reverse a string cleanly with slicing:\n\n"
        "```python\ntext = 'hello'\nreversed_text = text[::-1]  # 'olleh'\n```\n\n"
        "In JavaScript:\n"
        "```javascript\nconst reversed = 'hello'.split('').reverse().join(''); // 'olleh'\n```"
    ),
]

TOPIC_ANSWERS = [
    (
        ["purpose of ai", "main purpose of ai", "what is ai", "artificial intelligence", "why ai"],
        "Artificial Intelligence (AI) is designed to create systems capable of performing tasks that typically require human intelligence—such as understanding language, recognizing patterns, reasoning, and making decisions.\n\n"
        "**Main Purposes of AI:**\n"
        "• **Automation of Repetitive Work:** Handling routine tasks like data entry, scheduling, testing, and customer support at scale.\n"
        "• **Augmenting Human Capability:** Helping engineers write and debug code faster, assisting doctors with diagnostics, and summarizing complex research.\n"
        "• **Data-Driven Decision Making:** Finding insights across massive datasets for fraud detection, forecasting, and personalization.\n"
        "• **Natural Interaction:** Enabling humans to interact with software through plain conversation."
    ),
    (
        ["machine learning", "what is ml", "deep learning"],
        "**Machine Learning (ML)** is a branch of AI where computers learn patterns from data instead of relying solely on hard-coded rules.\n\n"
        "**Three Main Types:**\n"
        "• **Supervised Learning:** Learns from labeled examples (e.g., spam detection, price prediction).\n"
        "• **Unsupervised Learning:** Discovers hidden groupings in unlabeled data (e.g., customer segmentation).\n"
        "• **Reinforcement Learning:** Learns through trial-and-error rewards (e.g., robotics, game AI).\n\n"
        "**Deep Learning** uses multi-layered neural networks to power image recognition, speech, and Large Language Models (LLMs)."
    ),
    (
        ["what is rag", "retrieval augmented", "rag in ai"],
        "**RAG (Retrieval-Augmented Generation)** connects a Large Language Model to external, up-to-date data sources (like documents or databases) before generating an answer.\n\n"
        "**How it works:**\n"
        "1. **Retrieve:** Search your knowledge base/vector DB for relevant passages.\n"
        "2. **Augment:** Add those facts into the prompt context.\n"
        "3. **Generate:** Produce a grounded, accurate response with fewer hallucinations."
    ),
    (
        ["oop", "object oriented", "oops"],
        "**Object-Oriented Programming (OOP)** organizes code around objects (data + behavior) rather than loose functions.\n\n"
        "**4 Core Pillars:**\n"
        "• **Encapsulation:** Bundling data and methods inside a class and hiding internal details.\n"
        "• **Abstraction:** Exposing only essential features while hiding complex implementation.\n"
        "• **Inheritance:** Allowing a child class to reuse properties/methods from a parent class.\n"
        "• **Polymorphism:** Allowing one interface/method name to behave differently for different object types."
    ),
    (
        ["sql join", "sql joins", "joins in sql", "what is sql"],
        "**SQL (Structured Query Language)** is used to store, query, and manage relational databases.\n\n"
        "**Common SQL Joins:**\n"
        "• **INNER JOIN:** Returns only rows with matching keys in both tables.\n"
        "• **LEFT JOIN:** Returns all rows from the left table + matching rows from the right.\n"
        "• **RIGHT JOIN:** Returns all rows from the right table + matching rows from the left.\n"
        "• **FULL OUTER JOIN:** Returns all rows when there is a match in either table."
    ),
    (
        ["what is html", "html"],
        "**HTML (HyperText Markup Language)** defines the semantic structure of web pages using elements like `<header>`, `<main>`, `<section>`, `<form>`, and `<button>`."
    ),
    (
        ["what is css", "css", "flexbox", "grid"],
        "**CSS (Cascading Style Sheets)** controls web page presentation—colors, typography, animations, and responsive layouts using **Flexbox**, **CSS Grid**, and **Media Queries**."
    ),
    (
        ["javascript", "what is js"],
        "**JavaScript (JS)** is the programming language of the web used for DOM manipulation, asynchronous `fetch` API calls, interactive frontends (React/Vue), and backend servers (Node.js)."
    ),
    (
        ["react", "what is react"],
        "**React** is a popular JavaScript library created by Meta for building fast, component-based user interfaces using a Virtual DOM, reusable components, and hooks like `useState` and `useEffect`."
    ),
    (
        ["python", "what is python"],
        "**Python** is a high-level, readable programming language widely used for AI/ML (PyTorch, TensorFlow), web backends (FastAPI, Django, Flask), data analysis, and automation."
    ),
    (
        ["what is api", "rest api", "api"],
        "An **API (Application Programming Interface)** allows two software systems to communicate. In **REST APIs**, clients send HTTP requests (`GET`, `POST`, `PUT`, `DELETE`) and receive structured **JSON** responses."
    ),
    (
        ["git", "github", "version control"],
        "**Git** is a distributed version control system (`git add`, `git commit`, `git push`), while **GitHub** hosts Git repositories for collaboration, Pull Requests, CI/CD Actions, and static hosting (GitHub Pages)."
    ),
    (
        ["what can you do", "help", "features", "capabilities"],
        "I can help you with:\n\n"
        "• **General & Factual Questions:** Science, history, geography, world capitals, definitions, and concepts.\n"
        "• **Tech & Coding Help:** Python, JavaScript, HTML/CSS, SQL, DSA algorithms, and AI concepts.\n"
        "• **Math, Percentages & Unit Conversions:** e.g. `15% of 2400`, `100 km to miles`, `37 c to f`, `(25 * 48) + 120`.\n"
        "• **Developer Info:** Ask about Naresh Behra's GitHub or LinkedIn."
    ),
    (
        ["who made you", "who created you", "who are you", "your name"],
        "I am an AI assistant designed to provide clear, accurate, and thoughtful answers across technology, general knowledge, math, coding, and Naresh Behra's profile."
    ),
]

STOP_WORDS = {
    "a", "an", "and", "are", "as", "at", "be", "by", "for", "from", "has", "he",
    "in", "is", "it", "its", "of", "on", "that", "the", "to", "was", "were",
    "will", "with", "what", "how", "when", "where", "which", "who", "why", "can",
    "do", "does", "did", "me", "my", "our", "we", "you", "your", "about", "tell",
    "give", "explain", "define", "meaning", "main", "purpose", "kya", "hai",
    "kaise", "kaun", "batao", "matlab", "or", "if", "between", "difference",
}

SAFE_OPERATORS = {
    ast.Add: operator.add,
    ast.Sub: operator.sub,
    ast.Mult: operator.mul,
    ast.Div: operator.truediv,
    ast.FloorDiv: operator.floordiv,
    ast.Mod: operator.mod,
    ast.Pow: operator.pow,
    ast.USub: operator.neg,
    ast.UAdd: operator.pos,
}


def hash_pin(pin, salt=None):
    if salt is None:
        salt = secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac("sha256", pin.encode("utf-8"), salt.encode("utf-8"), 100_000).hex()
    return f"{salt}${digest}"


def verify_pin(pin, stored_hash):
    if not stored_hash or "$" not in stored_hash:
        return False
    salt, expected = stored_hash.split("$", 1)
    actual = hashlib.pbkdf2_hmac("sha256", pin.encode("utf-8"), salt.encode("utf-8"), 100_000).hex()
    return hmac.compare_digest(actual, expected)


def build_default_config():
    return {
        "botName": "AI Assistant",
        "ownerName": "Naresh Behra",
        "tagline": "Ask anything — clear, thoughtful, accurate answers",
        "greeting": "Hello! 👋 How can I help you today? Feel free to ask me any question—general knowledge, coding, math, definitions, or about Naresh Behra.",
        "systemPrompt": (
            "You are a thoughtful, clear, and highly accurate AI assistant (similar in clarity and structure to Claude). "
            "Provide direct, well-structured answers without unnecessary filler. Do not prefix answers with 'Naresh says'. "
            "Use the provided Knowledge Base facts accurately when someone asks specifically about Naresh Behra."
        ),
        "suggestedPrompts": [
            "What is the main purpose of AI?",
            "Who is Naresh Behra?",
            "Python code for Fibonacci",
            "Calculate 15% of 2400"
        ],
        "aiProvider": "gemini",
        "apiKey": "",
        "modelName": "gemini-2.5-flash",
        "allowWebLookup": True,
        "pinHash": hash_pin(DEFAULT_PIN),
        "kb": DEFAULT_KB,
        "logs": [],
    }


def ensure_config():
    os.makedirs(DATA_DIR, exist_ok=True)
    if not os.path.exists(CONFIG_PATH):
        write_config(build_default_config())


def read_config():
    ensure_config()
    try:
        with open(CONFIG_PATH, "r", encoding="utf-8") as f:
            cfg = json.load(f)
            if not isinstance(cfg, dict):
                raise ValueError("Invalid config")
            cfg.setdefault("kb", list(DEFAULT_KB))
            cfg.setdefault("logs", [])
            cfg.setdefault("suggestedPrompts", [])
            return cfg
    except Exception:
        cfg = build_default_config()
        write_config(cfg)
        return cfg


def write_config(cfg):
    os.makedirs(DATA_DIR, exist_ok=True)
    with open(CONFIG_PATH, "w", encoding="utf-8") as f:
        json.dump(cfg, f, indent=2)


def try_percentage_or_conversion(q_lower):
    # 1. Percentage: "15% of 2400" or "20 percent of 500"
    m_pct = re.search(r"(\d+(?:\.\d+)?)\s*(?:%|percent)\s+of\s+(\d+(?:\.\d+)?)", q_lower)
    if m_pct:
        pct = float(m_pct.group(1))
        base = float(m_pct.group(2))
        val = (pct / 100.0) * base
        val_fmt = int(val) if val.is_integer() else round(val, 4)
        return f"**{m_pct.group(1)}% of {m_pct.group(2)}** is **{val_fmt}**.", "Calculator"

    # 2. Square root: "sqrt(144)" or "square root of 144"
    m_sqrt = re.search(r"(?:sqrt|square root of)\s*\(?\s*(\d+(?:\.\d+)?)\s*\)?", q_lower)
    if m_sqrt:
        num = float(m_sqrt.group(1))
        res = math.sqrt(num)
        res_fmt = int(res) if res.is_integer() else round(res, 6)
        return f"The square root of `{m_sqrt.group(1)}` is **{res_fmt}**.", "Calculator"

    # 3. Unit conversions
    m_conv = re.search(r"(-?\d+(?:\.\d+)?)\s*(km|kilometers?|miles?|mi|kg|kilograms?|lbs?|pounds?|c|celsius|f|fahrenheit|m|meters?|ft|feet|gb|mb)\s+(?:to|in|into)\s+(km|kilometers?|miles?|mi|kg|kilograms?|lbs?|pounds?|c|celsius|f|fahrenheit|m|meters?|ft|feet|gb|mb)\b", q_lower)
    if m_conv:
        val = float(m_conv.group(1))
        src = m_conv.group(2).rstrip("s")
        dst = m_conv.group(3).rstrip("s")
        norm = {"kilometer": "km", "mile": "mi", "kilogram": "kg", "pound": "lb", "celsiu": "c", "fahrenheit": "f", "meter": "m", "feet": "ft"}
        src = norm.get(src, src)
        dst = norm.get(dst, dst)

        out = None
        if src == "km" and dst == "mi":
            out = val * 0.621371
        elif src == "mi" and dst == "km":
            out = val * 1.60934
        elif src == "kg" and dst == "lb":
            out = val * 2.20462
        elif src == "lb" and dst == "kg":
            out = val * 0.453592
        elif src == "c" and dst == "f":
            out = (val * 9 / 5) + 32
        elif src == "f" and dst == "c":
            out = (val - 32) * 5 / 9
        elif src == "m" and dst == "ft":
            out = val * 3.28084
        elif src == "ft" and dst == "m":
            out = val * 0.3048
        elif src == "gb" and dst == "mb":
            out = val * 1024
        elif src == "mb" and dst == "gb":
            out = val / 1024

        if out is not None:
            out_fmt = int(out) if float(out).is_integer() else round(out, 4)
            return f"**{m_conv.group(1)} {m_conv.group(2)}** is equal to **{out_fmt} {m_conv.group(3)}**.", "Unit Converter"

    return None, None


def safe_eval_math(expr):
    cleaned = expr.strip().replace("^", "**").replace("×", "*").replace("÷", "/")
    if not re.fullmatch(r"[0-9+\-*/().%\s*]+", cleaned):
        return None
    if len(cleaned) > 80:
        return None
    try:
        node = ast.parse(cleaned, mode="eval").body

        def _eval(n):
            if isinstance(n, ast.Constant) and isinstance(n.value, (int, float)):
                return n.value
            if isinstance(n, ast.BinOp) and type(n.op) in SAFE_OPERATORS:
                left = _eval(n.left)
                right = _eval(n.right)
                if isinstance(n.op, ast.Pow) and abs(right) > 100:
                    raise ValueError("Exponent too large")
                return SAFE_OPERATORS[type(n.op)](left, right)
            if isinstance(n, ast.UnaryOp) and type(n.op) in SAFE_OPERATORS:
                return SAFE_OPERATORS[type(n.op)](_eval(n.operand))
            raise ValueError("Unsupported")

        res = _eval(node)
        if isinstance(res, float) and res.is_integer():
            res = int(res)
        elif isinstance(res, float):
            res = round(res, 6)
        return res
    except Exception:
        return None


def match_kb(query, kb_items):
    q_lower = query.lower()
    q_words = set(re.findall(r"[a-z0-9]+", q_lower))
    best_item = None
    best_score = 0

    for item in kb_items:
        kw_tokens = set(re.findall(r"[a-z0-9]+", (item.get("keywords") or "").lower()))
        q_tokens = set(re.findall(r"[a-z0-9]+", (item.get("question") or "").lower()))
        score = 0
        for w in q_words:
            if w in kw_tokens:
                score += 3
            elif w in q_tokens and len(w) > 2:
                score += 2
        for kw in (item.get("keywords") or "").split(","):
            kw_clean = kw.strip().lower()
            if kw_clean and kw_clean in q_lower:
                score += 6
        if score > best_score:
            best_score = score
            best_item = item

    return best_item if best_score >= 4 else None


def match_list_patterns(q_lower, pattern_list):
    best_ans = None
    best_len = 0
    q_words = set(re.findall(r"[a-z0-9]+", q_lower))
    for keywords, answer in pattern_list:
        for kw in keywords:
            if " " in kw:
                if kw in q_lower and len(kw) > best_len:
                    best_len = len(kw)
                    best_ans = answer
            else:
                if kw in q_words and len(kw) > best_len:
                    best_len = len(kw)
                    best_ans = answer
    return best_ans


def call_gemini_api(api_key, model_name, system_instruction, user_message, history):
    model = model_name or "gemini-2.5-flash"
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{urllib.parse.quote(model)}:generateContent?key={urllib.parse.quote(api_key)}"
    contents = []
    for turn in (history or [])[-8:]:
        role = "user" if turn.get("role") == "user" else "model"
        text = (turn.get("text") or "").strip()
        if text:
            contents.append({"role": role, "parts": [{"text": text}]})
    contents.append({"role": "user", "parts": [{"text": user_message}]})

    payload = {
        "system_instruction": {"parts": [{"text": system_instruction}]},
        "contents": contents,
        "generationConfig": {"temperature": 0.6, "maxOutputTokens": 1024},
    }
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=15) as resp:
        data = json.loads(resp.read().decode("utf-8"))
        candidates = data.get("candidates") or []
        if candidates:
            parts = candidates[0].get("content", {}).get("parts") or []
            if parts:
                return parts[0].get("text", "").strip()
    return None


def call_openai_compatible(url, api_key, model_name, system_instruction, user_message, history):
    messages = [{"role": "system", "content": system_instruction}]
    for turn in (history or [])[-8:]:
        role = "user" if turn.get("role") == "user" else "assistant"
        text = (turn.get("text") or "").strip()
        if text:
            messages.append({"role": role, "content": text})
    messages.append({"role": "user", "content": user_message})

    req = urllib.request.Request(
        url,
        data=json.dumps({"model": model_name, "messages": messages, "temperature": 0.6}).encode("utf-8"),
        headers={"Content-Type": "application/json", "Authorization": f"Bearer {api_key}"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=15) as resp:
        data = json.loads(resp.read().decode("utf-8"))
        choices = data.get("choices") or []
        if choices:
            return choices[0].get("message", {}).get("content", "").strip()
    return None


def lookup_dictionary(query):
    m = re.match(r"^(?:define|meaning of|what does)\s+([a-zA-Z]+)(?:\s+mean)?[?!.]*$", query.strip(), re.IGNORECASE)
    if not m:
        m = re.match(r"^([a-zA-Z]+)\s+meaning[?!.]*$", query.strip(), re.IGNORECASE)
    if not m:
        return None
    word = m.group(1).lower()
    try:
        url = f"https://api.dictionaryapi.dev/api/v2/entries/en/{urllib.parse.quote(word)}"
        req = urllib.request.Request(url, headers={"User-Agent": "PersonalAIAssistant/1.0"})
        with urllib.request.urlopen(req, timeout=4) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            if isinstance(data, list) and data:
                entry = data[0]
                phonetic = entry.get("phonetic") or ""
                meanings = entry.get("meanings") or []
                lines = [f"**{entry.get('word', word).title()}** {phonetic}".strip()]
                for mn in meanings[:2]:
                    pos = mn.get("partOfSpeech", "")
                    defs = mn.get("definitions") or []
                    if defs:
                        lines.append(f"• *({pos})* {defs[0].get('definition', '')}")
                        if defs[0].get("example"):
                            lines.append(f"  *Example:* \"{defs[0]['example']}\"")
                return "\n".join(lines)
    except Exception:
        return None
    return None


def lookup_duckduckgo(query):
    try:
        url = "https://api.duckduckgo.com/?q=" + urllib.parse.quote(query) + "&format=json&no_html=1&skip_disambig=1"
        req = urllib.request.Request(url, headers={"User-Agent": "PersonalAIAssistant/1.0"})
        with urllib.request.urlopen(req, timeout=4) as resp:
            d = json.loads(resp.read().decode("utf-8"))
            if d.get("Answer"):
                return str(d["Answer"])
            if d.get("AbstractText"):
                heading = d.get("Heading") or query
                src = d.get("AbstractURL") or ""
                out = f"**{heading}**\n\n{d['AbstractText']}"
                if src:
                    out += f"\n\nSource: {src}"
                return out
    except Exception:
        return None
    return None


def lookup_wikipedia(query):
    """Multi-strategy Wikipedia lookup: full-text search for 'why/how' questions, title search for 'what/who'."""
    q_stripped = query.strip(" ?!.")
    q_lower = q_stripped.lower()

    cleaned = re.sub(
        r"^(what is|what are|who is|who was|tell me about|explain|define|where is|when was|how does|why is|why does|kya hai|kaun hai)\s+",
        "",
        q_stripped,
        flags=re.IGNORECASE,
    ).strip()
    cleaned = re.sub(r"^(the|a|an)\s+", "", cleaned, flags=re.IGNORECASE).strip()

    tokens = [t for t in re.findall(r"[a-zA-Z0-9]+", cleaned) if t.lower() not in STOP_WORDS]
    keyword_query = " ".join(tokens) if tokens else cleaned

    # For causal / explanatory questions ("why ...", "how ..."), full-text search is far more accurate than title prefix!
    is_explanatory = bool(re.match(r"^(why|how)\b", q_lower))

    if not is_explanatory:
        # Strategy 1: OpenSearch (exact/prefix title match)
        for term in [cleaned, keyword_query]:
            if not term or len(term) < 2:
                continue
            try:
                url = "https://en.wikipedia.org/w/api.php?action=opensearch&limit=1&namespace=0&format=json&search=" + urllib.parse.quote(term)
                req = urllib.request.Request(url, headers={"User-Agent": "PersonalAIAssistant/1.0"})
                with urllib.request.urlopen(req, timeout=4) as resp:
                    sr = json.loads(resp.read().decode("utf-8"))
                    titles = sr[1] if len(sr) > 1 else []
                    if titles:
                        summary = fetch_wikipedia_summary(titles[0])
                        if summary:
                            return summary
            except Exception:
                pass

    # Strategy 2: Full-text Wikipedia search (handles natural-language questions like "why is the sky blue")
    for term in [q_stripped, keyword_query]:
        if not term or len(term) < 2:
            continue
        try:
            url = "https://en.wikipedia.org/w/api.php?action=query&list=search&srlimit=1&format=json&srsearch=" + urllib.parse.quote(term)
            req = urllib.request.Request(url, headers={"User-Agent": "PersonalAIAssistant/1.0"})
            with urllib.request.urlopen(req, timeout=4) as resp:
                d = json.loads(resp.read().decode("utf-8"))
                hits = d.get("query", {}).get("search", [])
                if hits:
                    summary = fetch_wikipedia_summary(hits[0]["title"])
                    if summary:
                        return summary
        except Exception:
            pass

    return None


def fetch_wikipedia_summary(title):
    try:
        sum_url = "https://en.wikipedia.org/api/rest_v1/page/summary/" + urllib.parse.quote(title.replace(" ", "_"))
        req = urllib.request.Request(sum_url, headers={"User-Agent": "PersonalAIAssistant/1.0"})
        with urllib.request.urlopen(req, timeout=4) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            extract = (data.get("extract") or "").strip()
            page_url = data.get("content_urls", {}).get("desktop", {}).get("page", "")
            if extract and data.get("type") != "disambiguation":
                reply = f"**{data.get('title', title)}**\n\n{extract}"
                if page_url:
                    reply += f"\n\nSource: {page_url}"
                return reply
    except Exception:
        return None
    return None


def normalize_hinglish(text):
    q = text.strip().lower()
    q = re.sub(r"[!?.,]+$", "", q).strip()
    q = re.sub(r"(.)\1{2,}", r"\1\1", q)
    replacements = {
        r"\bbadiya+\b": "badhiya",
        r"\bbadhia+\b": "badhiya",
        r"\bbadya+\b": "badhiya",
        r"\bekdum\b": "ekdam",
        r"\btheek\b": "thik",
        r"\bthk\b": "thik",
        r"\bnhi\b": "nahi",
        r"\bkch\b": "kuch",
        r"\bkr\b": "kar",
        r"\bkia\b": "kya",
        r"\brha\b": "raha",
        r"\brhe\b": "rahe",
        r"\bhun\b": "hoon",
        r"\bhu\b": "hoon",
        r"\byr\b": "yaar",
        r"\bbro+\b": "bro",
    }
    for pat, rep in replacements.items():
        q = re.sub(pat, rep, q)
    return q


def match_human_chat(message, history=None):
    q_norm = normalize_hinglish(message)
    last_bot = ""
    if history:
        for turn in reversed(history):
            if turn.get("role") != "user":
                last_bot = (turn.get("text") or "").lower()
                break

    # 1. Greetings
    if re.fullmatch(r"(h+i+|h+e+y+|h+e+l+o+|h+l+o+|y+o+|s+u+p+|hy+|namaste|hola|hi there|hey there|hello there)(\s+(bro|buddy|friend|yaar|ji|sir|mate))?", q_norm):
        return random.choice([
            "Hello! 👋 Kaise ho? Batao aaj kya chal raha hai?",
            "Hey! 😊 How's it going? What's on your mind today?",
            "Hello! 👋 Sab badhiya? Kuch poochhna hai ya bas casual baat karein?",
        ]), "Chat"

    if any(g in q_norm for g in ["good morning", "gm"]):
        return "Good morning! ☀️ Hope you have a great day ahead. What's the plan today?", "Chat"
    if "good afternoon" in q_norm:
        return "Good afternoon! 😊 How's your day going so far?", "Chat"
    if "good evening" in q_norm:
        return "Good evening! ✨ How was your day?", "Chat"
    if any(g in q_norm for g in ["good night", "gn"]):
        return "Good night! 🌙 Sleep well and catch you tomorrow!", "Chat"

    # 2. "kia kr rhe ho" / "what are you doing" / "wyd"
    if any(p in q_norm for p in [
        "kya kar rahe", "kya kar raha", "kar rahe ho", "kar raha hai",
        "kya chal raha", "kya ho raha", "aur batao", "or batao"
    ]):
        return random.choice([
            "Bas yahin hoon, aapke messages ka wait kar raha tha! 😊 Aap batao kya kar rahe ho abhi?",
            "Kuch khaas nahi, bas fresh ideas aur sawalon ke liye ready baitha hoon! 😄 Aap sunao, aaj kya scene hai?",
            "Bas online chill kar raha hoon. Aap batao, aaj kya chal raha hai?",
        ]), "Chat"

    if any(p in q_norm for p in ["what are you doing", "what r u doing", "whatcha doing", "wyd", "what's up", "whats up"]):
        return random.choice([
            "Just hanging out here and chatting with you! 😊 What are you up to right now?",
            "Nothing much—ready to brainstorm, write code, or talk about whatever you want. How's your day going?",
        ]), "Chat"

    # 3. "how are you" / "kaise ho" / "kya haal"
    if any(p in q_norm for p in ["kaise ho", "kya haal", "kaisa hai", "sab thik", "sab badhiya"]):
        return "Main ekdam badhiya hoon! 😊 Aap sunao, aap kaise ho?", "Chat"
    if any(p in q_norm for p in ["how are you", "how r u", "how's it going", "hows it going", "how do you do"]):
        return "I'm doing great, thanks for asking! 😊 How about you?", "Chat"

    # 4. Replies to "kaise ho?" / "kya kar rahe ho?" (e.g., "ekdam badiya", "mast", "kuch nahi", "chilling")
    if any(p in q_norm for p in ["ekdam badhiya", "ekdam mast", "ekdam thik", "sab badhiya", "sab mast", "bilkul badhiya", "badhiya hoon", "thik hoon", "mast hoon", "i am fine", "im fine", "i'm fine", "doing good", "doing great", "all good"]) or q_norm in {"fine", "good", "great", "mast", "badhiya", "thik", "awesome", "amazing"}:
        return random.choice([
            "Arre wah, sun kar accha laga! 😄 Batao, aaj kis cheez me help chahiye ya kis topic par baat karein?",
            "That's awesome to hear! 😊 What's on your mind today?",
            "Sahi hai! 😎 Koi sawal hai, coding karni hai, ya bas timepass chat?",
        ]), "Chat"

    if q_norm in {"kuch nahi", "nothing", "nothing much", "nm", "bas aise hi", "aise hi", "chill", "chilling", "just chilling", "timepass"}:
        return random.choice([
            "Haha, chill time bhi zaroori hai! 😄 Chaho toh koi random fact, tech topic, ya coding puzzle try karein?",
            "Same vibe! 😊 Let me know whenever you want to ask something or brainstorm an idea.",
        ]), "Chat"

    if any(w in q_norm for w in ["coding", "studying", "working", "padhai", "kaam kar"]):
        if len(q_norm.split()) <= 6:
            return "Nice! Keep the momentum going 💪 Agar kisi code, concept, ya bug me help chahiye toh seedha yahan paste kar dena!", "Chat"

    # 5. Reactions / Short conversational tokens (haha, lol, ok, yes, no, nice)
    if any(w in q_norm.split() for w in ["haha", "hahaha", "lol", "lmao", "hehe", "rofl"]):
        return random.choice(["Haha 😄", "Glad that made you smile! 😄 What's next?"]), "Chat"

    if q_norm in {"nice", "cool", "wah", "sahi hai", "ok", "okay", "hmm", "acha", "accha", "haan", "ha", "yes", "yup", "yeah", "no", "nahi", "nope"}:
        if "khaya" in last_bot:
            return "Sahi hai! 😄 Aur batao, aaj koi naya plan ya question hai?", "Chat"
        return random.choice([
            "Cool! 😊 Aur kuch poochhna ya discuss karna ho toh batao.",
            "Gotcha! 👍 What else would you like to talk about?",
        ]), "Chat"

    # 6. Fun / Food / Bye / Thanks
    if any(p in q_norm for p in ["khana khaya", "lunch", "dinner", "breakfast"]):
        return "Haha, main toh digital hoon—electricity aur code hi mera khana hai! 😄 Aapne khaya? Kya bana aaj?", "Chat"
    if any(p in q_norm for p in ["tell me a joke", "joke", "bored", "bore ho raha"]):
        return random.choice([
            "Why do programmers prefer dark mode? Because light attracts bugs! 🐛😄",
            "Why did the developer go broke? Because he used up all his cache! 💸😂",
        ]), "Chat"
    if re.fullmatch(r"(thanks|thank you|thx|shukriya|dhanyawad|tysm)(\s+.*)?", q_norm):
        return "You're very welcome! 😊 Anytime—just ping me whenever you need anything.", "Chat"
    if re.fullmatch(r"(bye|byee|tata|see ya|see you|alvida|cya)", q_norm):
        return "Bye! 👋 Take care and come back anytime!", "Chat"

    return None, None


def generate_reply(message, history, cfg):
    q_lower = message.strip().lower()

    # 1. Live LLM Mode (if Owner configured Gemini, Groq, or OpenAI API key)
    api_key = (cfg.get("apiKey") or "").strip()
    if api_key:
        kb_context = "\n".join(
            f"- Q: {item['question']}\n  A: {item['answer']}" for item in cfg.get("kb", [])
        )
        full_system = (
            f"{cfg.get('systemPrompt', '')}\n\n"
            f"Knowledge Base (use accurately when relevant):\n{kb_context}"
        )
        try:
            provider = cfg.get("aiProvider", "gemini")
            if provider == "openai":
                llm_reply = call_openai_compatible(
                    "https://api.openai.com/v1/chat/completions",
                    api_key,
                    cfg.get("modelName") or "gpt-4o-mini",
                    full_system,
                    message,
                    history,
                )
            elif provider == "groq":
                llm_reply = call_openai_compatible(
                    "https://api.groq.com/openai/v1/chat/completions",
                    api_key,
                    cfg.get("modelName") or "llama-3.3-70b-versatile",
                    full_system,
                    message,
                    history,
                )
            else:
                llm_reply = call_gemini_api(api_key, cfg.get("modelName"), full_system, message, history)
            if llm_reply:
                return llm_reply, f"Live AI ({provider.title()})"
        except Exception as e:
            print(f"LLM fallback triggered: {e}")

    # 2. Human-like Conversational Greetings & Casual Chat
    chat_reply, chat_src = match_human_chat(message, history)
    if chat_reply:
        return chat_reply, chat_src

    # 3. Owner Custom Knowledge Base
    kb_match = match_kb(message, cfg.get("kb", []))
    if kb_match:
        return kb_match["answer"], f"Knowledge • {kb_match['question']}"

    # 4. Percentage, Sqrt & Unit Conversions
    conv_ans, conv_src = try_percentage_or_conversion(q_lower)
    if conv_ans:
        return conv_ans, conv_src

    # 5. Safe Arithmetic Math Calculator
    math_candidate = re.sub(r"^(calculate|solve|what is|eval|compute)\s+", "", q_lower).strip(" ?=.")
    math_res = safe_eval_math(math_candidate)
    if math_res is not None:
        return f"`{math_candidate}` equals **{math_res}**.", "Calculator"

    # 6. Live Date / Time
    if any(k in q_lower for k in ["current time", "what time", "today's date", "what date", "what day is", "kya time", "aaj date"]) or q_lower in {"time", "date", "today"}:
        now = datetime.now()
        return f"The current date and time is **{now.strftime('%A, %d %B %Y at %I:%M %p')}**.", "Clock"

    # 7. World Capitals Quick Accuracy
    m_cap = re.search(r"capital of\s+([a-zA-Z\s]+)", q_lower)
    if m_cap:
        country = m_cap.group(1).strip(" ?!.")
        if country in WORLD_CAPITALS:
            return f"The capital of **{country.title()}** is **{WORLD_CAPITALS[country]}**.", "Fact Lookup"

    # 8. Coding Snippets & Algorithms
    if any(w in q_lower for w in ["code", "program", "function", "write", "script", "example", "algorithm", "fibonacci", "palindrome", "factorial", "prime", "binary search", "reverse string"]):
        code_ans = match_list_patterns(q_lower, CODING_SNIPPETS)
        if code_ans:
            return code_ans, "Code Assistant"

    # 9. Built-in Structured Topic Answers
    topic_ans = match_list_patterns(q_lower, TOPIC_ANSWERS)
    if topic_ans:
        return topic_ans, "AI Assistant"

    # 10. Live Dictionary / Wikipedia / DuckDuckGo Factual Lookup
    if cfg.get("allowWebLookup", True):
        dict_ans = lookup_dictionary(message)
        if dict_ans:
            return dict_ans, "Dictionary"

        wiki_ans = lookup_wikipedia(message)
        if wiki_ans:
            return wiki_ans, "Knowledge Lookup"

        ddg_ans = lookup_duckduckgo(message)
        if ddg_ans:
            return ddg_ans, "Knowledge Lookup"

    # 11. Natural conversational fallback (never robotic error boilerplate)
    hinglish_markers = {"kya", "hai", "kaise", "batao", "kar", "raha", "rahe", "nahi", "haan", "mujhe", "mera", "aap", "tum", "yaar", "bhai", "thik", "ekdam", "badhiya", "sab"}
    msg_words = set(re.findall(r"[a-z]+", normalize_hinglish(message)))
    if msg_words & hinglish_markers:
        return (
            "Haan batao! 😊 Iske bare me thoda aur clear karoge toh main bilkul sahi jawab ya help de dunga.",
            "Chat",
        )
    return (
        "Got it! Could you share a bit more context on what you're looking for so I can give you a helpful answer? 😊",
        "Assistant",
    )


def get_bearer_token(headers):
    auth = headers.get("Authorization") or ""
    if auth.startswith("Bearer "):
        return auth[7:].strip()
    return None


def is_admin_authenticated(headers):
    token = get_bearer_token(headers)
    if not token:
        return False
    expiry = ADMIN_SESSIONS.get(token)
    if not expiry or expiry < time.time():
        ADMIN_SESSIONS.pop(token, None)
        return False
    return True


class ChatbotHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=BASE_DIR, **kwargs)

    def send_json(self, status, payload):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def read_json(self):
        length = int(self.headers.get("Content-Length", "0"))
        if length <= 0:
            return {}
        return json.loads(self.rfile.read(length).decode("utf-8"))

    def do_GET(self):
        parsed = urlparse(self.path)

        if parsed.path == "/favicon.ico":
            self.send_response(204)
            self.end_headers()
            return

        if parsed.path.startswith("/data/"):
            self.send_error(403, "Forbidden")
            return

        if parsed.path == "/api/public/info":
            cfg = read_config()
            self.send_json(
                200,
                {
                    "botName": cfg.get("botName", "AI Assistant"),
                    "ownerName": cfg.get("ownerName", "Naresh Behra"),
                    "tagline": cfg.get("tagline", ""),
                    "greeting": cfg.get("greeting", ""),
                    "suggestedPrompts": cfg.get("suggestedPrompts", []),
                    "liveAiEnabled": bool((cfg.get("apiKey") or "").strip()),
                },
            )
            return

        if parsed.path == "/api/admin/settings":
            if not is_admin_authenticated(self.headers):
                self.send_json(401, {"error": "Unauthorized. Owner PIN required."})
                return
            cfg = read_config()
            raw_key = cfg.get("apiKey") or ""
            masked_key = f"{raw_key[:4]}...{raw_key[-4:]}" if len(raw_key) > 10 else ("Configured" if raw_key else "")
            self.send_json(
                200,
                {
                    "botName": cfg.get("botName"),
                    "ownerName": cfg.get("ownerName"),
                    "tagline": cfg.get("tagline"),
                    "greeting": cfg.get("greeting"),
                    "systemPrompt": cfg.get("systemPrompt"),
                    "suggestedPrompts": cfg.get("suggestedPrompts", []),
                    "aiProvider": cfg.get("aiProvider", "gemini"),
                    "modelName": cfg.get("modelName", "gemini-2.5-flash"),
                    "hasApiKey": bool(raw_key),
                    "maskedApiKey": masked_key,
                    "allowWebLookup": cfg.get("allowWebLookup", True),
                    "kb": cfg.get("kb", []),
                    "logs": cfg.get("logs", [])[:40],
                },
            )
            return

        return super().do_GET()

    def do_POST(self):
        parsed = urlparse(self.path)
        try:
            body = self.read_json()
        except Exception:
            self.send_json(400, {"error": "Invalid JSON payload"})
            return

        if parsed.path == "/api/chat":
            message = (body.get("message") or "").strip()
            history = body.get("history") or []
            if not message:
                self.send_json(400, {"error": "Message cannot be empty."})
                return

            cfg = read_config()
            reply, source = generate_reply(message, history, cfg)

            cfg["logs"].insert(
                0,
                {
                    "id": uuid.uuid4().hex[:8],
                    "query": message[:100],
                    "source": source,
                    "timestamp": time.strftime("%Y-%m-%d %H:%M:%S"),
                },
            )
            cfg["logs"] = cfg["logs"][:60]
            write_config(cfg)

            self.send_json(
                200,
                {
                    "reply": reply,
                    "source": source,
                    "timestamp": time.strftime("%I:%M %p"),
                },
            )
            return

        if parsed.path == "/api/admin/login":
            pin = (body.get("pin") or "").strip()
            cfg = read_config()
            if not verify_pin(pin, cfg.get("pinHash", "")):
                self.send_json(401, {"error": "Incorrect Owner PIN."})
                return

            token = secrets.token_urlsafe(32)
            ADMIN_SESSIONS[token] = time.time() + SESSION_TTL_SECONDS
            self.send_json(200, {"token": token})
            return

        if parsed.path == "/api/admin/logout":
            token = get_bearer_token(self.headers)
            if token:
                ADMIN_SESSIONS.pop(token, None)
            self.send_json(200, {"ok": True})
            return

        if parsed.path == "/api/admin/settings":
            if not is_admin_authenticated(self.headers):
                self.send_json(401, {"error": "Unauthorized. Owner login required."})
                return

            cfg = read_config()
            for field in ["botName", "ownerName", "tagline", "greeting", "systemPrompt", "aiProvider", "modelName"]:
                if field in body and isinstance(body[field], str):
                    cfg[field] = body[field].strip()

            if "allowWebLookup" in body:
                cfg["allowWebLookup"] = bool(body["allowWebLookup"])

            if "suggestedPrompts" in body and isinstance(body["suggestedPrompts"], list):
                cfg["suggestedPrompts"] = [str(p).strip() for p in body["suggestedPrompts"] if str(p).strip()][:6]

            if "apiKey" in body and isinstance(body["apiKey"], str):
                val = body["apiKey"].strip()
                if val == "__CLEAR__":
                    cfg["apiKey"] = ""
                elif val:
                    cfg["apiKey"] = val

            new_pin = (body.get("newPin") or "").strip()
            if new_pin:
                if len(new_pin) < 4:
                    self.send_json(400, {"error": "New PIN must be at least 4 characters."})
                    return
                cfg["pinHash"] = hash_pin(new_pin)

            write_config(cfg)
            self.send_json(200, {"saved": True})
            return

        if parsed.path == "/api/admin/kb":
            if not is_admin_authenticated(self.headers):
                self.send_json(401, {"error": "Unauthorized. Owner login required."})
                return

            question = (body.get("question") or "").strip()
            keywords = (body.get("keywords") or "").strip()
            answer = (body.get("answer") or "").strip()
            if len(question) < 2 or len(answer) < 2:
                self.send_json(400, {"error": "Question and Answer are required."})
                return

            cfg = read_config()
            item = {
                "id": f"kb_{uuid.uuid4().hex[:8]}",
                "question": question,
                "keywords": keywords or question.lower(),
                "answer": answer,
            }
            cfg["kb"].insert(0, item)
            write_config(cfg)
            self.send_json(201, {"item": item})
            return

        self.send_json(404, {"error": "Not found"})

    def do_DELETE(self):
        parsed = urlparse(self.path)
        if parsed.path.startswith("/api/admin/kb/"):
            if not is_admin_authenticated(self.headers):
                self.send_json(401, {"error": "Unauthorized. Owner login required."})
                return

            kb_id = parsed.path.split("/api/admin/kb/", 1)[1].strip()
            cfg = read_config()
            before = len(cfg["kb"])
            cfg["kb"] = [item for item in cfg["kb"] if item["id"] != kb_id]
            if len(cfg["kb"]) == before:
                self.send_json(404, {"error": "Item not found"})
                return
            write_config(cfg)
            self.send_json(200, {"deleted": kb_id})
            return

        self.send_json(404, {"error": "Not found"})


if __name__ == "__main__":
    ensure_config()
    port = int(os.environ.get("PORT", "5050"))
    server = ThreadingHTTPServer(("0.0.0.0", port), ChatbotHandler)
    print(f"Personal AI Assistant running at http://localhost:{port}")
    server.serve_forever()
