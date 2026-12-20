'use client';

import { motion, AnimatePresence } from 'motion/react';

interface DropOverlayProps {
  visible: boolean;
  label: string;
  hint?: string;
}

export function DropOverlay({ visible, label, hint }: DropOverlayProps) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-5 sm:p-8"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--bg-canvas) 82%, transparent)',
            backdropFilter: 'blur(6px)',
          }}
        >
          <div className="relative flex h-full w-full flex-col items-center justify-center rounded-[10px] border border-dashed border-[var(--accent-vermilion)] bg-[var(--accent-soft)]">
            {/* Registration crop marks at each corner */}
            <span
              aria-hidden="true"
              className="absolute -left-[6px] -top-[6px] font-mono text-[14px] leading-none text-[var(--accent-vermilion)]"
            >
              +
            </span>
            <span
              aria-hidden="true"
              className="absolute -right-[6px] -top-[6px] font-mono text-[14px] leading-none text-[var(--accent-vermilion)]"
            >
              +
            </span>
            <span
              aria-hidden="true"
              className="absolute -bottom-[6px] -left-[6px] font-mono text-[14px] leading-none text-[var(--accent-vermilion)]"
            >
              +
            </span>
            <span
              aria-hidden="true"
              className="absolute -bottom-[6px] -right-[6px] font-mono text-[14px] leading-none text-[var(--accent-vermilion)]"
            >
              +
            </span>

            <p className="text-[18px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
              {label}
            </p>
            {hint && (
              <p className="mt-1.5 font-mono text-[12px] text-[var(--text-secondary)]">
                {hint}
              </p>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
