export interface SampleDocument {
  id: string;
  label: string;
  filename: string;
  theme: 'swiss' | 'manuscript' | 'academic' | 'technical' | 'cv';
  content: string;
}

export const DEFAULT_MARKDOWN = `---
title: Architecture Notes — Local Print Systems
author: Platen Press
date: December 2026
---

# Architecture Notes

A deterministic typesetting pipeline converts plain Markdown directly into **vector-crisp PDF sheets** with selectable glyphs, true optical margins, and zero browser-side rasterization.

> [!NOTE]
> Everything renders locally inside your browser tab. No documents, fonts, or telemetry ever leave this machine.

## 1. Typographic Proportion

Print legibility depends on a balanced relationship between line length, vertical rhythm, and negative space. When sizing body prose to a measure of $60\\text{–}72$ characters, the reader's eye tracks cleanly from line end to line start.

The modular scale governing our default Swiss sheet obeys:

$$s_n = s_0 \\cdot r^n, \\qquad r = 1.250, \\quad s_0 = 9.5\\,\\mathrm{pt}$$

For continuous compression of raster assets embedded inside vector PDFs, the effective downsampling ratio is bounded by:

$$\\eta = \\min\\!\\left(1,\\; \\frac{\\mathrm{DPI}_{\\text{target}}}{\\mathrm{DPI}_{\\text{source}}}\\right)^2$$

## 2. Format Comparison

| Stage | Representation | Text Selectable | Typical Output |
| :--- | :--- | :--- | :--- |
| Parse | Remark AST (GFM + Math) | Yes | Structured nodes |
| Highlight | Highlight.js tokens | Yes | Vector spans |
| Paginate | CSS Paged Media boxes | Yes | Discrete A4 / Letter |
| Export | Native vector print stream | Yes | Crisp archival PDF |

## 3. Core Pipeline Interface

\`\`\`ts
export interface PressOptions {
  theme: 'swiss' | 'manuscript' | 'academic' | 'technical' | 'cv';
  paper: 'a4' | 'letter';
  margin: 'tight' | 'normal' | 'generous';
  showPageNumbers: boolean;
}

export function typesetDocument(markdown: string, options: PressOptions): string {
  const tokens = compileMarkdown(markdown);
  return wrapWithPagedMedia(tokens, options);
}
\`\`\`

## 4. Print Checklist

- [x] Real vector typography with full text selection and search
- [x] Orphan and widow control across heading transitions
- [x] Hairline table rules with tabular numeric alignment
- [ ] Optional archival cover page exported with running headers

---

*Set in Platen — Typeset and compress. Nothing else.*
`;

