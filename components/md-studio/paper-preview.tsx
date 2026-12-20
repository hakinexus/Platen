'use client';

import {
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  forwardRef,
} from 'react';
import { Minus, Plus, Columns2, Maximize2, Minimize2 } from 'lucide-react';
import { compileMarkdown } from '@/lib/markdown/pipeline';
import { getThemeStylesheet } from '@/lib/pdf/themes';
import {
  MARGIN_PRESETS,
  PAPER_SIZES,
  type HeaderFooterConfig,
  type MarginPresetId,
  type PaperSizeId,
  type TypesetThemeId,
} from '@/lib/pdf/themes/types';
import type { ZoomPreset } from '@/store/use-platen-store';

export interface PaperPreviewHandle {
  getPrintableData: () => { html: string; title: string };
}

interface PaperPreviewProps {
  markdown: string;
  filename: string;
  theme: TypesetThemeId;
  paperSize: PaperSizeId;
  marginPreset: MarginPresetId;
  headerFooter: HeaderFooterConfig;
  zoom: ZoomPreset;
  onZoomChange: (z: ZoomPreset) => void;
  spreadMode: boolean;
  onSpreadModeChange: (s: boolean) => void;
  previewOnly: boolean;
  onTogglePreviewOnly: () => void;
  scrollRatio?: number;
}

const ZOOM_STEPS: ZoomPreset[] = ['75', '100', '125'];

