'use client';

let cachedPdfJs: Promise<typeof import('pdfjs-dist')> | null = null;

/**
 * Lazy-loads pdfjs-dist once per session and resolves its worker safely
 * via Next.js/Webpack asset bundling (with fallback to /pdf.worker.min.mjs).
 */
export async function loadPdfJs(): Promise<typeof import('pdfjs-dist')> {
  if (typeof window === 'undefined') {
    throw new Error('pdfjs-dist can only be loaded in the browser.');
  }
  if (!cachedPdfJs) {
    cachedPdfJs = (async () => {
      try {
        const pdfjs = await import('pdfjs-dist');
        pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
        return pdfjs;
      } catch (err) {
        cachedPdfJs = null;
        throw err;
      }
    })();
  }
  return cachedPdfJs;
}

/**
 * Safely tears down a pdf.js PDFDocumentProxy or PDFDocumentLoadingTask
 * across pdfjs-dist v4/v5/v6 where `.destroy()` may reside on the task
 * rather than the document proxy itself.
 */
export function safeDestroyPdf(target: unknown): void {
  if (!target || typeof target !== 'object') return;
  const obj = target as {
    destroy?: () => unknown;
    cleanup?: () => unknown;
  };
  try {
    if (typeof obj.destroy === 'function') {
      void Promise.resolve(obj.destroy()).catch(() => {});
    } else if (typeof obj.cleanup === 'function') {
      void Promise.resolve(obj.cleanup()).catch(() => {});
    }
  } catch {
    // Ignore teardown errors during unmount/cancellation
  }
}

export function safeCancelRenderTask(task: unknown): void {
  if (!task || typeof task !== 'object') return;
  const obj = task as { cancel?: () => void };
  try {
    if (typeof obj.cancel === 'function') {
      obj.cancel();
    }
  } catch {
    // Ignore cancellation errors
  }
}
