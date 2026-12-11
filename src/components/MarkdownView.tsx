import { useEffect, useRef } from 'react';
import { renderMarkdownSafe } from '../services/markdownService';

interface MarkdownViewProps {
  content: string;
}

export function MarkdownView({ content }: MarkdownViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const safeHtml = renderMarkdownSafe(content);

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;
    const headers = root.querySelectorAll('.code-block-header');
    headers.forEach((header) => {
      if (header.querySelector('.copy-code-btn')) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-sm btn-ghost copy-code-btn';
      btn.textContent = 'Copy code';
      btn.style.color = '#e2e8f0';
      btn.onclick = () => {
        const pre = header.parentElement?.querySelector('pre code');
        const text = pre?.textContent ?? '';
        navigator.clipboard?.writeText(text).then(() => {
          btn.textContent = 'Copied!';
          setTimeout(() => {
            btn.textContent = 'Copy code';
          }, 1400);
        });
      };
      header.appendChild(btn);
    });
  }, [safeHtml]);

  return (
    <div
      ref={containerRef}
      className="markdown-body"
      dangerouslySetInnerHTML={{ __html: safeHtml }}
    />
  );
}