function formatDateStamp(): string {
  return new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

/**
 * Splits compiled HTML into discrete paper pages by measuring top-level blocks
 * inside an offscreen exact-millimeter container, enforcing orphan/widow rules
 * (headings never dangle at the bottom of a sheet).
 */
function paginateMeasuredNodes(
  container: HTMLElement,
  contentHeightPx: number
): string[] {
  const children = Array.from(container.children) as HTMLElement[];
  if (children.length === 0) return [''];

  const heights = children.map((el) => {
    const rect = el.getBoundingClientRect();
    const style = window.getComputedStyle(el);
    const mt = parseFloat(style.marginTop) || 0;
    const mb = parseFloat(style.marginBottom) || 0;
    return {
      el,
      height: rect.height,
      marginTop: mt,
      marginBottom: mb,
      isHeading: /^H[1-4]$/.test(el.tagName),
    };
  });

  const pages: string[][] = [];
  let current: string[] = [];
  let used = 0;

  const flush = () => {
    if (current.length > 0) {
      pages.push(current);
      current = [];
      used = 0;
    }
  };

  for (let i = 0; i < heights.length; i++) {
    const item = heights[i];
    const effectiveMt = current.length === 0 ? 0 : item.marginTop;
    const needed = effectiveMt + item.height;

    // Keep-with-next rule for headings: check if heading + next block fit together
    if (item.isHeading && i + 1 < heights.length && current.length > 0) {
      const next = heights[i + 1];
      const combined = needed + item.marginBottom + next.height;
      if (used + combined > contentHeightPx && next.height < contentHeightPx * 0.65) {
        flush();
      }
    }

    if (current.length > 0 && used + needed > contentHeightPx) {
      flush();
    }

    current.push(item.el.outerHTML);
    used += (current.length === 1 ? 0 : item.marginTop) + item.height + item.marginBottom * 0.5;
  }

  flush();
  return pages.length > 0 ? pages : [''];
}

export const PaperPreview = forwardRef<PaperPreviewHandle, PaperPreviewProps>(
  function PaperPreview(
    {
      markdown,
      filename,
      theme,
      paperSize,
      marginPreset,
      headerFooter,
      zoom,
      onZoomChange,
      spreadMode,
      onSpreadModeChange,
      previewOnly,
      onTogglePreviewOnly,
      scrollRatio,
    },
    ref
  ) {
    const viewportRef = useRef<HTMLDivElement>(null);
    const measureRef = useRef<HTMLDivElement>(null);
    const [compiledHtml, setCompiledHtml] = useState('');
    const [docTitle, setDocTitle] = useState(filename);
    const [pages, setPages] = useState<string[]>(['']);
    const [activePage, setActivePage] = useState(1);
    const [viewportWidth, setViewportWidth] = useState(640);
    const [dateStamp] = useState(() => formatDateStamp());
    const lastRenderedHtmlRef = useRef('');

    const paper = PAPER_SIZES[paperSize];
    const margin = MARGIN_PRESETS[marginPreset];
    const themeCss = useMemo(() => getThemeStylesheet(theme), [theme]);

    const contentWidthPx = paper.widthPx - margin.leftPx - margin.rightPx;
    const contentHeightPx = paper.heightPx - margin.topPx - margin.bottomPx - 8;

    useImperativeHandle(ref, () => ({
      getPrintableData: () => ({
        html: lastRenderedHtmlRef.current || compiledHtml,
        title: docTitle || filename,
      }),
    }));

    // Track viewport width for crisp "Fit" zoom scaling
    useEffect(() => {
      const el = viewportRef.current;
      if (!el) return;
      const update = () => setViewportWidth(el.clientWidth || 640);
      update();
      const ro = new ResizeObserver(update);
      ro.observe(el);
      return () => ro.disconnect();
    }, []);

    // Compile Markdown (and dynamically render Mermaid SVGs if present)
    useEffect(() => {
      let cancelled = false;
      const timer = setTimeout(async () => {
        try {
          const result = await compileMarkdown(markdown);
          if (cancelled) return;
          let finalHtml = result.html;
          setDocTitle(result.title || filename.replace(/\.(md|markdown)$/i, ''));

          if (result.hasMermaid && typeof window !== 'undefined') {
            try {
              const mermaidModule = await import('mermaid');
              const mermaid = mermaidModule.default;
              mermaid.initialize({
                startOnLoad: false,
                theme: 'neutral',
                securityLevel: 'strict',
                fontFamily: 'inherit',
              });

              const wrapper = document.createElement('div');
              wrapper.innerHTML = finalHtml;
              const nodes = wrapper.querySelectorAll<HTMLElement>('.platen-mermaid');
              let idx = 0;
              for (const node of Array.from(nodes)) {
                const source = node.getAttribute('data-mermaid-source') || '';
                if (!source) continue;
                try {
                  const id = `platen-mmd-${Date.now()}-${idx++}`;
                  const { svg } = await mermaid.render(id, source);
                  node.innerHTML = svg;
                } catch {
                  // Keep fallback pre block cleanly if diagram syntax is incomplete while typing
                }
              }
              finalHtml = wrapper.innerHTML;
            } catch {
              // Ignore mermaid failure gracefully
            }
          }

          if (cancelled) return;
          lastRenderedHtmlRef.current = finalHtml;
          setCompiledHtml(finalHtml);
        } catch {
          // Preserve last good render if incomplete input fails
        }
      }, 90);

      return () => {
        cancelled = true;
        clearTimeout(timer);
      };
    }, [markdown, filename]);

    // Measure & paginate into discrete physical sheets
    useEffect(() => {
      const container = measureRef.current;
      if (!container) return;

      let raf = 0;
      const runPagination = () => {
        const nextPages = paginateMeasuredNodes(container, contentHeightPx);
        setPages(nextPages);
        setActivePage((p) => Math.min(Math.max(1, p), nextPages.length));
      };

      raf = requestAnimationFrame(runPagination);
      const fontsReady = document.fonts?.ready;
      if (fontsReady) {
        fontsReady.then(() => {
          raf = requestAnimationFrame(runPagination);
        });
      }

      return () => cancelAnimationFrame(raf);
    }, [compiledHtml, theme, paperSize, marginPreset, contentHeightPx]);

    // Optional subtle scroll sync from editor
    useEffect(() => {
      if (scrollRatio === undefined || !viewportRef.current) return;
      const el = viewportRef.current;
      const max = el.scrollHeight - el.clientHeight;
      if (max > 20) {
        el.scrollTo({ top: scrollRatio * max, behavior: 'auto' });
      }
    }, [scrollRatio]);

    // Track current visible page on scroll
    const handleScroll = () => {
      const el = viewportRef.current;
      if (!el || pages.length <= 1) return;
      const max = el.scrollHeight - el.clientHeight;
      if (max <= 0) {
        setActivePage(1);
        return;
      }
      const ratio = el.scrollTop / max;
      const next = Math.min(pages.length, Math.max(1, Math.round(ratio * (pages.length - 1)) + 1));
      setActivePage(next);
    };

    const computedScale = useMemo(() => {
      if (zoom !== 'fit') return Number(zoom) / 100;
      const horizontalPadding = spreadMode && pages.length > 1 ? 80 : 48;
      const targetWidth =
        spreadMode && pages.length > 1
          ? paper.widthPx * 2 + 24
          : paper.widthPx;
      const available = Math.max(260, viewportWidth - horizontalPadding);
      return Math.min(1, Number((available / targetWidth).toFixed(3)));
    }, [zoom, viewportWidth, paper.widthPx, spreadMode, pages.length]);

    const stepZoom = (dir: -1 | 1) => {
      const currentIdx =
        zoom === 'fit'
          ? 1
          : Math.max(0, ZOOM_STEPS.indexOf(zoom));
      const nextIdx = Math.min(ZOOM_STEPS.length - 1, Math.max(0, currentIdx + dir));
      onZoomChange(ZOOM_STEPS[nextIdx]);
    };

    const cleanTitle = docTitle.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"');

    return (
      <div className="flex h-full min-h-0 flex-col bg-[var(--bg-canvas)]">
        {/* Dynamic theme stylesheet scoped exclusively to preview paper & offscreen measurer */}
        <style dangerouslySetInnerHTML={{ __html: themeCss }} />

        {/* Preview toolbar */}
        <div className="flex h-[42px] shrink-0 items-center justify-between gap-2 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4">
          <div className="flex items-center gap-2 font-mono text-[11px] text-[var(--text-secondary)] tabular-nums">
            <span>
              Page {activePage} of {pages.length}
            </span>
            <span aria-hidden="true" className="hidden text-[var(--text-muted)] sm:inline">
              ·
            </span>
            <span className="hidden text-[var(--text-muted)] sm:inline">
              {paper.label} ({paper.widthMm}×{paper.heightMm} mm)
            </span>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => stepZoom(-1)}
              aria-label="Zoom out"
              className="flex h-7 w-7 items-center justify-center rounded-[5px] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onZoomChange(zoom === 'fit' ? '100' : 'fit')}
              title="Toggle Fit / 100%"
              className="h-7 min-w-[46px] rounded-[5px] px-1.5 font-mono text-[11px] font-medium text-[var(--text-secondary)] tabular-nums transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            >
              {zoom === 'fit' ? 'Fit' : `${zoom}%`}
            </button>
            <button
              type="button"
              onClick={() => stepZoom(1)}
              aria-label="Zoom in"
              className="flex h-7 w-7 items-center justify-center rounded-[5px] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>

            <span
              aria-hidden="true"
              className="mx-1 hidden h-3.5 w-[1px] bg-[var(--border-hairline)] xl:inline-block"
            />

            <button
              type="button"
              onClick={() => onSpreadModeChange(!spreadMode)}
              aria-pressed={spreadMode}
              aria-label="Toggle two-page spread view"
              title="Spread view"
              className={`hidden h-7 w-7 items-center justify-center rounded-[5px] transition-colors xl:flex ${
                spreadMode
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-hairline)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Columns2 className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={onTogglePreviewOnly}
              aria-pressed={previewOnly}
              aria-label={previewOnly ? 'Show split editor' : 'Expand full preview'}
              title={previewOnly ? 'Show editor (⌘\\)' : 'Full preview (⌘\\)'}
              className="hidden h-7 w-7 items-center justify-center rounded-[5px] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] md:flex"
            >
              {previewOnly ? (
                <Minimize2 className="h-3.5 w-3.5" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>

        {/* Paginated Paper Desk */}
        <div
          ref={viewportRef}
          onScroll={handleScroll}
          data-testid="paper-preview-viewport"
          className="platen-scroll relative min-h-0 flex-1 overflow-auto px-4 py-6 sm:px-6 sm:py-8"
        >
          {/* Offscreen exact-mm measurement sandbox */}
          <div
            aria-hidden="true"
            style={{
              position: 'fixed',
              left: '-99999px',
              top: 0,
              width: `${contentWidthPx}px`,
              visibility: 'hidden',
              pointerEvents: 'none',
            }}
          >
            <div
              ref={measureRef}
              className="platen-doc"
              dangerouslySetInnerHTML={{ __html: compiledHtml }}
            />
          </div>

          <div
            className={`mx-auto flex ${
              spreadMode && pages.length > 1
                ? 'flex-row flex-wrap items-start justify-center gap-6'
                : 'flex-col items-center gap-7'
            }`}
          >
            {pages.map((pageHtml, index) => {
              const pageNumber = index + 1;
              const scaledW = Math.round(paper.widthPx * computedScale);
              const scaledH = Math.round(paper.heightPx * computedScale);

              return (
                <div
                  key={`${paperSize}-${marginPreset}-${pageNumber}`}
                  style={{ width: scaledW, height: scaledH }}
                  className="relative shrink-0"
                  data-testid="paper-sheet"
                >
                  <div
                    className="platen-paper-sheet origin-top-left"
                    style={{
                      width: paper.widthPx,
                      height: paper.heightPx,
                      transform: `scale(${computedScale})`,
                      paddingTop: margin.topPx,
                      paddingRight: margin.rightPx,
                      paddingBottom: margin.bottomPx,
                      paddingLeft: margin.leftPx,
                    }}
                  >
                    {/* Running header (suppressed on page 1 like archival books) */}
                    {headerFooter.showRunningHeader && pageNumber > 1 && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute left-0 right-0 flex items-center justify-between font-mono text-[9.5px] tracking-[0.02em] text-[#8E8B83]"
                        style={{
                          top: Math.max(18, margin.topPx * 0.45),
                          paddingLeft: margin.leftPx,
                          paddingRight: margin.rightPx,
                        }}
                      >
                        <span className="truncate">{cleanTitle}</span>
                      </div>
                    )}

                    {/* Page body */}
                    <article
                      className="platen-doc platen-paper-content"
                      style={{ width: '100%' }}
                      dangerouslySetInnerHTML={{ __html: pageHtml }}
                    />

                    {/* Running footer */}
                    {(headerFooter.showExportDate || headerFooter.showPageNumbers) && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute bottom-0 left-0 right-0 flex items-center justify-between font-mono text-[9.5px] text-[#7D7A72] tabular-nums"
                        style={{
                          height: Math.max(28, margin.bottomPx * 0.65),
                          paddingLeft: margin.leftPx,
                          paddingRight: margin.rightPx,
                        }}
                      >
                        <span>{headerFooter.showExportDate ? dateStamp : ''}</span>
                        <span>
                          {headerFooter.showPageNumbers
                            ? `${pageNumber} / ${pages.length}`
                            : ''}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }
);
