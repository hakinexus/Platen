import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatBytes,
  calculateSavingsPercent,
  formatDelta,
  countWords,
  estimateReadingTime,
  sanitizeFilename,
} from './utils';

test('formatBytes renders exact human-readable tabular units', () => {
  assert.equal(formatBytes(0), '0 B');
  assert.equal(formatBytes(512), '512 B');
  assert.equal(formatBytes(2048), '2.0 KB');
  assert.equal(formatBytes(14.82 * 1024 * 1024), '14.82 MB');
});

test('calculateSavingsPercent and formatDelta guard against inflation', () => {
  assert.equal(calculateSavingsPercent(1000, 250), 75);
  assert.equal(formatDelta(1000, 250), '-75.0%');
  assert.equal(calculateSavingsPercent(1000, 1000), 0);
  assert.equal(calculateSavingsPercent(1000, 1200), 0);
  assert.equal(formatDelta(1000, 1200), '0.0%');
});

test('countWords ignores frontmatter, code blocks, and math blocks', () => {
  const md = `---
title: Test Doc
---

# Heading One

Hello **world** with \`inline\` code and $x^2$.

\`\`\`ts
const ignored = 123;
\`\`\`

$$E = mc^2$$
`;
  assert.equal(countWords(md), 7);
  assert.equal(estimateReadingTime(7), '1 min read');
  assert.equal(estimateReadingTime(0), '0 min read');
});

test('sanitizeFilename normalizes unsafe characters and extensions', () => {
  assert.equal(sanitizeFilename('My Notes/Draft?.md'), 'My-Notes-Draft-.md');
  assert.equal(sanitizeFilename('  '), 'untitled.md');
  assert.equal(sanitizeFilename('report', '.pdf'), 'report.pdf');
});
