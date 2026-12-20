'use client';

let cachedPdfJs: Promise<typeof import('pdfjs-dist')> | null = null;

/**
 * Lazy-loads pdfjs-dist once per session and resolves its worker safely
 * via Next.js/Webpack asset bundling (with fallback to /pdf.worker.min.mjs).
 */
export async function loadPdfJs(): Promise<typeof import('pdfjs-dist')> {
  if (!cachedPdfJs) {
    cachedPdfJs = (async () => {
      const pdfjs = await import('pdfjs-dist');
      try {
        pdfjs.GlobalWorkerOptions.workerSrc = new URL(
          'pdfjs-dist/build/pdf.worker.min.mjs',
          import.meta.url
        ).toString();
      } catch {
        pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
      }
      return pdfjs;
    })();
  }
  return cachedPdfJs;
}
