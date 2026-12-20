import type { TypesetThemeId } from './types';

const BASE_PRINT_RULES = `
  .platen-doc {
    color: #161615;
    box-sizing: border-box;
    word-wrap: break-word;
    overflow-wrap: break-word;
    hyphens: auto;
  }

  .platen-doc *, .platen-doc *::before, .platen-doc *::after {
    box-sizing: border-box;
  }

  .platen-doc > :first-child {
    margin-top: 0 !important;
  }

  .platen-doc p {
    margin: 0 0 0.85em 0;
    orphans: 3;
    widows: 3;
  }

  .platen-doc h1,
  .platen-doc h2,
  .platen-doc h3,
  .platen-doc h4 {
    break-after: avoid;
    page-break-after: avoid;
    color: #111110;
    text-wrap: balance;
  }

  .platen-doc hr {
    border: 0;
    border-top: 1px solid #DFDDD6;
    margin: 1.6em 0;
  }

  .platen-doc a {
    color: #111110;
    text-decoration: underline;
    text-underline-offset: 2px;
    text-decoration-color: #B4B2AA;
  }

  .platen-doc ul, .platen-doc ol {
    margin: 0 0 0.95em 0;
    padding-left: 1.35em;
  }

  .platen-doc li {
    margin-bottom: 0.3em;
  }

  .platen-doc li > p {
    margin-bottom: 0.25em;
  }

  .platen-doc ul.contains-task-list {
    list-style: none;
    padding-left: 0;
  }

  .platen-doc li.task-list-item {
    display: flex;
    align-items: flex-start;
    gap: 0.55em;
  }

  .platen-doc li.task-list-item input[type="checkbox"] {
    margin-top: 0.28em;
    accent-color: #161615;
    width: 12px;
    height: 12px;
    flex-shrink: 0;
  }

  .platen-doc blockquote {
    margin: 1.15em 0;
    padding: 0.65em 1.1em;
    border: 1px solid #E4E2DC;
    border-radius: 3px;
    background: #F8F7F4;
    color: #363532;
    font-style: italic;
    break-inside: avoid;
    page-break-inside: avoid;
  }

  .platen-doc blockquote > :last-child {
    margin-bottom: 0;
  }

  .platen-doc .platen-callout {
    margin: 1.15em 0;
    padding: 0.78em 1.05em;
    border: 1px solid #DFDDD6;
    border-radius: 3px;
    background: #F6F5F2;
    font-style: normal;
    break-inside: avoid;
    page-break-inside: avoid;
  }

  .platen-doc .platen-callout-title {
    font-family: var(--font-geist), ui-sans-serif, system-ui, sans-serif;
    font-size: 0.72em;
    font-weight: 600;
    letter-spacing: 0.07em;
    text-transform: uppercase;
    margin-bottom: 0.34em;
    color: #141413;
  }

  .platen-doc .platen-callout-tip {
    background: #F3F8F5;
    border-color: #CBE0D4;
  }

  .platen-doc .platen-callout-tip .platen-callout-title {
    color: #1A6B44;
  }

  .platen-doc .platen-callout-warning,
  .platen-doc .platen-callout-caution {
    background: #FDF7F4;
    border-color: #ECCFC4;
  }

  .platen-doc .platen-callout-warning .platen-callout-title,
  .platen-doc .platen-callout-caution .platen-callout-title {
    color: #C73510;
  }

  .platen-doc .platen-callout-important {
    background: #F5F5F4;
    border-color: #CFCBC2;
  }

  .platen-doc .platen-callout-important .platen-callout-title {
    color: #111110;
  }

  .platen-doc .platen-callout > :last-child {
    margin-bottom: 0;
  }

  .platen-doc table {
    width: 100%;
    border-collapse: collapse;
    margin: 1.2em 0;
    font-size: 0.88em;
    font-variant-numeric: tabular-nums;
    break-inside: avoid;
    page-break-inside: avoid;
  }

  .platen-doc thead th {
    text-align: left;
    font-weight: 600;
    color: #141413;
    border-bottom: 1.25px solid #1C1C1A;
    padding: 0.5em 0.65em;
    vertical-align: bottom;
  }

  .platen-doc tbody td {
    border-bottom: 1px solid #E6E4DE;
    padding: 0.48em 0.65em;
    vertical-align: top;
    color: #2B2A27;
  }

  .platen-doc tbody tr:last-child td {
    border-bottom: 1px solid #CFCBC2;
  }

  .platen-doc code {
    font-family: var(--font-geist-mono), ui-monospace, SFMono-Regular, monospace;
    font-size: 0.86em;
    background: #F1EFEA;
    padding: 0.12em 0.34em;
    border-radius: 2px;
    color: #1E1D1B;
  }

  .platen-doc pre {
    position: relative;
    background: #F7F6F3;
    border: 1px solid #E4E2DC;
    border-radius: 3px;
    padding: 0.95em 1.1em;
    margin: 1.15em 0;
    overflow-x: auto;
    font-family: var(--font-geist-mono), ui-monospace, SFMono-Regular, monospace;
    font-size: 0.8em;
    line-height: 1.6;
    break-inside: avoid;
    page-break-inside: avoid;
  }

  .platen-doc pre[data-language]::before {
    content: attr(data-language);
    position: absolute;
    top: 0.45em;
    right: 0.72em;
    font-size: 0.7em;
    font-weight: 500;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: #8A877F;
  }

  .platen-doc pre code {
    background: transparent;
    padding: 0;
    font-size: inherit;
    color: #1F1E1C;
    white-space: pre;
  }

  .platen-doc .katex-display {
    margin: 1.05em 0;
    padding: 0.35em 0;
    overflow-x: auto;
    break-inside: avoid;
    page-break-inside: avoid;
  }

  .platen-doc .katex {
    font-size: 1.02em;
  }

  .platen-doc img {
    max-width: 100%;
    height: auto;
    border-radius: 2px;
    margin: 1em 0;
    break-inside: avoid;
  }

  .platen-doc .platen-mermaid {
    margin: 1.25em 0;
    padding: 1em;
    border: 1px solid #E4E2DC;
    border-radius: 3px;
    background: #FFFFFF;
    text-align: center;
    break-inside: avoid;
    page-break-inside: avoid;
  }

  .platen-doc .platen-mermaid svg {
    max-width: 100%;
    height: auto;
    margin: 0 auto;
  }

  .platen-doc .platen-mermaid-fallback {
    margin: 0;
    border: none;
    background: transparent;
    text-align: left;
    font-size: 0.78em;
    color: #63615B;
  }

  /* Archival Light Syntax Highlighting Palette (print-calibrated) */
  .platen-doc .hljs-comment,
  .platen-doc .hljs-quote { color: #7C7972; font-style: italic; }
  .platen-doc .hljs-keyword,
  .platen-doc .hljs-selector-tag,
  .platen-doc .hljs-type { color: #B8330F; font-weight: 500; }
  .platen-doc .hljs-string,
  .platen-doc .hljs-attr,
  .platen-doc .hljs-template-tag { color: #1E6B47; }
  .platen-doc .hljs-title,
  .platen-doc .hljs-function,
  .platen-doc .hljs-section { color: #1A4E8A; font-weight: 500; }
  .platen-doc .hljs-number,
  .platen-doc .hljs-literal,
  .platen-doc .hljs-built_in { color: #8C4E0A; }
  .platen-doc .hljs-variable,
  .platen-doc .hljs-params { color: #242320; }
`;

