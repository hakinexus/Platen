'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  MoveHorizontal,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist';
import {
  loadPdfJs,
  safeCancelRenderTask,
  safeDestroyPdf,
} from '@/lib/compress/pdfjs-loader';
import { formatBytes, formatDelta } from '@/lib/utils';

interface SplitLoupeProps {
  originalBytes: Uint8Array;
  compressedBytes?: Uint8Array;
  originalSize: number;
  finalSize?: number;
  isAlreadyOptimal?: boolean;
  pageCount: number;
  imagesOptimized?: number;
  processing?: boolean;
}

export function SplitLoupe({
  originalBytes,
  compressedBytes,
  originalSize,
  finalSize,
  isAlreadyOptimal = false,
  pageCount,
  imagesOptimized = 0,
  processing = false,
}: SplitLoupeProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const originalCanvasRef = useRef<HTMLCanvasElement>(null);
  const compressedCanvasRef = useRef<HTMLCanvasElement>(null);
  const origDocRef = useRef<{
    key: Uint8Array;
    doc: PDFDocumentProxy;
    destroy?: () => unknown;
  } | null>(null);
  const compDocRef = useRef<{
    key: Uint8Array;
    doc: PDFDocumentProxy;
    destroy?: () => unknown;
  } | null>(null);
  const origTaskRef = useRef<RenderTask | null>(null);
  const compTaskRef = useRef<RenderTask | null>(null);

  const [splitPct, setSplitPct] = useState(50);
  const [dragging, setDragging] = useState(false);
  const [pageNumber, setPageNumber] = useState(1);
  const [zoom2x, setZoom2x] = useState(false);
  const [rendering, setRendering] = useState(false);
  const [hasRendered, setHasRendered] = useState(false);
  const [renderError, setRenderError] = useState(false);

  const safePageCount = Math.max(1, pageCount);
  const displayPage = Math.min(pageNumber, safePageCount);

  useEffect(() => {
    setPageNumber(1);
    setRenderError(false);
  }, [originalBytes]);

  useEffect(() => {
    const origTask = origTaskRef;
    const compTask = compTaskRef;
    const origDoc = origDocRef;
    const compDoc = compDocRef;
    return () => {
      safeCancelRenderTask(origTask.current);
      safeCancelRenderTask(compTask.current);
      const origEntry = origDoc.current;
      const compEntry = compDoc.current;
      safeDestroyPdf(origEntry?.destroy ? origEntry : origEntry?.doc);
      if (compEntry && compEntry.doc !== origEntry?.doc) {
        safeDestroyPdf(compEntry.destroy ? compEntry : compEntry.doc);
      }
      origDoc.current = null;
      compDoc.current = null;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    const getDoc = async (
      bytes: Uint8Array,
      cacheRef: React.RefObject<{
        key: Uint8Array;
        doc: PDFDocumentProxy;
        destroy?: () => unknown;
      } | null>
    ): Promise<PDFDocumentProxy> => {
      if (cacheRef.current && cacheRef.current.key === bytes) {
        return cacheRef.current.doc;
      }
      if (cacheRef.current) {
        safeDestroyPdf(cacheRef.current.destroy ? cacheRef.current : cacheRef.current.doc);
        cacheRef.current = null;
      }
      const pdfjs = await loadPdfJs();
      const loadingTask = pdfjs.getDocument({ data: new Uint8Array(bytes) });
      const doc = await loadingTask.promise;
      const destroyFn =
        typeof loadingTask.destroy === 'function'
          ? () => loadingTask.destroy()
          : undefined;
      if (cancelled) {
        safeDestroyPdf(destroyFn ? { destroy: destroyFn } : doc);
        throw new Error('cancelled');
      }
      cacheRef.current = { key: bytes, doc, destroy: destroyFn };
      return doc;
    };

    const renderPageToCanvas = async (
      doc: PDFDocumentProxy,
      canvas: HTMLCanvasElement,
      taskRef: React.RefObject<RenderTask | null>
    ) => {
      safeCancelRenderTask(taskRef.current);
      const clampedPage = Math.min(Math.max(1, displayPage), doc.numPages);
      const page = await doc.getPage(clampedPage);

      const baseViewport = page.getViewport({ scale: 1 });
      const targetCssWidth = Math.min(720, Math.max(360, baseViewport.width * 1.25));
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const scale = (targetCssWidth / baseViewport.width) * dpr * (zoom2x ? 1.5 : 1);
      const viewport = page.getViewport({ scale });

      // Render into offscreen buffer first so visible pixels swap atomically with zero flash
      const buffer = document.createElement('canvas');
      buffer.width = Math.round(viewport.width);
      buffer.height = Math.round(viewport.height);
      const bCtx = buffer.getContext('2d');
      if (!bCtx) return;

      bCtx.fillStyle = '#FFFFFF';
      bCtx.fillRect(0, 0, buffer.width, buffer.height);

      const task = page.render({ canvasContext: bCtx, viewport, canvas: buffer });
      taskRef.current = task;
      await task.promise;
      if (cancelled) return;

      canvas.width = buffer.width;
      canvas.height = buffer.height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(buffer, 0, 0);
      }
    };

    const renderBoth = async () => {
      const origCanvas = originalCanvasRef.current;
      const compCanvas = compressedCanvasRef.current;
      if (!origCanvas || !compCanvas) return;

      setRendering(true);
      setRenderError(false);

      try {
        const origDoc = await getDoc(originalBytes, origDocRef);
        await renderPageToCanvas(origDoc, origCanvas, origTaskRef);
        if (cancelled) return;

        const rightBytes = compressedBytes || originalBytes;
        const compDoc =
          rightBytes === originalBytes
            ? origDoc
            : await getDoc(rightBytes, compDocRef);
        await renderPageToCanvas(compDoc, compCanvas, compTaskRef);
        if (!cancelled) setHasRendered(true);
      } catch (err) {
        const name = err instanceof Error ? err.name : '';
        const msg = err instanceof Error ? err.message : '';
        if (!cancelled && name !== 'RenderingCancelledException' && msg !== 'cancelled') {
          setRenderError(true);
        }
      } finally {
        if (!cancelled) setRendering(false);
      }
    };

    void renderBoth();
    return () => {
      cancelled = true;
      safeCancelRenderTask(origTaskRef.current);
      safeCancelRenderTask(compTaskRef.current);
    };
  }, [originalBytes, compressedBytes, displayPage, zoom2x]);

  const updateFromClientX = useCallback((clientX: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSplitPct(Math.min(96, Math.max(4, pct)));
  }, []);

  const effectiveFinal = typeof finalSize === 'number' ? finalSize : originalSize;
  const deltaText = formatDelta(originalSize, effectiveFinal);

  return (
    <div className="flex flex-col items-center gap-3.5">
      {/* Quiet utility strip above loupe */}
      <div className="flex w-full max-w-[660px] items-center justify-between px-0.5 text-[11.5px] text-[var(--text-secondary)]">
        <span className="font-mono">
          {processing
            ? 'Applying pressure…'
            : imagesOptimized > 0
              ? `${imagesOptimized} ${imagesOptimized === 1 ? 'image' : 'images'} optimized · vector text kept`
              : 'Drag divider to inspect sharpness'}
        </span>

        <button
          type="button"
          onClick={() => setZoom2x((v) => !v)}
          aria-pressed={zoom2x}
          aria-label={zoom2x ? 'Switch to 1x view' : 'Magnify sheet to 2x'}
          className="inline-flex h-7 items-center gap-1 rounded-[5px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 font-mono text-[11px] font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
        >
          {zoom2x ? (
            <>
              <ZoomOut className="h-3.5 w-3.5" />
              <span>1× Fit</span>
            </>
          ) : (
            <>
              <ZoomIn className="h-3.5 w-3.5" />
              <span>2× Inspect</span>
            </>
          )}
        </button>
      </div>

      {/* Interactive Before / After paper comparison frame */}
      <div className="w-full max-w-[660px] overflow-auto rounded-[2px]">
        <div
          ref={containerRef}
          data-testid="split-loupe"
          onPointerDown={(e) => {
            if (zoom2x) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            updateFromClientX(e.clientX);
            setDragging(true);
          }}
          onPointerMove={(e) => {
            if (!zoom2x && dragging) updateFromClientX(e.clientX);
          }}
          onPointerUp={(e) => {
            if (!zoom2x && dragging) {
              try {
                e.currentTarget.releasePointerCapture(e.pointerId);
              } catch {
                // ignore if already released
              }
              setDragging(false);
            }
          }}
          onPointerCancel={() => setDragging(false)}
          className={`relative select-none overflow-hidden rounded-[2px] border border-[var(--border-hairline)] bg-white ${
            hasRendered ? '' : 'min-h-[240px]'
          }`}
          style={{
            width: zoom2x ? '155%' : '100%',
            boxShadow: 'var(--paper-shadow)',
            touchAction: zoom2x ? 'pan-x pan-y' : 'none',
            cursor: zoom2x ? 'default' : 'ew-resize',
          }}
        >
          {/* Right (bottom layer): Compressed PDF */}
          <canvas
            ref={compressedCanvasRef}
            className="block h-auto w-full"
            aria-label="Compressed PDF page preview"
          />

          {/* Left (clipped top layer): Original PDF */}
          <div
            className="absolute inset-0 overflow-hidden"
            style={{
              clipPath: `inset(0 ${100 - splitPct}% 0 0)`,
            }}
          >
            <canvas
              ref={originalCanvasRef}
              className="block h-auto w-full"
              aria-label="Original PDF page preview"
            />
          </div>

          {/* Corner labels */}
          <div className="pointer-events-none absolute left-3 top-3 rounded-[4px] bg-black/75 px-2 py-1 font-mono text-[10px] font-medium tracking-[0.04em] text-[#F4F4F0] backdrop-blur-sm sm:text-[10.5px]">
            ORIGINAL · {formatBytes(originalSize)}
          </div>
          <div className="pointer-events-none absolute right-3 top-3 rounded-[4px] bg-black/75 px-2 py-1 font-mono text-[10px] font-medium tracking-[0.04em] text-[#F4F4F0] backdrop-blur-sm sm:text-[10.5px]">
            {processing
              ? 'PRESSING…'
              : `COMPRESSED · ${formatBytes(effectiveFinal)}`}
          </div>

          {/* Vertical 1px Vermilion divider handle */}
          <div
            role="slider"
            aria-label="Compare original and compressed PDF"
            aria-valuemin={4}
            aria-valuemax={96}
            aria-valuenow={Math.round(splitPct)}
            tabIndex={0}
            onPointerDown={(e) => {
              e.stopPropagation();
              e.currentTarget.setPointerCapture(e.pointerId);
              updateFromClientX(e.clientX);
              setDragging(true);
            }}
            onPointerMove={(e) => {
              if (dragging) {
                e.stopPropagation();
                updateFromClientX(e.clientX);
              }
            }}
            onPointerUp={(e) => {
              if (dragging) {
                e.stopPropagation();
                try {
                  e.currentTarget.releasePointerCapture(e.pointerId);
                } catch {
                  // ignore if already released
                }
                setDragging(false);
              }
            }}
            onPointerCancel={() => setDragging(false)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowLeft') {
                e.preventDefault();
                setSplitPct((p) => Math.max(4, p - 4));
              }
              if (e.key === 'ArrowRight') {
                e.preventDefault();
                setSplitPct((p) => Math.min(96, p + 4));
              }
              if (e.key === 'Home') {
                e.preventDefault();
                setSplitPct(4);
              }
              if (e.key === 'End') {
                e.preventDefault();
                setSplitPct(96);
              }
            }}
            className="absolute inset-y-0 z-20 w-[1px] bg-[var(--accent-vermilion)]"
            style={{ left: `${splitPct}%` }}
          >
            {/* Wide touch target so dragging stays effortless during 2× pan inspection */}
            <span
              className="absolute inset-y-0 left-1/2 w-10 -translate-x-1/2 cursor-ew-resize"
              style={{ touchAction: 'none' }}
            />
            <span className="pointer-events-none absolute left-1/2 top-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--accent-vermilion)] bg-[var(--bg-elevated)] text-[var(--accent-vermilion)] shadow-lg sm:h-8 sm:w-8">
              <MoveHorizontal className="h-3.5 w-3.5" />
            </span>
          </div>

          {(rendering || renderError) && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/8">
              <span className="rounded-[6px] border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-1.5 font-mono text-[11px] text-[var(--text-primary)] shadow-md">
                {renderError ? 'Preview unavailable for this PDF' : 'Rendering sheet…'}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Size delta summary & page stepper */}
      <div className="flex w-full max-w-[660px] flex-wrap items-center justify-between gap-3 px-0.5">
        <div className="flex items-center gap-2 font-mono text-[13px] tabular-nums">
          <span className="text-[var(--text-secondary)]">
            {formatBytes(originalSize)}
          </span>
          <ArrowRight className="h-3.5 w-3.5 text-[var(--text-muted)]" />
          <span className="font-semibold text-[var(--text-primary)]">
            {processing ? 'Pressing…' : formatBytes(effectiveFinal)}
          </span>
          {!processing && (
            <span
              className={`ml-1 font-semibold ${
                isAlreadyOptimal
                  ? 'text-[var(--text-secondary)]'
                  : 'text-[var(--status-success)]'
              }`}
            >
              {isAlreadyOptimal ? '(0% saved · optimal)' : `(${deltaText})`}
            </span>
          )}
        </div>

        {safePageCount > 1 && (
          <div className="flex items-center gap-1 font-mono text-[11.5px] text-[var(--text-secondary)] tabular-nums">
            <button
              type="button"
              disabled={displayPage <= 1}
              onClick={() => setPageNumber((p) => Math.max(1, Math.min(p, safePageCount) - 1))}
              aria-label="Previous page"
              className="flex h-7 w-7 items-center justify-center rounded-[5px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <span className="min-w-[52px] text-center">
              {displayPage} / {safePageCount}
            </span>
            <button
              type="button"
              disabled={displayPage >= safePageCount}
              onClick={() => setPageNumber((p) => Math.min(safePageCount, p + 1))}
              aria-label="Next page"
              className="flex h-7 w-7 items-center justify-center rounded-[5px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] disabled:opacity-40"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
