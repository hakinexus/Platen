import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import remarkFrontmatter from 'remark-frontmatter';
import remarkRehype from 'remark-rehype';
import rehypeKatex from 'rehype-katex';
import rehypeHighlight from 'rehype-highlight';
import rehypeStringify from 'rehype-stringify';

export interface CompiledMarkdown {
  html: string;
  title: string;
  meta: Record<string, string>;
  hasMermaid: boolean;
}

const CALLOUT_LABELS: Record<string, string> = {
  NOTE: 'Note',
  TIP: 'Tip',
  IMPORTANT: 'Important',
  WARNING: 'Warning',
  CAUTION: 'Caution',
};

function parseFrontmatter(markdown: string): { meta: Record<string, string>; body: string } {
  const normalized = markdown.replace(/^\uFEFF/, '');
  const match = normalized.match(/^---\s*\r?\n([\s\S]*?)\r?\n---\s*(?:\r?\n|$)/);
  if (!match) return { meta: {}, body: normalized };

  const meta: Record<string, string> = {};
  const lines = match[1].split(/\r?\n/);
  for (const line of lines) {
    const colonIdx = line.indexOf(':');
    if (colonIdx > 0) {
      const key = line.slice(0, colonIdx).trim().toLowerCase();
      const val = line
        .slice(colonIdx + 1)
        .trim()
        .replace(/^['"]|['"]$/g, '');
      if (key && val) meta[key] = val;
    }
  }
  return { meta, body: normalized.slice(match[0].length) };
}

function extractFirstHeading(markdown: string): string {
  const withoutFences = markdown.replace(/```[\s\S]*?```/g, '');
  const match = withoutFences.match(/^#\s+(.+)$/m);
  if (!match) return '';
  return match[1]
    .replace(/[*_`~]/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .trim();
}

function sanitizeUrl(raw: unknown, allowDataImage = false): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^(#|\/|\.\.?\/)/.test(trimmed)) return trimmed;
  if (allowDataImage && /^data:image\/(png|jpe?g|gif|webp|avif);base64,/i.test(trimmed)) {
    return trimmed;
  }
  if (/^(https?:|mailto:|tel:)/i.test(trimmed)) return trimmed;
  // Block javascript:, vbscript:, data:text/html, and other unsafe schemes
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) return null;
  return trimmed;
}

interface HastNode {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
}

function textContent(node: HastNode): string {
  if (node.type === 'text') return node.value ?? '';
  if (!node.children) return '';
  return node.children.map(textContent).join('');
}

function transformAlertCalloutsAndCode() {
  return (tree: HastNode) => {
    const walk = (node: HastNode) => {
      if (!node.children) return;

      for (let i = 0; i < node.children.length; i++) {
        const child = node.children[i];

        // GitHub-style alert callouts inside blockquote: > [!NOTE]
        if (child.type === 'element' && child.tagName === 'blockquote' && child.children) {
          const firstP = child.children.find(
            (c) => c.type === 'element' && c.tagName === 'p'
          );
          if (firstP && firstP.children && firstP.children.length > 0) {
            const firstText = firstP.children[0];
            if (firstText.type === 'text' && typeof firstText.value === 'string') {
              const m = firstText.value.match(/^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*\n?/i);
              if (m) {
                const kind = m[1].toUpperCase();
                const remaining = firstText.value.slice(m[0].length);
                if (remaining) {
                  firstText.value = remaining;
                } else {
                  firstP.children.shift();
                  if (
                    firstP.children[0]?.type === 'element' &&
                    firstP.children[0]?.tagName === 'br'
                  ) {
                    firstP.children.shift();
                  }
                }
                const headerNode: HastNode = {
                  type: 'element',
                  tagName: 'div',
                  properties: { className: ['platen-callout-title'] },
                  children: [{ type: 'text', value: CALLOUT_LABELS[kind] ?? kind }],
                };
                child.tagName = 'div';
                child.properties = {
                  ...(child.properties ?? {}),
                  className: ['platen-callout', `platen-callout-${kind.toLowerCase()}`],
                  'data-callout': kind.toLowerCase(),
                };
                child.children = [headerNode, ...child.children];
              }
            }
          }
        }

        // Tag fenced code blocks with language metadata & isolate mermaid blocks
        if (child.type === 'element' && child.tagName === 'pre' && child.children) {
          const codeEl = child.children.find(
            (c) => c.type === 'element' && c.tagName === 'code'
          );
          if (codeEl) {
            const classNames = Array.isArray(codeEl.properties?.className)
              ? (codeEl.properties?.className as string[])
              : [];
            const langClass = classNames.find((c) => c.startsWith('language-'));
            const lang = langClass ? langClass.replace(/^language-/, '') : '';

            if (lang.toLowerCase() === 'mermaid') {
              const rawSource = textContent(codeEl).trim();
              node.children[i] = {
                type: 'element',
                tagName: 'div',
                properties: {
                  className: ['platen-mermaid'],
                  'data-mermaid-source': rawSource,
                },
                children: [
                  {
                    type: 'element',
                    tagName: 'pre',
                    properties: { className: ['platen-mermaid-fallback'] },
                    children: [{ type: 'text', value: rawSource }],
                  },
                ],
              };
              continue;
            }

            if (lang) {
              child.properties = {
                ...(child.properties ?? {}),
                'data-language': lang,
              };
            }
          }
        }

        // Sanitize link href and image src attributes
        if (child.type === 'element' && child.properties) {
          if (child.tagName === 'a' && 'href' in child.properties) {
            const safeHref = sanitizeUrl(child.properties.href, false);
            if (safeHref) {
              child.properties.href = safeHref;
              if (/^https?:/i.test(safeHref)) {
                child.properties.target = '_blank';
                child.properties.rel = 'noopener noreferrer';
              }
            } else {
              delete child.properties.href;
            }
          } else if (child.tagName === 'img' && 'src' in child.properties) {
            const safeSrc = sanitizeUrl(child.properties.src, true);
            if (safeSrc) {
              child.properties.src = safeSrc;
            } else {
              delete child.properties.src;
            }
          }
        }

        walk(child);
      }
    };

    walk(tree);
  };
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function compileMarkdown(markdown: string): Promise<CompiledMarkdown> {
  const { meta, body } = parseFrontmatter(markdown);
  const title = meta.title || extractFirstHeading(body) || 'Untitled Document';

  // Transform mermaid code blocks before rehype-highlight so highlight.js doesn't touch them
  const processor = unified()
    .use(remarkParse)
    .use(remarkFrontmatter, ['yaml'])
    .use(remarkGfm)
    .use(remarkMath)
    .use(remarkRehype, { allowDangerousHtml: false })
    .use(transformAlertCalloutsAndCode)
    .use(rehypeKatex, { strict: false })
    .use(rehypeHighlight, {
      detect: false,
      ignoreMissing: true,
    })
    .use(rehypeStringify);

  const file = await processor.process(body);
  const html = String(file);
  const hasMermaid = html.includes('data-mermaid-source');

  return {
    html,
    title: escapeHtml(title),
    meta,
    hasMermaid,
  };
}
