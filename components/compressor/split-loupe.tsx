'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ArrowRight, MoveHorizontal } from 'lucide-react';
import { formatBytes, formatDelta } from '@/lib/utils';

interface SplitLoupeProps {
  originalBytes: Uint8Array;
  compressedBytes?: Uint8Array;
  originalSize: number;
  finalSize?: number;
  isAlreadyOptimal?: boolean;
  pageCount: number;
  processing?: boolean;
}

export function SplitLoupe({
  originalBytes,
  compressedBytes,
  originalSize,
  finalSize,
  isAlreadyOptimal = false,
  pageCount,
  processing = false,
}: SplitLoupeProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const originalCanvasRef = useRef<HTMLCanvasElement>(null);
  const compressedCanvasRef = useRef<HTMLCanvasElement>(null);
  const [splitPct, setSplitPct] = useState(50);
  const [dragging, setDragging] = useState(false);
  const [pageNumber, setPageNumber] = useState(1);
  const [rendering, setRendering] = useState(false);
  const [renderError, setRenderError] = useState(false);

  const safePageCount = Math.max(1, pageCount);

  useEffect(() => {
    setPageNumber(1);
  }, [originalBytes]);

  useEffect(() => {
    let cancelled = false;

    const renderBoth = async () => {
      const origCanvas = originalCanvasRef.current;
      const compCanvas = compressedCanvasRef.current;
      if (!origCanvas || !compCanvas) return;

      setRendering(true);
      setRenderError(false);

      try {
        const pdfjs = await import('pdfjs-dist');
        pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

        const drawToCanvas = async (bytes: Uint8Array, canvas: HTMLCanvasElement) => {
          const task = pdfjs.getDocument({ data: new Uint8Array(bytes) });
          const pdf = await task.promise;
          const clampedPage = Math.min(Math.max(1, pageNumber), pdf.numPages);
          const page = await pdf.getPage(clampedPage);

          const baseViewport = page.getViewport({ scale: 1 });
          const targetCssWidth = Math.min(720, Math.max(360, baseViewport.width * 1.25));
          const dpr = Math.min(2, window.devicePixelRatio || 1);
          const scale = (targetCssWidth / baseViewport.width) * dpr;
          const viewport = page.getViewport({ scale });

          canvas.width = Math.round(viewport.width);
          canvas.height = Math.round(viewport.height);
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            await page.render({ canvasContext: ctx, viewport, canvas }).promise;
          }
          await pdf.destroy();
        };

        await drawToCanvas(originalBytes, origCanvas);
        if (cancelled) return;

        const rightBytes = compressedBytes || originalBytes;
        await drawToCanvas(rightBytes, compCanvas);
      } catch {
        if (!cancelled) setRenderError(true);
      } finally {
        if (!cancelled) setRendering(false);
      }
    };

    void renderBoth();
    return () => {
      cancelled = true;
    };
  }, [originalBytes, compressedBytes, pageNumber]);

  const updateFromClientX = useCallback((clientX: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSplitPct(Math.min(96, Math.max(4, pct)));
  }, []);

  useEffect(() => {
    if (!dragging) return;
    document.body.style.cursor = 'ew-resize';
    document.body.style.userSelect = 'none';
    const onMove = (e: PointerEvent) => updateFromClientX(e.clientX);
    const onUp = () => setDragging(false);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [dragging, updateFromClientX]);

  const effectiveFinal = typeof finalSize === 'number' ? finalSize : originalSize;
  const deltaText = formatDelta(originalSize, effectiveFinal);

  return (
    <div className="flex flex-col items-center gap-4">
      {/* Interactive Before / After paper comparison frame */}
      <div
        ref={containerRef}
        data-testid="split-loupe"
        onPointerDown={(e) => {
          updateFromClientX(e.clientX);
          setDragging(true);
        }}
        className="relative w-full max-w-[660px] select-none overflow-hidden rounded-[2px] border border-[var(--border-hairline)] bg-white"
        style={{
          boxShadow: 'var(--paper-shadow)',
          touchAction: 'none',
          cursor: 'ew-resize',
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

        {/* Quiet corner labels */}
        <div className="pointer-events-none absolute left-3 top-3 rounded-[4px] bg-black/72 px-2 py-1 font-mono text-[10.5px] font-medium tracking-[0.04em] text-[#F4F4F0] backdrop-blur-sm">
          ORIGINAL · {formatBytes(originalSize)}
        </div>
        <div className="pointer-events-none absolute right-3 top-3 rounded-[4px] bg-black/72 px-2 py-1 font-mono text-[10.5px] font-medium tracking-[0.04em] text-[#F4F4F0] backdrop-blur-sm">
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
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft') setSplitPct((p) => Math.max(4, p - 4));
            if (e.key === 'ArrowRight') setSplitPct((p) => Math.min(96, p + 4));
          }}
          className="absolute inset-y-0 z-20 w-[1px] bg-[var(--accent-vermilion)]"
          style={{ left: `${splitPct}%` }}
        >
          <span className="absolute left-1/2 top-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--accent-vermilion)] bg-[var(--bg-elevated)] text-[var(--accent-vermilion)] shadow-lg">
            <MoveHorizontal className="h-3.5 w-3.5" />
          </span>
        </div>

        {(rendering || renderError) && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/10">
            <span className="rounded-[6px] border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-1.5 font-mono text-[11px] text-[var(--text-primary)]">
              {renderError ? 'Preview unavailable for this PDF' : 'Rendering sheet…'}
            </span>
          </div>
        )}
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
              disabled={pageNumber <= 1}
              onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
              aria-label="Previous page"
              className="flex h-7 w-7 items-center justify-center rounded-[5px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <span className="min-w-[52px] text-center">
              {pageNumber} / {safePageCount}
            </span>
            <button
              type="button"
              disabled={pageNumber >= safePageCount}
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
