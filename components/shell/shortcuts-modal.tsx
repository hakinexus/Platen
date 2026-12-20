'use client';

import { useEffect } from 'react';
import { X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { usePlatenStore } from '@/store/use-platen-store';

const SHORTCUTS = [
  { keys: ['⌘', 'K'], label: 'Open command palette' },
  { keys: ['⌘', 'E'], label: 'Export Markdown as PDF' },
  { keys: ['⌘', 'O'], label: 'Open local .md or .pdf file' },
  { keys: ['⌘', '\\'], label: 'Toggle editor / full preview' },
  { keys: ['⇧', '⌥', 'T'], label: 'Switch Obsidian / Cotton theme' },
  { keys: ['?'], label: 'Open this shortcuts sheet' },
];

export function ShortcutsModal() {
  const open = usePlatenStore((s) => s.shortcutsOpen);
  const setOpen = usePlatenStore((s) => s.setShortcutsOpen);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, setOpen]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 px-4 backdrop-blur-[2px]"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 4 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            role="dialog"
            aria-label="Keyboard shortcuts"
            className="w-full max-w-[380px] rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-5 shadow-2xl"
          >
            <div className="mb-4 flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
              <h2 className="text-[14px] font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
                Keyboard shortcuts
              </h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close keyboard shortcuts"
                className="flex h-7 w-7 items-center justify-center rounded-[6px] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <ul className="divide-y divide-[var(--border-hairline)]">
              {SHORTCUTS.map((item) => (
                <li
                  key={item.label}
                  className="flex items-center justify-between py-2.5 text-[13px]"
                >
                  <span className="text-[var(--text-secondary)]">{item.label}</span>
                  <span className="flex items-center gap-1">
                    {item.keys.map((k) => (
                      <kbd key={k} className="platen-kbd">
                        {k}
                      </kbd>
                    ))}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-3.5 text-[11px] text-[var(--text-muted)]">
              Use Ctrl instead of ⌘ on Windows and Linux.
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
