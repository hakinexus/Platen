import test from 'node:test';
import assert from 'node:assert/strict';
import { compileMarkdown } from './pipeline';

test('compileMarkdown renders headings, GFM tables, and task lists', async () => {
  const md = `# Title

| A | B |
| :- | :- |
| 1 | 2 |

- [x] Done task
- [ ] Open task
`;
  const result = await compileMarkdown(md);
  assert.equal(result.title, 'Title');
  assert.match(result.html, /<h1>Title<\/h1>/);
  assert.match(result.html, /<table>/);
  assert.match(result.html, /type="checkbox"/);
  assert.equal(result.hasMermaid, false);
});

test('compileMarkdown transforms GitHub alert callouts and KaTeX math', async () => {
  const md = `> [!NOTE]
> Local only.

$$E = mc^2$$
`;
  const result = await compileMarkdown(md);
  assert.match(result.html, /platen-callout-note/);
  assert.match(result.html, /katex/);
});

test('compileMarkdown isolates mermaid diagrams and blocks raw script tags', async () => {
  const md = `\`\`\`mermaid
graph LR
  A --> B
\`\`\`

<script>alert("xss")</script>
`;
  const result = await compileMarkdown(md);
  assert.equal(result.hasMermaid, true);
  assert.match(result.html, /data-mermaid-source/);
  assert.doesNotMatch(result.html, /<script>/i);
});

test('compileMarkdown extracts frontmatter title and strips YAML block', async () => {
  const md = `---
title: Archival Essay
author: Platen
---

Body copy here.
`;
  const result = await compileMarkdown(md);
  assert.equal(result.title, 'Archival Essay');
  assert.equal(result.meta.author, 'Platen');
  assert.doesNotMatch(result.html, /Archival Essay/);
});
