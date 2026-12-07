// test_engine.js — Automated Node.js tests for AuraMind client-side engine.js
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const store = {};
const sandbox = {
  window: {},
  localStorage: {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); }
  },
  fetch: async () => ({ ok: false }),
  console
};
sandbox.window = sandbox;

const code = fs.readFileSync(path.join(__dirname, "engine.js"), "utf8");
vm.runInNewContext(code, sandbox);

const engine = sandbox.AuraEngine;

async function runTests() {
  // 1. Safe recursive math evaluator
  const math1 = engine.evaluateMathExpression("calculate (45 * 12) + sqrt(144)");
  assert.strictEqual(math1.value, 552);

  const math2 = engine.evaluateMathExpression("2^6 - 4");
  assert.strictEqual(math2.value, 60);

  const divZero = engine.evaluateMathExpression("10 / 0");
  assert.ok(divZero.error.includes("Division by zero"));

  const plainNum = engine.evaluateMathExpression("2026");
  assert.strictEqual(plainNum, null);

  // 2. Document Mini-RAG
  const file = {
    name: "sample.py",
    content: "def greet(name):\n    return f'Hello {name}'\n\ndef add(a, b):\n    return a + b"
  };
  const sumRes = engine.analyzeAttachedFile(file, "Give me a summary");
  assert.ok(sumRes.text.includes("Lines:** 5"));

  const searchRes = engine.analyzeAttachedFile(file, "find greet");
  assert.ok(searchRes.text.includes("def greet"));

  // 3. Unified response routing
  const cfg = engine.loadConfig();

  const kbReply = await engine.generateAssistantResponse({
    message: "Who is Naresh Behra?",
    history: [],
    cfg,
    mode: "twin",
    attachedFile: null
  });
  assert.ok(kbReply.text.includes("Naresh Behra"));

  const pctReply = await engine.generateAssistantResponse({
    message: "18% of 4500",
    history: [],
    cfg,
    mode: "math",
    attachedFile: null
  });
  assert.ok(pctReply.text.includes("810"));

  const convReply = await engine.generateAssistantResponse({
    message: "100 km to miles",
    history: [],
    cfg,
    mode: "math",
    attachedFile: null
  });
  assert.ok(convReply.text.includes("62.1371"));

  const htmlReply = await engine.generateAssistantResponse({
    message: "Build a live digital clock widget in HTML",
    history: [],
    cfg,
    mode: "coder",
    attachedFile: null
  });
  assert.ok(htmlReply.text.includes("```html"));

  // 4. GPT-style natural conversation
  const howRU = await engine.generateAssistantResponse({
    message: "hey how r u",
    history: [],
    cfg,
    mode: "twin",
    attachedFile: null
  });
  assert.ok(/doing|badhiya|great|awesome/i.test(howRU.text));

  const joke = await engine.generateAssistantResponse({
    message: "tell me a joke",
    history: [],
    cfg,
    mode: "twin",
    attachedFile: null
  });
  assert.ok(joke.text.length > 20);

  const timeReply = await engine.generateAssistantResponse({
    message: "what time is it",
    history: [],
    cfg,
    mode: "twin",
    attachedFile: null
  });
  assert.ok(timeReply.text.includes("current local time"));

  console.log("All 13 AuraEngine JS tests passed!");
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
