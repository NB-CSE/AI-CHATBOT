"""
server.py - Optional lightweight Python backend for AuraMind.
Provides salted PBKDF2 PIN auth, persistent JSON config, and multi-tool chat API.
When hosted statically (e.g., GitHub Pages), the frontend runs client-side automatically.
"""

import ast
import hashlib
import hmac
import json
import math
import operator
import os
import re
import secrets
import time
import urllib.parse
import urllib.request
from datetime import datetime
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(BASE_DIR, "data")
CONFIG_PATH = os.path.join(DATA_DIR, "bot_config.json")

SESSIONS = {}
SESSION_TTL = 3600 * 6
DEFAULT_PIN = "1234"

SAFE_BIN_OPS = {
    ast.Add: operator.add,
    ast.Sub: operator.sub,
    ast.Mult: operator.mul,
    ast.Div: operator.truediv,
    ast.Mod: operator.mod,
    ast.Pow: operator.pow,
}

SAFE_UNARY_OPS = {
    ast.UAdd: operator.pos,
    ast.USub: operator.neg,
}

SAFE_FUNCS = {
    "sqrt": math.sqrt,
    "abs": abs,
    "sin": math.sin,
    "cos": math.cos,
    "tan": math.tan,
    "log": math.log10,
    "ln": math.log,
    "round": round,
    "floor": math.floor,
    "ceil": math.ceil,
}

SAFE_CONSTS = {
    "pi": math.pi,
    "e": math.e,
}

DEFAULT_KB = [
    {
        "id": "kb_1",
        "keywords": "who is naresh, naresh behra, owner, about naresh, creator, bio, linkedin, developer",
        "question": "Who is Naresh Behra?",
        "answer": (
            "**Naresh Behra** is a software & AI developer building full-stack web apps, API integrations, and interactive AI tools.\n\n"
            "- **GitHub:** https://github.com/NB-CSE\n"
            "- **LinkedIn:** https://www.linkedin.com/in/naresh-behra-b25269381"
        ),
    },
    {
        "id": "kb_2",
        "keywords": "projects, portfolio, built, weather, weatherapp, contact book, documind, chatbot",
        "question": "What projects has Naresh built?",
        "answer": (
            "Here are key projects built by **Naresh Behra**:\n\n"
            "1. **WeatherNow (WeatherApp)** — Real-time weather web app, Streamlit dashboard, and CLI powered by Open-Meteo.\n"
            "   Live: https://nb-cse.github.io/Weather_App/ | Repo: https://github.com/NB-CSE/Weather_App\n"
            "2. **Simple Contact Book** — Clean responsive contact manager.\n"
            "   Live: https://nb-cse.github.io/CONTACT_BOOK/ | Repo: https://github.com/NB-CSE/CONTACT_BOOK\n"
            "3. **DocuMind AI** — Enterprise RAG Knowledge Copilot & Multi-Agent workflow app.\n"
            "4. **AuraMind AI Studio** — Multi-mode personal AI assistant with Live Artifact Canvas & client-side document Q&A."
        ),
    },
    {
        "id": "kb_3",
        "keywords": "contact naresh, email, reach, hire, connect, gmail",
        "question": "How can I contact Naresh?",
        "answer": (
            "You can reach **Naresh Behra** via:\n\n"
            "- **Email:** `nareshbehra911@gmail.com`\n"
            "- **GitHub:** https://github.com/NB-CSE\n"
            "- **LinkedIn:** https://www.linkedin.com/in/naresh-behra-b25269381"
        ),
    },
]


def hash_pin(pin: str, salt: str = None) -> dict:
    if salt is None:
        salt = secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac("sha256", pin.encode("utf-8"), salt.encode("utf-8"), 120_000).hex()
    return {"salt": salt, "hash": digest}


def verify_pin(pin: str, stored: dict) -> bool:
    if not stored or "salt" not in stored or "hash" not in stored:
        return False
    check = hash_pin(pin, stored["salt"])
    return hmac.compare_digest(check["hash"], stored["hash"])


