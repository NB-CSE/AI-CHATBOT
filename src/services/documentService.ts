import { ComplexityMode, DocumentItem } from '../types/auramind';

const SUPPORTED_EXTENSIONS = new Set([
  'pdf',
  'docx',
  'txt',
  'md',
  'csv',
  'json',
  'js',
  'jsx',
  'ts',
  'tsx',
  'py',
  'java',
  'cpp',
  'c',
  'h',
  'html',
  'css',
  'sql',
  'xml',
  'yaml',
  'yml',
]);

export function getFileExtension(filename: string): string {
  const parts = filename.toLowerCase().split('.');
  return parts.length > 1 ? parts[parts.length - 1] : 'txt';
}

export function isSupportedDocument(filename: string): boolean {
  return SUPPORTED_EXTENSIONS.has(getFileExtension(filename));
}

async function extractPdfText(buffer: ArrayBuffer): Promise<string> {
  const [pdfjsLib, workerMod] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ]);
  pdfjsLib.GlobalWorkerOptions.workerSrc = workerMod.default;
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
  const pdf = await loadingTask.promise;
  const pageTexts: string[] = [];

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum += 1) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();
    const lines = content.items
      .map((item) => ('str' in item ? item.str : ''))
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (lines) {
      pageTexts.push(`[Page ${pageNum}]\n${lines}`);
    }
  }

  return pageTexts.join('\n\n') || '(No selectable text found in PDF.)';
}

async function extractDocxText(buffer: ArrayBuffer): Promise<string> {
  const mammoth = await import('mammoth/mammoth.browser');
  const result = await mammoth.extractRawText({ arrayBuffer: buffer });
  return result.value.trim() || '(DOCX document contained no readable text.)';
}

async function readFileAsText(file: File): Promise<string> {
  if (typeof file.text === 'function') {
    return file.text();
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(reader.error ?? new Error('Failed to read file text.'));
    reader.readAsText(file);
  });
}

async function readFileAsArrayBuffer(file: File): Promise<ArrayBuffer> {
  if (typeof file.arrayBuffer === 'function') {
    return file.arrayBuffer();
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      resolve(reader.result instanceof ArrayBuffer ? reader.result : new ArrayBuffer(0));
    reader.onerror = () => reject(reader.error ?? new Error('Failed to read binary file.'));
    reader.readAsArrayBuffer(file);
  });
}

export async function parseUploadedFile(file: File): Promise<DocumentItem> {
  const ext = getFileExtension(file.name);
  let textContent = '';

  if (ext === 'pdf') {
    const buffer = await readFileAsArrayBuffer(file);
    textContent = await extractPdfText(buffer);
  } else if (ext === 'docx') {
    const buffer = await readFileAsArrayBuffer(file);
    textContent = await extractDocxText(buffer);
  } else {
    textContent = await readFileAsText(file);
    if (ext === 'json') {
      try {
        textContent = JSON.stringify(JSON.parse(textContent), null, 2);
      } catch {
        // Keep raw JSON text if malformed so the user can inspect/debug it.
      }
    }
  }

  const normalized = textContent.trim();
  const words = normalized ? normalized.split(/\s+/).length : 0;
  const lines = normalized ? normalized.split(/\r?\n/).length : 0;

  return {
    id: crypto.randomUUID(),
    name: file.name,
    ext,
    size: file.size,
    textContent: normalized,
    wordCount: words,
    lineCount: lines,
    charCount: normalized.length,
    uploadedAt: Date.now(),
  };
}

const STOPWORDS = new Set([
  'the',
  'and',
  'for',
  'that',
  'with',
  'this',
  'from',
  'are',
  'was',
  'were',
  'have',
  'has',
  'not',
  'but',
  'you',
  'your',
  'they',
  'their',
  'into',
  'about',
  'which',
  'when',
  'what',
  'can',
  'will',
  'use',
  'using',
]);

function splitSentences(text: string): string[] {
  return text
    .replace(/\r?\n+/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 20);
}

