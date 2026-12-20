'use client';

import { usePlatenStore } from '@/store/use-platen-store';

export function StatusFooter() {
  const setShortcutsOpen = usePlatenStore((s) => s.setShortcutsOpen);

  return (
    <footer className="flex h-[32px] w-full shrink-0 items-center justify-center border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 font-mono text-[11px] text-[var(--text-muted)]">
      <div className="flex items-center gap-2 overflow-hidden whitespace-nowrap">
        <span className="text-[var(--text-secondary)]">platen</span>
        <span aria-hidden="true">·</span>
        <span className="hidden sm:inline">Typeset and compress</span>
        <span aria-hidden="true" className="hidden sm:inline">
          ·
        </span>
        <span>
          0 cookies · 0 ads
          <span className="hidden min-[400px]:inline"> · 0 tracking</span>
        </span>
        <span aria-hidden="true">·</span>
        <button
          type="button"
          onClick={() => setShortcutsOpen(true)}
          className="text-[var(--text-secondary)] underline-offset-2 transition-colors hover:text-[var(--text-primary)] hover:underline"
        >
          Shortcuts (?)
        </button>
      </div>
    </footer>
  );
}