export const SAMPLE_DOCUMENTS: SampleDocument[] = [
  {
    id: 'architecture-notes',
    label: 'Architecture Notes (Swiss)',
    filename: 'architecture-notes.md',
    theme: 'swiss',
    content: DEFAULT_MARKDOWN,
  },
  {
    id: 'literary-essay',
    label: 'On White Space (Manuscript)',
    filename: 'on-white-space.md',
    theme: 'manuscript',
    content: `---
title: On White Space & Quiet Tools
---

# On White Space and Quiet Tools

Most software treats an empty margin as an unsolved problem. Every corner invites another banner, badge, or suggestion vying for peripheral attention. Archival bookmaking begins from the opposite assumption: *the margin is the instrument*.

> A page is not a container to be stuffed. It is a calibrated surface where black ink and open paper hold each other in tension.

## The Discipline of Subtraction

In letterpress workshops, spacing material—**furniture**, leads, and quads—occupies far more weight in the chase than the metal type itself. Without measured emptiness between lines, words fuse into grey noise and the eye tires before the second paragraph.

Digital utilities deserve that same quiet restraint. When a reader opens a tool to typeset a note or reduce the weight of a PDF, the interface should step back until only the work remains.

### Three Principles for Local Craft

1. **Zero friction at first paint.** The document should be readable within half a second, free of pop-ups or account gates.
2. **Faithful geometry.** Margins seen on screen ought to match the physical sheet emerging from a printer or archive viewer.
3. **Respect for permanence.** Files saved today must stay searchable, selectable, and crisp ten years from now.

---

### Postscript

If a paragraph feels cramped, do not shrink the font. Remove a sentence—or widen the margin.
`,
  },
  {
    id: 'technical-rfc',
    label: 'Worker Compression RFC (Technical)',
    filename: 'rfc-014-pdf-compression.md',
    theme: 'technical',
    content: `# RFC 014: Client-Side PDF Stream Compression

**Status:** Accepted · **Scope:** Browser compression engine · **Owner:** Core Press

> [!IMPORTANT]
> Text streams, TrueType subsets, vector paths, and hyperlinks must remain untouched when **Preserve vector text** is enabled.

## Summary

This document defines the strategy for shrinking multi-megabyte PDF files locally inside a user's browser without routing document bytes through remote infrastructure.

## Profile Matrix

| Profile | Target DPI | Image Quality | Object Streams | Metadata |
| :--- | :---: | :---: | :---: | :--- |
| Lossless | Source | 100% | Compressed | Stripped |
| Balanced | 150 DPI | 72% | Compressed | Stripped |
| Aggressive | 72 DPI | 48% | Compressed | Stripped |
| Custom | 72–300 | 40–95% | Compressed | Configurable |

## Flow Diagram

\`\`\`mermaid
flowchart LR
  A[Input PDF] --> B[Parse XObjects]
  B --> C{Raster Image?}
  C -- Yes --> D[Downsample Canvas]
  C -- No --> E[Preserve Vector]
  D --> F[Rebuild Object Streams]
  E --> F
  F --> G{Smaller?}
  G -- Yes --> H[Output Compressed]
  G -- No --> I[Return Original]
\`\`\`

## Honest Optimization Guard

\`\`\`ts
export function resolveOptimalOutput(original: Uint8Array, candidate: Uint8Array) {
  if (candidate.byteLength >= original.byteLength) {
    return { bytes: original, isOptimal: true, savedBytes: 0 };
  }
  return {
    bytes: candidate,
    isOptimal: false,
    savedBytes: original.byteLength - candidate.byteLength,
  };
}
\`\`\`

> [!TIP]
> Scanned documents consisting solely of full-page JPEG strips benefit most from **Aggressive (72 DPI)** or **Grayscale** mode.
`,
  },
  {
    id: 'minimal-cv',
    label: 'Minimal Resume (Minimal CV)',
    filename: 'elena-hart-cv.md',
    theme: 'cv',
    content: `# Elena Hart

Zurich, Switzerland · elena.hart@example.org · github.com/elenahart

---

## Experience

### Principal Systems Engineer — Helvetia Type Foundry *(2023 – Present)*
- Architected a browser-native OpenType variable font subsetter reducing editorial bundle payloads by **64%**.
- Designed deterministic pagination and CSS Paged Media pipelines rendering 10,000+ monthly press proofs.
- Led a 4-person tooling group shipping zero-telemetry desktop and web utilities.

### Senior Frontend Engineer — Atelier Nord *(2020 – 2023)*
- Built real-time collaborative CAD annotation overlays running at steady 60fps across desktop and tablet displays.
- Standardized design tokens, hairline grid systems, and keyboard-first command workflows across 6 products.

### Software Engineer — Pressroom Digital *(2017 – 2020)*
- Implemented PDF stream inspection, font embedding diagnostics, and automated preflight verification checks.

## Education

### M.Sc. Computer Science — ETH Zurich *(2015 – 2017)*
Thesis on constraint-based paragraph line breaking and optical margin alignment.

## Selected Skills

| Domain | Technologies |
| :--- | :--- |
| Languages | TypeScript, Rust, WebAssembly, Python, SQL |
| Document Systems | PDF internals, OpenType, CSS Paged Media, KaTeX, LaTeX |
| Interface Craft | React, Next.js, CodeMirror 6, Canvas 2D, Accessibility |
`,
  },
];
