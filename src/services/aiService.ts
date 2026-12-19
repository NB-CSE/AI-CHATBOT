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

function isHinglishText(text: string, language: LanguageMode): boolean {
  return (
    language === 'hinglish' ||
    /\b(kaise|kaisa|kaisi|kya|haal|bhai|yaar|dost|tum|aap|naam|shukriya|dhanyawad|badhiya|theek|kuch|batao|samjhao|chahiye|karo|krdo|mein|hai|hoon|mausam|tarikh|sunao|chal|raha|mujhe|roadmap)\b/i.test(
      text,
    )
  );
}

function pickByTurn(options: string[], turnCount: number): string {
  return options[turnCount % options.length] ?? options[0];
}

function detectConversationalReply(
  trimmed: string,
  twin: TwinConfig,
  language: LanguageMode,
  turnCount: number,
): string | null {
  const clean = trimmed
    .toLowerCase()
    .replace(/[!.,?~]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!clean) return null;
  const hinglish = isHinglishText(clean, language);
  const name = twin.name || 'Aura';

  // Greetings: hi, hii, hello, hey, namaste, good morning, etc.
  if (
    /^(h+i+|h+e+l+o+|h+e+y+|hlo+|yo+|hola|namaste|namaskar|pranam|salaam|salam|sup|wassup|what'?s up|good\s*(morning|afternoon|evening|night))(\s+(aura|bro|bhai|yaar|dost|friend|there|buddy|[a-z]{2,16}))?$/i.test(
      clean,
    )
  ) {
    if (clean.startsWith('good night') || clean === 'gn') {
      if (language === 'hi') return `शुभ रात्रि! आराम कीजिए, कल फिर बात करते हैं। 🌙`;
      if (hinglish) return `Good night! Aaram karo, kal milte hain. 🌙`;
      return `Good night! Get some good rest and catch you tomorrow.`;
    }
    if (language === 'hi') {
      return pickByTurn(
        [
          `नमस्ते! 👋 कैसे हैं आप? बताइए, आज किस चीज़ में मदद कर सकता हूँ?`,
          `नमस्ते! सब बढ़िया? आज हम किस विषय पर काम करें?`,
        ],
        turnCount,
      );
    }
    if (hinglish) {
      return pickByTurn(
        [
          `Hey! 👋 Badhiya, aap batao kaise ho? Aaj kis cheez mein help chahiye?`,
          `Hello! Sab badhiya chal raha hai — batao aaj kya banana ya samajhna hai?`,
        ],
        turnCount,
      );
    }
    if (twin.communicationStyle === 'concise') {
      return `Hey! 👋 What can I help you with today?`;
    }
    if (twin.communicationStyle === 'playful') {
      return `Hey there! ✨ Good to see you — what are we building or exploring today?`;
    }
    return pickByTurn(
      [
        `Hey! 👋 Good to see you. How's your day going — what can I help you with?`,
        `Hello! Nice to hear from you — what are we working on today?`,
      ],
      turnCount,
    );
  }

  // How are you / casual check-in
  if (
    /^(how are you|how r u|how are u|how'?s it going|how do you do|how have you been|kaise ho|kaisa hai|kaisi ho|kya haal hai|kya haal|sab badhiya|aur batao|kya chal raha hai|all good|i'?m (good|fine|great)|main (theek|badhiya) hoon)(\s+(bhai|yaar|bro|aura))?$/i.test(
      clean,
    )
  ) {
    if (language === 'hi') {
      return `मैं बिल्कुल ठीक हूँ, पूछने के लिए शुक्रिया! 😊 आप कैसे हैं, और आज किस विषय पर काम करना है?`;
    }
    if (hinglish) {
      return pickByTurn(
        [
          `Main bilkul badhiya hoon, shukriya puchhne ke liye! 😊 Aap kaise ho? Batao aaj kis cheez pe kaam karein?`,
          `Sab mast chal raha hai! Aap batao, aaj koi coding, study ya quick sawaal hai?`,
        ],
        turnCount,
      );
    }
    return pickByTurn(
      [
        `Doing great, thanks for asking! 😊 How about you — anything specific on your mind today?`,
        `All good on my end! Ready whenever you are — what would you like to dive into?`,
      ],
      turnCount,
    );
  }

  // Current Date & Time
  if (
    /^(what time is it|current time|time now|what'?s the time|today'?s date|what date is it|what day is it|aaj kya date hai|aaj kaunsi tarikh hai|kya time hua hai)$/i.test(
      clean,
    )
  ) {
    const now = new Date();
    const formatted = now.toLocaleString(language === 'hi' ? 'hi-IN' : 'en-IN', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
    if (language === 'hi') return `अभी आपके सिस्टम के अनुसार **${formatted}** हो रहे हैं।`;
    if (hinglish) return `Abhi aapke device ke hisaab se **${formatted}** ho rahe hain.`;
    return `Right now it's **${formatted}** (your local device time).`;
  }

  // Jokes / Motivation / Light conversation
  if (
    /^(tell me a joke|make me laugh|say something funny|joke|ek joke sunao|koi joke sunao|bore ho raha hoon|i'?m bored)$/i.test(
      clean,
    )
  ) {
    if (language === 'hi') {
      return pickByTurn(
        [
          `प्रोग्रामर अपनी पत्नी से: "जाकर दुकान से एक ब्रेड ले आओ, और अगर अंडे मिलें तो 6 ले आना।" वह 6 ब्रेड लेकर वापस आया क्योंकि अंडे मिल गए थे! 😄`,
          `CSS डेवलपर को डिनर पसंद क्यों नहीं आया? क्योंकि टेबल का अलाइनमेंट ठीक नहीं बैठ रहा था! 😄`,
        ],
        turnCount,
      );
    }
    if (hinglish) {
      return pickByTurn(
        [
          `Ek developer ne coffee pi aur kaha: "Bina semicolon ke toh subah bhi compile nahi hoti!" 😄 Aur batao, koi coding topic ya puzzle try karein?`,
          `Programmer se kisi ne puchha: "Duniya ki sabse badi jhoot kya hai?" Usne kaha: "Ye bug bas 2 minute mein fix ho jaega!" 😄`,
        ],
        turnCount,
      );
    }
    return pickByTurn(
      [
        `Why do programmers prefer dark mode? Because light attracts bugs! 😄 Want another one, or should we build something cool?`,
        `A SQL query walks into a bar, sees two tables, and asks: "Mind if I join you?" 😄`,
      ],
      turnCount,
    );
  }

  if (/^(motivate me|need motivation|give me a quote|inspire me|quote of the day)$/i.test(clean)) {
    if (language === 'hi') {
      return `छोटे लेकिन लगातार कदम ही बड़े बदलाव लाते हैं। आज बस एक काम पूरा कीजिए — वही आत्मविश्वास कल की रफ़्तार बनेगा। ✨`;
    }
    if (hinglish) {
      return `Consistency perfection se zyada powerful hoti hai. Aaj bas 25 minute pure focus se ek chhota goal complete karo — momentum apne aap banega! ✨`;
    }
    return `"Small consistent steps beat occasional bursts of perfection." Pick one meaningful task for the next 25 minutes and start — momentum follows action. ✨`;
  }

  // Identity / Realness check
  if (
    /^(who are you|what are you|what'?s your name|what is your name|introduce yourself|are you human|are you real|are you fake|who made you|tum kaun ho|aap kaun ho|tera naam kya hai|apna naam batao)$/i.test(
      clean,
    )
  ) {
    if (language === 'hi') {
      return `मैं **${name}** हूँ — आपका AI असिस्टेंट। मैं इंसान नहीं बल्कि एक स्मार्ट असिस्टेंट हूँ जो बातचीत, पढ़ाई, कोडिंग, गणित और डॉक्यूमेंट समझने में आपकी मदद कर सकता है।`;
    }
    if (hinglish) {
      return `Main **${name}** hoon, aapka AI assistant! Insaan toh nahi hoon, par natural conversation, study plans, coding test karne, math solve karne aur live info dhoondhne mein aapki poori help kar sakta hoon.`;
    }
    return `I'm **${name}** — ${twin.tagline}. I'm an AI assistant here to chat naturally, help debug or build code, break down uploaded documents, solve math step by step, and fetch live knowledge whenever you ask.`;
  }

  // Thanks / positive acknowledgment
  if (
    /^(thanks|thank you|thank u|thx|ty|tysm|shukriya|dhanyawad|ok+|okay|hmm+|cool|nice|great|awesome|perfect|got it|samajh gaya|badhiya|sahi hai|mast|superb|good job|love this|you'?re smart)(\s+(bro|bhai|aura|yaar))?$/i.test(
      clean,
    )
  ) {
    if (language === 'hi') {
      return `कोई बात नहीं! 😊 जब भी कोई सवाल हो या कुछ नया बनाना हो, बस बता दीजिए।`;
    }
    if (hinglish) {
      return `Anytime! 😊 Jab bhi kuch aur puchhna ho ya kisi topic pe kaam karna ho, bas bol dena.`;
    }
    return `You're welcome! 😊 Let me know anytime if there's something else you'd like to explore.`;
  }

  // Goodbye
  if (/^(bye+|goodbye|see you|see ya|tc|take care|alvida|chalta hoon)$/i.test(clean)) {
    if (language === 'hi') {
      return `अलविदा! अपना ख्याल रखिएगा, फिर मिलते हैं। 👋`;
    }
    if (hinglish) {
      return `Bye! Apna khayal rakhna, jab zaroorat ho tab aa jaana. 👋`;
    }
    return `Take care! Catch you whenever you need a hand. 👋`;
  }

  // Help / What can you do
  if (/^(help|what can you do|kya kar sakte ho|features)$/i.test(clean)) {
    if (language === 'hi') {
      return `आप मुझसे कोई भी सामान्य सवाल पूछ सकते हैं, फ़ाइलें (PDF, DOCX, कोड) अटैच कर सकते हैं, गणित हल करा सकते हैं, **Canvas & Tools** में लाइव HTML/CSS/JS चला सकते हैं, या किसी भी शहर का मौसम और विकिपीडिया जानकारी सीधे पूछ सकते हैं।`;
    }
    if (hinglish) {
      return `Aap mujhse normal baat kar sakte hain, koi concept ya city weather directly puchh sakte hain, PDF/DOCX/code files attach karke Q&A kar sakte hain, math solve kara sakte hain, ya **Canvas & Tools** mein live HTML/CSS/JS chala sakte hain!`;
    }
    return `You can chat with me naturally, ask questions about concepts, weather, or word meanings directly, attach files (PDF, DOCX, CSV, code) for Q&A, solve math equations inline, or open **Canvas & Tools** to run live HTML/CSS/JS.`;
  }

  return null;
}

function buildCuratedTopicResponse(params: {
  trimmed: string;
  twin: TwinConfig;
  language: LanguageMode;
  complexity: ComplexityMode;
}): string | null {
  const { trimmed, twin, language, complexity } = params;
  const lower = trimmed.toLowerCase();
  const hinglish = isHinglishText(lower, language);

  // 1. DSA / Web Development / Study Roadmap
  if (/\b(roadmap|study plan|dsa|web development|coding plan|interview prep)\b/i.test(lower)) {
    if (language === 'hi') {
      return `### 4-सप्ताह का प्रैक्टिकल DSA और Web Dev रोडमैप\n- **सप्ताह 1:** HTML, CSS Flexbox/Grid + JavaScript बेसिक्स (Arrays, Loops, Functions)। रोज़ 2 आसान समस्याएँ हल करें।\n- **सप्ताह 2:** DOM Manipulation, Async/Await, Fetch API + Linked List और Stack/Queue।\n- **सप्ताह 3:** React Components, Hooks, State + Recursion और Binary Search।\n- **सप्ताह 4:** 1 छोटा पोर्टफोलियो प्रोजेक्ट लाइव डिप्लॉय करें और Trees/Hashing के 15 सवाल दोहराएं।\n\nअगर चाहें तो मैं रोज़ का 2-घंटे का टाइमटेबल भी बना दूँ!`;
    }
    if (hinglish) {
      return `### Practical 4-Week DSA & Web Dev Roadmap\n- **Week 1 (Foundations):** HTML5, CSS Flexbox/Grid aur JS fundamentals (\`map\`, \`filter\`, closures) + Arrays & Strings ke 15 basic questions.\n- **Week 2 (Interactive Frontend + Core DS):** DOM, Fetch API, \`async/await\` + Two Pointers, Sliding Window aur Hashing practice.\n- **Week 3 (React + Logic Building):** React Components, State/Props, Hooks + Recursion, Stack/Queue aur Binary Search.\n- **Week 4 (Build & Deploy):** 1 real mini-project GitHub Pages par deploy karo + daily 2 Trees/DP revision problems.\n\n**Daily Tip:** 45 min DSA + 60 min building — passive video tutorials kam aur code zyada likho!`;
    }
    return `### Practical 4-Week DSA & Web Development Roadmap\n- **Week 1:** Core HTML/CSS + JavaScript/TypeScript fundamentals alongside Arrays, Hashing, and Two Pointers.\n- **Week 2:** Async APIs, React state & hooks alongside Stacks, Queues, and Sliding Window.\n- **Week 3:** Component architecture & testing alongside Recursion, Trees, and Binary Search.\n- **Week 4:** Build and deploy one polished portfolio project and review 20 mixed interview problems.\n\nWant me to tailor this to your daily available hours?`;
  }

  // 2. Artificial Intelligence Overview (supports Hindi & English starter card)
  if (
    lower.includes('artificial intelligence') ||
    lower.includes('कृत्रिम बुद्धिमत्ता') ||
    /\bwhat is ai\b|\bai kya hai\b|\bexplain ai\b|\bmachine learning\b/i.test(lower)
  ) {
    if (language === 'hi' || /कृत्रिम बुद्धिमत्ता/.test(trimmed)) {
      return `### कृत्रिम बुद्धिमत्ता (Artificial Intelligence) क्या है?\n**AI** ऐसी तकनीक है जिससे कंप्यूटर और सॉफ्टवेयर इंसानों की तरह सोचना, सीखना और निर्णय लेना सीखते हैं।\n\n**यह छात्रों की मदद कैसे करती है?**\n- **कठिन विषय सरल बनाना:** कोई भी लंबा अध्याय आसान उदाहरणों में समझ सकते हैं।\n- **कोडिंग और गणित:** स्टेप-बाय-स्टेप समाधान और कोड डिबगिंग में तुरंत मदद मिलती है।\n- **नोट्स और प्रैक्टिस:** अपने नोट्स या PDF अपलोड करके तुरंत मुख्य बिंदु और सारांश निकाल सकते हैं।\n- **समय की बचत:** रिवीज़न प्लान, क्विज़ और रिसर्च तेज़ हो जाती है।\n\nबस ध्यान रखें कि AI को **सीखने के साथी** की तरह इस्तेमाल करें — जवाब समझने पर ध्यान दें, सिर्फ़ कॉपी करने पर नहीं!`;
    }
    if (hinglish) {
      return `### Artificial Intelligence (AI) Kya Hai?\nAI ek technology hai jo machines ko patterns seekhne, language samajhne aur smart decisions lene ki ability deti hai.\n\n- **Students ke liye fayde:** Mushkil topics simple analogies mein samajhna, code errors debug karna, PDF notes summarize karna, aur practice quizzes banana.\n- **Examples:** Voice assistants, code copilots, recommendation systems, aur chatbots.\n\nAap **Beginner** ya **Expert** mode upar se switch karke apna pasandida depth bhi choose kar sakte hain!`;
    }
    return complexity === 'beginner'
      ? `### What is Artificial Intelligence?\nArtificial Intelligence (AI) is software trained to recognize patterns, understand language, and solve tasks that normally need human reasoning.\n\n- **How it helps learners:** Breaks down tough concepts step by step, summarizes notes, helps debug code, and speeds up research.\n- **Everyday examples:** Search engines, voice assistants, translation tools, and coding copilots.`
      : `### Artificial Intelligence — Technical Overview\nModern AI spans statistical machine learning, deep neural networks, and transformer-based foundation models trained via self-supervised next-token prediction and alignment.\n\n- **Key paradigms:** Supervised learning, representation learning, RAG (Retrieval-Augmented Generation), and tool-augmented agents.`;
  }

  // 3. Creative / YouTube Script / Writing Assistant
  if (/\b(youtube|reel|script|email|cover letter|caption|blog)\b/i.test(lower)) {
    if (lower.includes('youtube') || lower.includes('script')) {
      return `### 60-Second YouTube Intro Script (High Retention)\n\n- **[0:00–0:08 · Hook]:** *"Still spending 3 hours rewriting notes, debugging tiny bugs, or staring at a blank screen? What if your workflow had an AI co-pilot working in seconds?"*\n- **[0:08–0:25 · Relatable Problem]:** *"Most people use AI just to ask basic questions — and end up copying generic paragraphs. That misses 90% of its actual power."*\n- **[0:25–0:48 · Value Promise]:** *"In the next few minutes, I'll show you three practical ways AI assistants actually save hours every day: breaking down messy PDFs, debugging real code live, and turning rough ideas into structured plans."*\n- **[0:48–0:60 · Call to Action]:** *"Stick around till the end for the prompt workflow I use daily — hit subscribe if you want smarter tools without the hype. Let's jump right in!"*\n\nWant me to rewrite this in Hinglish, Hindi, or a calmer documentary tone?`;
    }
    if (lower.includes('email')) {
      return `### Clean Professional Email Draft\n**Subject:** Quick Update & Next Steps on [Project/Topic]\n\nHi [Name],\n\nHope you're doing well. I wanted to share a quick update on **[Topic]** and outline the next steps so we stay aligned:\n\n- **Completed:** [Key milestone or item finished]\n- **Next up:** [Upcoming action & target date]\n- **Need from you:** [Any quick approval or input]\n\nLet me know if you'd like to adjust anything or hop on a brief call.\n\nBest regards,  \n[Your Name]`;
    }
  }

  // 4. Programming / Code Guidance (async/await, recursion, SQL, React, CSS)
  if (
    /\b(async|await|promise|typescript|code|python|javascript|html|css|sql|react|recursion|debug|function)\b/i.test(
      lower,
    )
  ) {
    if (lower.includes('async') || lower.includes('await') || lower.includes('typescript')) {
      return `### Common \`async/await\` Pitfalls in TypeScript (and Clean Fixes)\n\n1. **Forgetting \`response.ok\` on \`fetch\`:** \`fetch()\` only rejects on network failures — HTTP 404/500 still resolves!\n2. **Sequential instead of parallel \`await\`:** Running independent requests one-by-one wastes latency when \`Promise.all\` works.\n3. **Swallowing \`AbortError\` or typing \`catch (err)\` unsafely:** Narrow errors cleanly as \`unknown\`.\n\n\`\`\`ts\nexport async function loadDashboard(signal?: AbortSignal) {\n  try {\n    const [userRes, statsRes] = await Promise.all([\n      fetch('/api/user', { signal }),\n      fetch('/api/stats', { signal }),\n    ]);\n\n    if (!userRes.ok || !statsRes.ok) {\n      throw new Error(\`HTTP error: \${userRes.status} / \${statsRes.status}\`);\n    }\n\n    return {\n      user: (await userRes.json()) as { name: string },\n      stats: (await statsRes.json()) as { count: number },\n    };\n  } catch (err: unknown) {\n    if (err instanceof Error && err.name === 'AbortError') return null;\n    throw err instanceof Error ? err : new Error('Unexpected fetch failure');\n  }\n}\n\`\`\`\nTip: Click **Canvas & Tools** to test live JS snippets right in the sandbox.`;
    }
    if (lower.includes('recursion')) {
      return complexity === 'beginner'
        ? `### Understanding Recursion Simply\nThink of recursion like opening nested Russian dolls: each doll opens a smaller one until you reach the tiniest doll (the **base case**), then you close them back up!\n\n\`\`\`python\ndef countdown(n):\n    if n <= 0:          # Base case: stops recursion\n        print("Done!")\n        return\n    print(n)\n    countdown(n - 1)    # Recursive step\n\ncountdown(3)\n\`\`\``
        : `### Recursion — Call Stack & Complexity\nA recursive function divides a problem into smaller self-similar subproblems until reaching a terminating base case ($O(d)$ stack space for recursion depth $d$).\n\n\`\`\`python\ndef factorial(n: int) -> int:\n    if n < 0:\n        raise ValueError("n must be non-negative")\n    return 1 if n <= 1 else n * factorial(n - 1)\n\`\`\``;
    }
    if (lower.includes('sql')) {
      return `### SQL Query Pattern\n\`\`\`sql\nSELECT u.name, COUNT(o.id) AS total_orders, COALESCE(SUM(o.amount), 0) AS total_spent\nFROM users u\nLEFT JOIN orders o ON o.user_id = u.id\nGROUP BY u.id, u.name\nORDER BY total_spent DESC;\n\`\`\`\n- Use \`LEFT JOIN\` so users with zero orders still appear.\n- Add an index on \`orders(user_id)\` for fast joins.`;
    }
    if (lower.includes('react')) {
      return `### Clean React Pattern (${complexity === 'beginner' ? 'Beginner' : 'Expert'})\nKeep state minimal and derive values instead of duplicating state:\n\n\`\`\`tsx\nimport { useMemo, useState } from 'react';\n\nexport function SearchList({ items }: { items: string[] }) {\n  const [query, setQuery] = useState('');\n  const visible = useMemo(\n    () => items.filter((item) => item.toLowerCase().includes(query.trim().toLowerCase())),\n    [items, query],\n  );\n  return <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Filter..." />;\n}\n\`\`\``;
    }
    return `### ${twin.name} Coding Helper (${complexity === 'beginner' ? 'Beginner' : 'Expert'})\nHere is a clean TypeScript starter pattern addressing your prompt:\n\n\`\`\`ts\nexport async function fetchWithFallback<T>(url: string, fallback: T): Promise<T> {\n  try {\n    const response = await fetch(url);\n    if (!response.ok) throw new Error(\`HTTP \${response.status}\`);\n    return (await response.json()) as T;\n  } catch (error) {\n    console.warn('Request failed, using fallback:', error);\n    return fallback;\n  }\n}\n\`\`\`\nOpen **Canvas & Tools** anytime to prototype HTML/CSS/JS interactively.`;
  }

  return null;
}

async function tryNaturalLiveLookup(
  trimmed: string,
  language: LanguageMode,
  signal?: AbortSignal,
): Promise<{ content: string; modelUsed: string } | null> {
  // Natural weather query (e.g. "weather in Delhi", "Delhi weather", "Delhi ka mausam")
  const wxMatch =
    trimmed.match(
      /^(?:what'?s\s+the\s+|how'?s\s+the\s+|check\s+)?weather\s+(?:in|for|at|of)\s+([a-zA-Z\s,.-]{2,40})\??$/i,
    ) ??
    trimmed.match(/^([a-zA-Z\s.-]{2,32})\s+(?:weather|mausam|temperature)\??$/i) ??
    trimmed.match(/^([a-zA-Z\s.-]{2,32})\s+ka\s+mausam(?:\s+kaisa\s+hai)?\??$/i);

  if (wxMatch) {
    const city = wxMatch[1].trim();
    const res = await lookupWeather(city, signal);
    if (res.data) {
      const d = res.data;
      const intro =
        language === 'hi'
          ? `**${d.location}** का मौजूदा मौसम:`
          : isHinglishText(trimmed, language)
            ? `Abhi **${d.location}** ka mausam kuch aisa hai:`
            : `Here's the current weather in **${d.location}${d.country ? `, ${d.country}` : ''}**:`;
      return {
        content: `${intro}\n- **Temperature:** ${d.temperatureC}°C\n- **Condition:** ${d.condition}\n- **Wind:** ${d.windKmh} km/h${d.humidity !== undefined ? `\n- **Humidity:** ${d.humidity}%` : ''}\n\n[Source: Open-Meteo](${d.sourceUrl})`,
        modelUsed: 'AuraMind Live Weather',
      };
    }
  }

  // Natural dictionary definition query
  const dictMatch =
    trimmed.match(/^(?:define|meaning\s+of)\s+([a-zA-Z-]{2,32})\??$/i) ??
    trimmed.match(/^what\s+(?:does|is\s+the\s+meaning\s+of)\s+([a-zA-Z-]{2,32})(?:\s+mean)?\??$/i);

  if (dictMatch) {
    const word = dictMatch[1].trim();
    const res = await lookupDictionary(word, signal);
    if (res.data) {
      const defs = res.data.meanings
        .slice(0, 2)
        .map(
          (m) =>
            `**${m.partOfSpeech}**\n${m.definitions
              .slice(0, 2)
              .map((d) => `- ${d.definition}${d.example ? ` _("${d.example}")_` : ''}`)
              .join('\n')}`,
        )
        .join('\n\n');
      return {
        content: `**${res.data.word}**${res.data.phonetic ? ` (${res.data.phonetic})` : ''}\n\n${defs}\n\n[Dictionary Source](${res.data.sourceUrl})`,
        modelUsed: 'AuraMind Dictionary',
      };
    }
  }

  // Natural conceptual/entity question -> Live Wikipedia summary
  const wikiMatch =
    trimmed.match(
      /^(?:what\s+is|what\s+are|who\s+is|who\s+was|explain|tell\s+me\s+about|about)\s+(?:a\s+|an\s+|the\s+)?(.{2,60})\??$/i,
    ) ?? trimmed.match(/^(.{2,50})\s+(?:kya\s+hai|kaun\s+hai)\??$/i);

  if (wikiMatch) {
    const topic = wikiMatch[1].replace(/\?+$/, '').trim();
    const res = await lookupWikipedia(topic, signal);
    if (res.data) {
      return {
        content: `### ${res.data.title}\n${res.data.description ? `_${res.data.description}_\n\n` : ''}${res.data.extract}\n\n[Read more on Wikipedia](${res.data.url})`,
        modelUsed: 'AuraMind Live Knowledge',
      };
    }
  }

  return null;
}

function buildBuiltinResponse(params: {
  prompt: string;
  history: ChatMessage[];
  twin: TwinConfig;
  matchedEntries: KnowledgeEntry[];
  attachedDocs: DocumentItem[];
  language: LanguageMode;
  complexity: ComplexityMode;
  personality: PersonalityMode;
}): string | null {
  const { prompt, history, twin, matchedEntries, attachedDocs, language, complexity, personality } =
    params;
  const trimmed = prompt.trim();
  const lower = trimmed.toLowerCase();

  // 0. Natural human conversational replies for greetings, small talk, jokes, time, thanks, identity, and help
  if (attachedDocs.length === 0 && matchedEntries.length === 0) {
    const conversational = detectConversationalReply(trimmed, twin, language, history.length);
    if (conversational) {
      return conversational;
    }
  }

  const parts: string[] = [];

  // 1. Check FAQs
  const faqHit = twin.faqs.find((f) => {
    const qWords = f.question.toLowerCase().split(/\s+/).filter((w) => w.length > 3);
    const hits = qWords.filter((w) => lower.includes(w)).length;
    return hits >= 2;
  });

  if (faqHit) {
    parts.push(`**${twin.name} Twin FAQ:**\n${faqHit.answer}`);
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
  const cleanedMathCandidate = extractMathCandidate(trimmed);
  const looksLikeMath =
    /[0-9].*[+\-*/^=]/.test(cleanedMathCandidate) ||
    /^d\/d[a-z]\s*\(/i.test(cleanedMathCandidate) ||
    /\b(sqrt|sin|cos|tan|log)\s*\(/i.test(cleanedMathCandidate);

  if (looksLikeMath) {
    const mathRes = solveMathProblem(cleanedMathCandidate);
    if (mathRes.kind !== 'error') {
      const extraNote = lower.includes('quadratic formula')
        ? `\n\n**Quadratic Formula:** $x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$ for $ax^2 + bx + c = 0$.`
        : '';
      parts.push(
        `### Step-by-Step Solution\n**Result:** \`${mathRes.result}\`\n\n${mathRes.steps.map((s) => `- ${s}`).join('\n')}${extraNote}`,
      );
    }
  }

  // 6. Curated Programming, Roadmap, AI Overview & Creative Helpers
  if (parts.length === 0) {
    const curated = buildCuratedTopicResponse({ trimmed, twin, language, complexity });
    if (curated) {
      parts.push(curated);
    }
  }

  if (parts.length > 0) {
    return parts.join('\n\n');
  }

  void personality;
  return null;
}

function extractMathCandidate(raw: string): string {
  return raw
    .replace(
      /^(?:please\s+)?(?:solve|calculate|compute|evaluate|find|simplify|differentiate|derive|what\s+is)(?:\s+(?:the\s+)?(?:equation|expression|derivative\s+of))?\s+/i,
      '',
    )
    .replace(
      /\s+(?:step\s+by\s+step|with\s+steps|in\s+detail|for\s+me|and\s+(?:explain|show).*|please).*$/i,
      '',
    )
    .replace(/[?.!]+$/, '')
    .trim();
}

function buildFinalBuiltinFallback(
  trimmed: string,
  language: LanguageMode,
  personality: PersonalityMode,
): string {
  const lower = trimmed.toLowerCase();
  if (language === 'hi') {
    return `मैं अभी बिल्ट-इन इंजन पर चल रहा हूँ, इसलिए **"${trimmed}"** पर विस्तार से जनरेटिव जवाब देने के लिए आप **Settings → AI Engine** में Gemini या OpenAI key जोड़ सकते हैं — या \`/wiki ${trimmed}\` से त्वरित जानकारी देख सकते हैं।`;
  }
  if (isHinglishText(lower, language)) {
    return `Achha point hai! Main abhi built-in local engine par hoon — agar aapko **"${trimmed}"** par deep custom answer chahiye toh **Settings → AI Engine** mein Gemini/OpenAI key connect karein, ya \`/wiki ${trimmed}\` try karein.`;
  }
  const opener =
    personality === 'teacher'
      ? `Great question about **"${trimmed}"**!`
      : personality === 'developer'
        ? `Looking into **"${trimmed}"**.`
        : `Got it — **"${trimmed}"**.`;

  return `${opener} Right now I'm using the built-in engine without an external LLM key, so open-ended essays on niche topics aren't generated here. You can add a Gemini, OpenAI, OpenRouter, or local Ollama model in **Settings**, or attach a file so I can analyze it directly.`;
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
      const res = await lookupWikipedia(query, signal);
      md = res.data
        ? `### Wikipedia: ${res.data.title}\n${res.data.description ? `_${res.data.description}_\n\n` : ''}${res.data.extract}\n\n[Read full article](${res.data.url})`
        : `**Live Explorer Notice:** ${res.error ?? 'Wikipedia lookup unavailable.'}`;
    } else if (lowerCmd === 'define') {
      const res = await lookupDictionary(query, signal);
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
      const res = await lookupWeather(query, signal);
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
    const builtText = buildBuiltinResponse({
      prompt,
      history,
      twin,
      matchedEntries,
      attachedDocs,
      language,
      complexity,
      personality,
    });

    if (builtText !== null) {
      const finalContent = await streamTextGradually(builtText, onToken, signal);
      return {
        content: finalContent,
        kbMatches: matches,
        modelUsed: 'AuraMind Built-in Engine',
      };
    }

    const liveResult = signal?.aborted
      ? null
      : await tryNaturalLiveLookup(prompt.trim(), language, signal);

    if (liveResult) {
      const finalContent = await streamTextGradually(liveResult.content, onToken, signal);
      return {
        content: finalContent,
        kbMatches: matches,
        modelUsed: liveResult.modelUsed,
      };
    }

    const fallbackText = buildFinalBuiltinFallback(prompt.trim(), language, personality);
    const finalContent = await streamTextGradually(fallbackText, onToken, signal);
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