def load_store() -> dict:
    os.makedirs(DATA_DIR, exist_ok=True)
    if os.path.exists(CONFIG_PATH):
        try:
            with open(CONFIG_PATH, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            pass

    cfg = {
        "botName": "AuraMind",
        "ownerName": "Naresh Behra",
        "tagline": "Personal AI Twin, Live Tools & Interactive Canvas",
        "greeting": "Hey! I'm **AuraMind**, Naresh's personal AI workspace.",
        "systemPrompt": "You are AuraMind, a clear, accurate, and practical personal AI assistant.",
        "suggestedPrompts": [
            "Who is Naresh Behra?",
            "Show Naresh's projects",
            "Weather in Delhi",
            "Calculate (45 * 12) + sqrt(144)",
        ],
        "aiProvider": "gemini",
        "modelName": "gemini-2.5-flash",
        "apiKey": "",
        "allowWebLookup": True,
        "allowWeatherLookup": True,
        "pinAuth": hash_pin(DEFAULT_PIN),
        "kb": DEFAULT_KB,
        "logs": [],
    }
    save_store(cfg)
    return cfg


def save_store(cfg: dict) -> None:
    os.makedirs(DATA_DIR, exist_ok=True)
    with open(CONFIG_PATH, "w", encoding="utf-8") as f:
        json.dump(cfg, f, indent=2)


def _eval_ast_node(node):
    if isinstance(node, ast.Constant) and isinstance(node.value, (int, float)):
        return float(node.value)
    if isinstance(node, ast.Name) and node.id in SAFE_CONSTS:
        return SAFE_CONSTS[node.id]
    if isinstance(node, ast.BinOp) and type(node.op) in SAFE_BIN_OPS:
        left = _eval_ast_node(node.left)
        right = _eval_ast_node(node.right)
        if isinstance(node.op, (ast.Div, ast.Mod)) and right == 0:
            raise ZeroDivisionError("Division by zero")
        if isinstance(node.op, ast.Pow) and abs(right) > 1000:
            raise ValueError("Exponent too large")
        return SAFE_BIN_OPS[type(node.op)](left, right)
    if isinstance(node, ast.UnaryOp) and type(node.op) in SAFE_UNARY_OPS:
        return SAFE_UNARY_OPS[type(node.op)](_eval_ast_node(node.operand))
    if isinstance(node, ast.Call) and isinstance(node.func, ast.Name):
        fn = SAFE_FUNCS.get(node.func.id)
        if fn and len(node.args) == 1 and not node.keywords:
            return float(fn(_eval_ast_node(node.args[0])))
    raise ValueError("Unsupported expression")


def safe_eval_math(expr_text: str):
    cleaned = re.sub(r"^(calculate|compute|solve|eval|what is|whats)\s+", "", expr_text.strip(), flags=re.I)
    cleaned = cleaned.rstrip("?=").strip().replace("^", "**")
    if not cleaned or len(cleaned) > 120 or not re.search(r"\d", cleaned):
        return None
    try:
        tree = ast.parse(cleaned, mode="eval")
        # Require at least one operator or call so bare numbers don't hijack normal chat
        if isinstance(tree.body, ast.Constant):
            return None
        val = _eval_ast_node(tree.body)
        if not math.isfinite(val):
            return None
        formatted = int(val) if val.is_integer() else round(val, 6)
        return formatted
    except ZeroDivisionError:
        return "Division by zero is undefined."
    except Exception:
        return None


def match_kb(query: str, kb: list):
    q_lower = query.lower()
    q_tokens = set(re.findall(r"[a-z0-9]+", q_lower))
    best_item = None
    best_score = 0

    for item in kb:
        score = 0
        for kw in (item.get("keywords") or "").split(","):
            k = kw.strip().lower()
            if k and k in q_lower:
                score += 6
        kw_tokens = set(re.findall(r"[a-z0-9]+", (item.get("keywords") or "").lower()))
        q_words = set(re.findall(r"[a-z0-9]+", (item.get("question") or "").lower()))
        for tok in q_tokens:
            if tok in kw_tokens:
                score += 3
            elif tok in q_words and len(tok) > 2:
                score += 2
        if score > best_score:
            best_score = score
            best_item = item

    return best_item if best_score >= 4 else None


def fetch_json(url: str, timeout: int = 8):
    req = urllib.request.Request(url, headers={"User-Agent": "AuraMind/1.0"})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


def try_weather(query: str):
    q = query.strip().rstrip("?!.")
    m = re.match(r"^(?:what(?:'s| is) the\s+)?(?:weather|temperature|temp|forecast)\s+(?:(?:in|at|for|of)\s+)?([a-zA-Z\s,.-]{2,50})$", q, re.I)
    if not m:
        m = re.match(r"^([a-zA-Z\s,.-]{2,40})\s+(?:weather|temperature|forecast)$", q, re.I)
    if not m:
        return None
    city = m.group(1).strip()
    try:
        geo = fetch_json(f"https://geocoding-api.open-meteo.com/v1/search?name={urllib.parse.quote(city)}&count=1&language=en&format=json")
        results = geo.get("results") or []
        if not results:
            return None
        loc = results[0]
        f = fetch_json(f"https://api.open-meteo.com/v1/forecast?latitude={loc['latitude']}&longitude={loc['longitude']}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m&timezone=auto")
        curr = f.get("current") or {}
        if not curr:
            return None
        return {
            "reply": f"Live weather report for **{loc.get('name')}**:",
            "source": "Open-Meteo Live",
            "toolCard": {
                "type": "weather",
                "city": loc.get("name", city),
                "region": loc.get("admin1", ""),
                "country": loc.get("country", ""),
                "temp": curr.get("temperature_2m", 0),
                "apparent": curr.get("apparent_temperature", 0),
                "humidity": curr.get("relative_humidity_2m", 0),
                "wind": curr.get("wind_speed_10m", 0),
                "desc": "Live Weather",
                "icon": "☀️" if curr.get("is_day", 1) == 1 else "🌙",
                "isDay": curr.get("is_day", 1) == 1,
            },
        }
    except Exception:
        return None


def match_human_chatter(message: str):
    q = re.sub(r"[!?.,]+$", "", message.strip().lower())
    q = re.sub(r"\bu\b", "you", re.sub(r"\br\b", "are", q))
    if any(p in q for p in ("how are you", "how you doing", "kaise ho", "kya haal", "what's up", "whats up")):
        return "I'm doing great, thanks for asking! 😊 How are you doing today? Ask me anything!"
    if re.match(r"^(h+i+|h+e+y+|h+e+l+o+|namaste|hola|yo|sup)(\s+(bro|yaar|friend|ji|there))?$", q):
        return "Hey! 👋 I'm doing great—how can I help you today?"
    if q in ("fine", "good", "great", "im fine", "i am fine", "mast", "badhiya"):
        return "Glad to hear that! 😄 What would you like to talk about or build today?"
    if any(p in q for p in ("who are you", "what is your name", "who made you")):
        return "I'm **AuraMind**, an AI assistant created by **Naresh Behra**. Ask me anything!"
    if "joke" in q:
        return "Why do programmers prefer dark mode?\n\nBecause **light attracts bugs**! 🐛😄"
    if any(q.startswith(w) for w in ("thanks", "thank you", "thx", "shukriya")):
        return "You're very welcome! 😊"
    if any(q.startswith(w) for w in ("bye", "goodbye", "tata")):
        return "See you later! Take care 👋"
    return None


def generate_server_reply(message: str, cfg: dict) -> dict:
    chat_reply = match_human_chatter(message)
    if chat_reply:
        return {"reply": chat_reply, "source": "AuraMind Chat"}

    kb_hit = match_kb(message, cfg.get("kb", []))
    if kb_hit:
        return {"reply": kb_hit["answer"], "source": f"Knowledge • {kb_hit['question']}"}

    math_val = safe_eval_math(message)
    if math_val is not None:
        return {"reply": f"**Result:** **{math_val}**", "source": "Math Engine"}

    if cfg.get("allowWeatherLookup", True):
        weather_res = try_weather(message)
        if weather_res:
            return weather_res

    return {
        "reply": f"That's an interesting question about **{message}**! Could you share a bit more detail on what you'd like—or add a Gemini/Groq/OpenAI key in Studio for full generative answers?",
        "source": "AuraMind Assistant",
    }


class AuraHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=BASE_DIR, **kwargs)

    def _send_json(self, code: int, payload: dict):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _read_json(self):
        length = int(self.headers.get("Content-Length", "0"))
        if length <= 0:
            return {}
        return json.loads(self.rfile.read(length).decode("utf-8"))

    def _auth_ok(self) -> bool:
        auth = self.headers.get("Authorization", "")
        if not auth.startswith("Bearer "):
            return False
        tok = auth[7:].strip()
        exp = SESSIONS.get(tok)
        if not exp or exp < time.time():
            SESSIONS.pop(tok, None)
            return False
        return True

    def do_GET(self):
        path = urlparse(self.path).path
        if path == "/api/public/info":
            cfg = load_store()
            self._send_json(200, {
                "botName": cfg["botName"],
                "ownerName": cfg["ownerName"],
                "tagline": cfg["tagline"],
                "greeting": cfg["greeting"],
                "suggestedPrompts": cfg["suggestedPrompts"],
                "liveAiEnabled": bool((cfg.get("apiKey") or "").strip()),
            })
            return

        if path == "/api/admin/settings":
            if not self._auth_ok():
                self._send_json(401, {"error": "Unauthorized"})
                return
            cfg = load_store()
            safe = {k: v for k, v in cfg.items() if k not in ("pinAuth", "apiKey")}
            safe["hasApiKey"] = bool((cfg.get("apiKey") or "").strip())
            self._send_json(200, safe)
            return

        super().do_GET()

    def do_POST(self):
        path = urlparse(self.path).path
        body = self._read_json()

        if path == "/api/chat":
            msg = (body.get("message") or "").strip()
            if not msg:
                self._send_json(400, {"error": "Message is required"})
                return
            cfg = load_store()
            res = generate_server_reply(msg, cfg)
            res["timestamp"] = datetime.now().strftime("%H:%M")
            cfg["logs"] = [{"query": msg[:90], "source": res["source"], "time": res["timestamp"]}] + cfg.get("logs", [])[:39]
            save_store(cfg)
            self._send_json(200, res)
            return

        if path == "/api/admin/login":
            pin = (body.get("pin") or "").strip()
            cfg = load_store()
            if not verify_pin(pin, cfg.get("pinAuth")):
                self._send_json(401, {"error": "Incorrect PIN"})
                return
            token = secrets.token_urlsafe(24)
            SESSIONS[token] = time.time() + SESSION_TTL
            self._send_json(200, {"token": token})
            return

        if path == "/api/admin/settings":
            if not self._auth_ok():
                self._send_json(401, {"error": "Unauthorized"})
                return
            cfg = load_store()
            for field in ("botName", "ownerName", "tagline", "greeting", "suggestedPrompts", "systemPrompt", "aiProvider", "modelName", "allowWebLookup", "allowWeatherLookup"):
                if field in body:
                    cfg[field] = body[field]
            if body.get("apiKey") == "__CLEAR__":
                cfg["apiKey"] = ""
            elif body.get("apiKey"):
                cfg["apiKey"] = body["apiKey"]
            if body.get("newPin") and len(str(body["newPin"])) >= 4:
                cfg["pinAuth"] = hash_pin(str(body["newPin"]))
            save_store(cfg)
            self._send_json(200, {"ok": True})
            return

        if path == "/api/admin/kb":
            if not self._auth_ok():
                self._send_json(401, {"error": "Unauthorized"})
                return
            cfg = load_store()
            cfg.setdefault("kb", []).insert(0, {
                "id": body.get("id") or f"kb_{int(time.time() * 1000)}",
                "question": body.get("question", ""),
                "keywords": body.get("keywords", ""),
                "answer": body.get("answer", ""),
            })
            save_store(cfg)
            self._send_json(200, {"ok": True})
            return

        self._send_json(404, {"error": "Not found"})

    def do_DELETE(self):
        path = urlparse(self.path).path
        if path.startswith("/api/admin/kb/"):
            if not self._auth_ok():
                self._send_json(401, {"error": "Unauthorized"})
                return
            kb_id = urllib.parse.unquote(path.split("/api/admin/kb/", 1)[1])
            cfg = load_store()
            cfg["kb"] = [item for item in cfg.get("kb", []) if item.get("id") != kb_id]
            save_store(cfg)
            self._send_json(200, {"ok": True})
            return
        self._send_json(404, {"error": "Not found"})


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "5050"))
    server = ThreadingHTTPServer(("127.0.0.1", port), AuraHandler)
    print(f"AuraMind server running at http://127.0.0.1:{port}")
    server.serve_forever()
