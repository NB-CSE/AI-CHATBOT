import DOMPurify from 'dompurify';
import hljs from 'highlight.js';
import { Marked } from 'marked';

const marked = new Marked({
  breaks: true,
  gfm: true,
  renderer: {
    code({ text, lang }) {
      const validLang = lang && hljs.getLanguage(lang) ? lang : null;
      const highlighted = validLang
        ? hljs.highlight(text, { language: validLang }).value
        : hljs.highlightAuto(text).value;
      const label = validLang || lang || 'code';
      return `<div class="code-block-wrap"><div class="code-block-header"><span>${label}</span></div><pre><code class="hljs language-${label}">${highlighted}</code></pre></div>`;
    },
  },
});

export function renderMarkdownSafe(markdown: string): string {
  const html = marked.parse(markdown, { async: false });
  return DOMPurify.sanitize(html, {
    ADD_ATTR: ['target', 'rel'],
  });
}
