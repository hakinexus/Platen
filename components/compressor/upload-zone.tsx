'use client';

import { Upload, FileText } from 'lucide-react';

interface UploadZoneProps {
  onBrowse: () => void;
  onLoadSample: () => void;
  loadingSample?: boolean;
}

export function UploadZone({
  onBrowse,
  onLoadSample,
  loadingSample = false,
}: UploadZoneProps) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-5 py-14 sm:py-20">
      <button
        type="button"
        onClick={onBrowse}
        aria-label="Choose PDF files to compress"
        className="group relative flex w-full max-w-[640px] cursor-pointer flex-col items-center justify-center rounded-[10px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-6 py-16 text-center transition-colors duration-150 hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] sm:px-14 sm:py-24"
      >
        {/* Architectural registration crop marks at each corner */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -left-[5px] -top-[7px] font-mono text-[13px] leading-none text-[var(--text-muted)] transition-colors group-hover:text-[var(--accent-vermilion)]"
        >
          +
        </span>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-[5px] -top-[7px] font-mono text-[13px] leading-none text-[var(--text-muted)] transition-colors group-hover:text-[var(--accent-vermilion)]"
        >
          +
        </span>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-[7px] -left-[5px] font-mono text-[13px] leading-none text-[var(--text-muted)] transition-colors group-hover:text-[var(--accent-vermilion)]"
        >
          +
        </span>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-[7px] -right-[5px] font-mono text-[13px] leading-none text-[var(--text-muted)] transition-colors group-hover:text-[var(--accent-vermilion)]"
        >
          +
        </span>

        <span className="mb-5 flex h-11 w-11 items-center justify-center rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] transition-colors group-hover:border-[var(--accent-vermilion)] group-hover:text-[var(--accent-vermilion)]">
          <Upload className="h-[18px] w-[18px]" />
        </span>

        <h1 className="text-[24px] font-semibold tracking-[-0.025em] text-[var(--text-primary)] sm:text-[28px]">
          Compress PDF
        </h1>

        <p className="mt-2.5 max-w-[38ch] text-[14px] leading-[1.55] text-[var(--text-secondary)]">
          Shrink heavy documents while keeping text sharp. Runs entirely in your
          browser.
        </p>

        <span className="mt-6 inline-flex h-9 items-center rounded-[6px] bg-[var(--text-primary)] px-4 text-[12.5px] font-semibold text-[var(--bg-canvas)] transition-opacity group-hover:opacity-90">
          Select PDF files
        </span>

        <span className="mt-4 font-mono text-[11px] text-[var(--text-muted)]">
          ⌘O to browse · Drop single or multiple PDFs · Files never leave your device
        </span>
      </button>

      <div className="mt-5 flex items-center gap-2 text-[12px] text-[var(--text-muted)]">
        <span>No PDF handy?</span>
        <button
          type="button"
          onClick={onLoadSample}
          disabled={loadingSample}
          className="inline-flex items-center gap-1.5 font-medium text-[var(--text-secondary)] underline underline-offset-4 transition-colors hover:text-[var(--text-primary)] disabled:opacity-50"
        >
          <FileText className="h-3 w-3" />
          <span>{loadingSample ? 'Generating specimen…' : 'Try sample PDF'}</span>
        </button>
      </div>
    </div>
  );
}