/**
 * Generates an instant local extractive summary without requiring an external LLM key.
 */
export function summarizeDocumentLocally(doc: DocumentItem, maxSentences = 5): string {
  const sentences = splitSentences(doc.textContent);
  if (sentences.length === 0) {
    return doc.textContent.slice(0, 500) || 'Document is empty.';
  }
  if (sentences.length <= maxSentences) {
    return sentences.map((s) => `• ${s}`).join('\n');
  }

  const freq = new Map<string, number>();
  for (const word of doc.textContent.toLowerCase().match(/[a-z0-9]{3,}/g) ?? []) {
    if (!STOPWORDS.has(word)) {
      freq.set(word, (freq.get(word) ?? 0) + 1);
    }
  }

  const scored = sentences.map((sentence, idx) => {
    const words = sentence.toLowerCase().match(/[a-z0-9]{3,}/g) ?? [];
    const wordScore = words.reduce((acc, w) => acc + (freq.get(w) ?? 0), 0) / Math.max(words.length, 1);
    const positionBonus = idx === 0 ? 1.5 : 0;
    return { sentence, idx, score: wordScore + positionBonus };
  });

  const top = scored
    .sort((a, b) => b.score - a.score)
    .slice(0, maxSentences)
    .sort((a, b) => a.idx - b.idx);

  return top.map((item) => `• ${item.sentence}`).join('\n');
}

export function extractKeyInformationLocally(doc: DocumentItem): string {
  const lines = doc.textContent.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

  if (doc.ext === 'csv' && lines.length > 0) {
    const headers = lines[0].split(',').map((h) => h.trim());
    return [
      `### CSV Structure (${lines.length - 1} data rows)`,
      `- **Columns (${headers.length}):** ${headers.join(', ')}`,
      `- **Sample Row:** ${lines[1] ?? '(none)'}`,
    ].join('\n');
  }

  if (doc.ext === 'json') {
    try {
      const parsed = JSON.parse(doc.textContent);
      const keys = Array.isArray(parsed)
        ? `Array of ${parsed.length} items`
        : Object.keys(parsed as Record<string, unknown>).join(', ');
      return `### JSON Structure\n- **Top-level keys / shape:** ${keys}`;
    } catch {
      // Fallback to text analysis
    }
  }

  const headings = lines.filter((l) => /^#{1,4}\s+/.test(l) || /^[A-Z][A-Za-z0-9\s]{2,40}:$/.test(l)).slice(0, 8);
  const numbers = doc.textContent.match(/\b\d+(?:\.\d+)?%?\b/g)?.slice(0, 12) ?? [];

  const freq = new Map<string, number>();
  for (const w of doc.textContent.toLowerCase().match(/[a-z]{4,}/g) ?? []) {
    if (!STOPWORDS.has(w)) freq.set(w, (freq.get(w) ?? 0) + 1);
  }
  const topTerms = [...freq.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([term, count]) => `${term} (${count})`);

  return [
    `### Key Information Extracted from \`${doc.name}\``,
    `- **Metrics:** ${doc.wordCount} words, ${doc.lineCount} lines, ${doc.charCount} characters`,
    `- **Top Terms:** ${topTerms.length ? topTerms.join(', ') : 'N/A'}`,
    `- **Detected Headings / Sections:** ${headings.length ? headings.join(' | ') : 'Plain prose'}`,
    `- **Key Numbers / Figures:** ${numbers.length ? numbers.join(', ') : 'None found'}`,
  ].join('\n');
}

export function generateStudyNotesLocally(doc: DocumentItem, complexity: ComplexityMode): string {
  const summary = summarizeDocumentLocally(doc, 4);
  const keyInfo = extractKeyInformationLocally(doc);
  const intro =
    complexity === 'beginner'
      ? 'Written in clear, beginner-friendly bullet points for fast revision:'
      : 'Structured analytical notes highlighting core concepts and terminology:';

  return `## Study Notes: ${doc.name}\n${intro}\n\n### Core Takeaways\n${summary}\n\n${keyInfo}`;
}