const THEME_STYLES: Record<TypesetThemeId, string> = {
  swiss: `
    .platen-doc {
      font-family: var(--font-geist), ui-sans-serif, system-ui, sans-serif;
      font-size: 12.2px;
      line-height: 1.62;
      color: #1B1B19;
    }
    .platen-doc h1 {
      font-size: 2.2em;
      font-weight: 700;
      letter-spacing: -0.034em;
      line-height: 1.1;
      margin: 0 0 0.6em 0;
      padding-bottom: 0.36em;
      border-bottom: 1.5px solid #141413;
    }
    .platen-doc h2 {
      font-size: 1.24em;
      font-weight: 600;
      letter-spacing: -0.018em;
      margin: 1.6em 0 0.5em 0;
      padding-bottom: 0.22em;
      border-bottom: 1px solid #E4E2DC;
    }
    .platen-doc h1 + h2 {
      margin-top: 1.1em;
    }
    .platen-doc h3 {
      font-size: 1.02em;
      font-weight: 600;
      letter-spacing: -0.01em;
      margin: 1.25em 0 0.35em 0;
    }
  `,
  manuscript: `
    .platen-doc {
      font-family: var(--font-newsreader), Georgia, Cambria, serif;
      font-size: 13.8px;
      line-height: 1.7;
      color: #22201C;
    }
    .platen-doc h1 {
      font-family: var(--font-instrument-serif), var(--font-newsreader), Georgia, serif;
      font-size: 2.85em;
      font-weight: 400;
      letter-spacing: -0.01em;
      line-height: 1.06;
      margin: 0 0 0.65em 0;
      text-align: center;
    }
    .platen-doc h2 {
      font-family: var(--font-newsreader), Georgia, serif;
      font-size: 1.38em;
      font-weight: 500;
      font-style: italic;
      margin: 1.65em 0 0.52em 0;
    }
    .platen-doc h3 {
      font-size: 1.06em;
      font-weight: 600;
      letter-spacing: 0.01em;
      margin: 1.35em 0 0.35em 0;
    }
    .platen-doc p {
      text-align: justify;
      margin-bottom: 0.7em;
    }
    .platen-doc p + p {
      text-indent: 1.35em;
      margin-top: -0.15em;
    }
    .platen-doc blockquote {
      background: transparent;
      border: 0;
      border-top: 1px solid #DFDDD6;
      border-bottom: 1px solid #DFDDD6;
      border-radius: 0;
      padding: 0.95em 1.75em;
      text-align: center;
      color: #46433D;
    }
    .platen-doc blockquote p {
      text-align: center;
      text-indent: 0 !important;
    }
    .platen-doc hr {
      border: 0;
      text-align: center;
      margin: 1.85em auto;
      height: 1.2em;
    }
    .platen-doc hr::before {
      content: "·  ·  ·";
      letter-spacing: 0.28em;
      color: #9A968D;
      font-size: 0.95em;
    }
  `,
  academic: `
    .platen-doc {
      font-family: var(--font-newsreader), Georgia, Cambria, serif;
      font-size: 12.6px;
      line-height: 1.56;
      color: #151514;
      counter-reset: platen-h2 platen-h3;
    }
    .platen-doc h1 {
      font-size: 1.92em;
      font-weight: 600;
      text-align: center;
      letter-spacing: -0.01em;
      line-height: 1.2;
      margin: 0 0 0.7em 0;
      padding-bottom: 0.42em;
      border-bottom: 1px solid #151514;
    }
    .platen-doc h2 {
      font-size: 1.18em;
      font-weight: 600;
      margin: 1.5em 0 0.45em 0;
      counter-increment: platen-h2;
      counter-reset: platen-h3;
    }
    .platen-doc h2::before {
      content: counter(platen-h2) ".  ";
      font-variant-numeric: tabular-nums;
      color: #5C5952;
    }
    .platen-doc h3 {
      font-size: 1.02em;
      font-weight: 600;
      font-style: italic;
      margin: 1.15em 0 0.35em 0;
      counter-increment: platen-h3;
    }
    .platen-doc h3::before {
      content: counter(platen-h2) "." counter(platen-h3) "  ";
      font-style: normal;
      font-variant-numeric: tabular-nums;
      color: #6B6860;
    }
    .platen-doc p {
      text-align: justify;
      margin-bottom: 0.72em;
    }
    .platen-doc .katex-display {
      margin: 0.8em 0;
      padding: 0.25em 0;
    }
    .platen-doc table {
      border-top: 1.5px solid #151514;
      border-bottom: 1.5px solid #151514;
    }
  `,
  technical: `
    .platen-doc {
      font-family: var(--font-geist), ui-sans-serif, system-ui, sans-serif;
      font-size: 11.8px;
      line-height: 1.58;
      color: #1B1B1D;
    }
    .platen-doc h1 {
      font-family: var(--font-geist-mono), ui-monospace, monospace;
      font-size: 1.62em;
      font-weight: 600;
      letter-spacing: -0.03em;
      margin: 0 0 0.65em 0;
      padding: 0.48em 0.7em;
      background: #F4F3EF;
      border: 1px solid #DEDCD5;
      border-radius: 3px;
    }
    .platen-doc h2 {
      font-family: var(--font-geist), ui-sans-serif, sans-serif;
      font-size: 1.16em;
      font-weight: 600;
      letter-spacing: -0.015em;
      margin: 1.55em 0 0.45em 0;
      padding-bottom: 0.22em;
      border-bottom: 1px dashed #CBC8C0;
    }
    .platen-doc h3 {
      font-family: var(--font-geist-mono), ui-monospace, monospace;
      font-size: 0.96em;
      font-weight: 600;
      margin: 1.2em 0 0.3em 0;
    }
    .platen-doc pre {
      background: #F5F4F0;
      border: 1px solid #D5D3CB;
      padding-top: 2.05em;
    }
    .platen-doc pre[data-language]::before {
      top: 0;
      left: 0;
      right: 0;
      padding: 0.28em 0.85em;
      background: #EAE8E1;
      border-bottom: 1px solid #D5D3CB;
      color: #4A4842;
    }
  `,
  cv: `
    .platen-doc {
      font-family: var(--font-geist), ui-sans-serif, system-ui, sans-serif;
      font-size: 10.6px;
      line-height: 1.46;
      color: #1A1A19;
    }
    .platen-doc h1 {
      font-size: 2.2em;
      font-weight: 700;
      letter-spacing: -0.032em;
      line-height: 1.06;
      margin: 0 0 0.2em 0;
    }
    .platen-doc h1 + p {
      font-family: var(--font-geist-mono), ui-monospace, monospace;
      font-size: 0.9em;
      color: #5E5C56;
      margin-bottom: 0.72em;
    }
    .platen-doc hr {
      margin: 0.65em 0 0.92em 0;
      border-top-color: #161615;
    }
    .platen-doc h2 {
      font-size: 0.86em;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.085em;
      color: #161615;
      margin: 1.15em 0 0.45em 0;
      padding-bottom: 0.2em;
      border-bottom: 1px solid #DCDAD3;
    }
    .platen-doc h3 {
      font-size: 1.04em;
      font-weight: 600;
      margin: 0.7em 0 0.22em 0;
    }
    .platen-doc ul {
      margin-bottom: 0.55em;
    }
    .platen-doc li {
      margin-bottom: 0.2em;
    }
    .platen-doc p {
      margin-bottom: 0.48em;
    }
    .platen-doc table {
      margin: 0.65em 0;
    }
  `,
};

export function getThemeStylesheet(theme: TypesetThemeId): string {
  return `${BASE_PRINT_RULES}\n${THEME_STYLES[theme] ?? THEME_STYLES.swiss}`;
}
