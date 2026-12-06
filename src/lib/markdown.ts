import DOMPurify from 'dompurify';
import katex from 'katex';
import { marked } from 'marked';

marked.use({ gfm: true, breaks: true });

interface MathSlot {
  tex: string;
  display: boolean;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => {
    switch (char) {
      case '&':
        return '&amp;';
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '"':
        return '&quot;';
      default:
        return '&#39;';
    }
  });
}

export function renderMarkdown(source: string): string {
  const slots: MathSlot[] = [];
  const take = (tex: string, display: boolean) => {
    const index = slots.length;
    slots.push({ tex: tex.trim(), display });
    return `<span data-math-slot="${index}"></span>`;
  };

  const slotted = source
    .replace(/\$\$([\s\S]+?)\$\$/g, (_, tex: string) => take(tex, true))
    .replace(/\\\[([\s\S]+?)\\\]/g, (_, tex: string) => take(tex, true))
    .replace(/\\\(([\s\S]+?)\\\)/g, (_, tex: string) => take(tex, false))
    .replace(/(^|[^\\])\$([^$\n]+?)\$/g, (_, lead: string, tex: string) => `${lead}${take(tex, false)}`);

  const raw = marked.parse(slotted, { async: false }) as string;
  const clean = DOMPurify.sanitize(raw, { ADD_ATTR: ['data-math-slot'] });
  return clean.replace(/<span data-math-slot="(\d+)"><\/span>/g, (_, index: string) => {
    const slot = slots[Number(index)];
    if (!slot) return '';
    try {
      return katex.renderToString(slot.tex, {
        displayMode: slot.display,
        throwOnError: false,
        strict: 'ignore',
        trust: false,
      });
    } catch {
      return `<code>${escapeHtml(slot.tex)}</code>`;
    }
  });
}
