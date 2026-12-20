'use client';

import { getThemeStylesheet } from './themes';
import {
  MARGIN_PRESETS,
  PAPER_SIZES,
  type HeaderFooterConfig,
  type MarginPresetId,
  type PaperSizeId,
  type TypesetThemeId,
} from './themes/types';

export interface ExportPdfOptions {
  html: string;
  title: string;
  filename: string;
  theme: TypesetThemeId;
  paper: PaperSizeId;
  margin: MarginPresetId;
  headerFooter: HeaderFooterConfig;
}

function escapeCssString(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\r?\n/g, ' ')
    .replace(/<\//g, '<\\/');
}

function escapeHtmlAttr(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function getFormattedDate(): string {
  return new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function buildFontVariablesCss(): string {
  if (typeof window === 'undefined') return '';
  const rootStyle = getComputedStyle(document.documentElement);
  const bodyStyle = getComputedStyle(document.body);
  const geist =
    rootStyle.getPropertyValue('--font-geist').trim() ||
    bodyStyle.getPropertyValue('--font-geist').trim();
  const geistMono =
    rootStyle.getPropertyValue('--font-geist-mono').trim() ||
    bodyStyle.getPropertyValue('--font-geist-mono').trim();
  const newsreader =
    rootStyle.getPropertyValue('--font-newsreader').trim() ||
    bodyStyle.getPropertyValue('--font-newsreader').trim();
  const instrumentSerif =
    rootStyle.getPropertyValue('--font-instrument-serif').trim() ||
    bodyStyle.getPropertyValue('--font-instrument-serif').trim();

  return `
    :root {
      --font-geist: ${geist || '"Geist", ui-sans-serif, system-ui, sans-serif'};
      --font-geist-mono: ${geistMono || '"Geist Mono", ui-monospace, monospace'};
      --font-newsreader: ${newsreader || '"Newsreader", Georgia, serif'};
      --font-instrument-serif: ${instrumentSerif || '"Instrument Serif", Georgia, serif'};
    }
  `;
}

export function exportMarkdownToPdf(options: ExportPdfOptions): Promise<void> {
  return new Promise((resolve) => {
    const paper = PAPER_SIZES[options.paper];
    const margin = MARGIN_PRESETS[options.margin];
    const dateStr = getFormattedDate();
    const safeTitle = escapeCssString(options.title || options.filename);
    const themeCss = getThemeStylesheet(options.theme);

    const topLeftContent = options.headerFooter.showRunningHeader
      ? `"${safeTitle}"`
      : 'none';
    const bottomLeftContent = options.headerFooter.showExportDate
      ? `"${escapeCssString(dateStr)}"`
      : 'none';
    const bottomRightContent = options.headerFooter.showPageNumbers
      ? `counter(page) " / " counter(pages)`
      : 'none';

    const pageCss = `
      @page {
        size: ${paper.cssSize};
        margin: ${margin.topMm}mm ${margin.rightMm}mm ${margin.bottomMm}mm ${margin.leftMm}mm;
        @top-left {
          content: ${topLeftContent};
          font-family: var(--font-geist-mono), ui-monospace, monospace;
          font-size: 8.5px;
          color: #8E8B83;
          letter-spacing: 0.02em;
          vertical-align: bottom;
          padding-bottom: 6mm;
        }
        @bottom-left {
          content: ${bottomLeftContent};
          font-family: var(--font-geist-mono), ui-monospace, monospace;
          font-size: 8.5px;
          color: #8E8B83;
          vertical-align: top;
          padding-top: 6mm;
        }
        @bottom-right {
          content: ${bottomRightContent};
          font-family: var(--font-geist-mono), ui-monospace, monospace;
          font-size: 8.5px;
          font-variant-numeric: tabular-nums;
          color: #6E6C66;
          vertical-align: top;
          padding-top: 6mm;
        }
      }
      @page :first {
        @top-left {
          content: none;
        }
      }
    `;

    // Clone stylesheet links from parent document so KaTeX + next/font @font-face rules carry over
    const headAssets = Array.from(
      document.querySelectorAll('link[rel="stylesheet"], style')
    )
      .map((el) => {
        if (el.tagName === 'LINK') {
          const href = (el as HTMLLinkElement).href;
          return href ? `<link rel="stylesheet" href="${escapeHtmlAttr(href)}" />` : '';
        }
        const cssText = (el.textContent || '').replace(/<\/style/gi, '<\\/style');
        // Skip dark mode body grain override inside print frame
        if (cssText.includes('.platen-grain') && cssText.length < 300) return '';
        return `<style>${cssText}</style>`;
      })
      .join('\n');

    const safeHtmlTitle = options.filename
      .replace(/\.(md|markdown)$/i, '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

    const printHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${safeHtmlTitle}</title>
  ${headAssets}
  <style>
    ${buildFontVariablesCss()}
    ${pageCss}
    html, body {
      color-scheme: light !important;
      margin: 0 !important;
      padding: 0 !important;
      background: #FFFFFF !important;
      color: #161615 !important;
      overflow: visible !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    .platen-doc {
      width: 100%;
      background: #FFFFFF !important;
    }
    @media screen {
      body { padding: 12mm; }
    }
  </style>
  <style>${themeCss}</style>
</head>
<body>
  <article class="platen-doc">${options.html}</article>
</body>
</html>`;

    const existing = document.getElementById('platen-print-frame');
    if (existing) existing.remove();

    const iframe = document.createElement('iframe');
    iframe.id = 'platen-print-frame';
    iframe.setAttribute('aria-hidden', 'true');
    iframe.style.position = 'fixed';
    iframe.style.left = '-9999px';
    iframe.style.top = '0';
    iframe.style.width = '1px';
    iframe.style.height = '1px';
    iframe.style.border = '0';
    iframe.style.opacity = '0';
    iframe.style.pointerEvents = 'none';

    document.body.appendChild(iframe);

    const doc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!doc || !iframe.contentWindow) {
      iframe.remove();
      resolve();
      return;
    }

    doc.open();
    doc.write(printHtml);
    doc.close();

    let printed = false;
    let fallbackTimer: ReturnType<typeof setTimeout> | null = null;
    let cleanupTimer: ReturnType<typeof setTimeout> | null = null;

    const cleanup = () => {
      if (fallbackTimer) clearTimeout(fallbackTimer);
      if (cleanupTimer) clearTimeout(cleanupTimer);
      iframe.remove();
    };

    const triggerPrint = async () => {
      if (printed) return;
      printed = true;
      if (fallbackTimer) clearTimeout(fallbackTimer);
      try {
        const fontsReady = iframe.contentDocument?.fonts?.ready;
        if (fontsReady) {
          await Promise.race([
            fontsReady,
            new Promise((r) => setTimeout(r, 2500)),
          ]);
        }
      } catch {
        // Ignore font wait failure
      }
      await new Promise((r) => setTimeout(r, 120));
      try {
        iframe.contentWindow?.addEventListener('afterprint', cleanup, { once: true });
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch {
        // Browser may block print in headless environments
      } finally {
        // Keep iframe mounted long enough for async Save-as-PDF dialogs
        cleanupTimer = setTimeout(cleanup, 60_000);
        resolve();
      }
    };

    iframe.onload = () => {
      void triggerPrint();
    };

    // Fallback in case onload fires synchronously with doc.write
    fallbackTimer = setTimeout(() => {
      if (!printed && document.getElementById('platen-print-frame') === iframe) {
        void triggerPrint();
      }
    }, 650);
  });
}
