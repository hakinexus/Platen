'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronUp, Printer, SlidersHorizontal, Check } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  MARGIN_PRESETS,
  TYPESET_THEMES,
  type HeaderFooterConfig,
  type MarginPresetId,
  type PaperSizeId,
  type TypesetThemeId,
} from '@/lib/pdf/themes/types';

interface ThemeDockProps {
  theme: TypesetThemeId;
  onThemeChange: (t: TypesetThemeId) => void;
  paperSize: PaperSizeId;
  onPaperSizeChange: (p: PaperSizeId) => void;
  marginPreset: MarginPresetId;
  onMarginPresetChange: (m: MarginPresetId) => void;
  headerFooter: HeaderFooterConfig;
  onHeaderFooterChange: (patch: Partial<HeaderFooterConfig>) => void;
  onExport: () => void;
  exporting?: boolean;
}

const MARGIN_LIST: MarginPresetId[] = ['tight', 'normal', 'generous'];

export function ThemeDock({
  theme,
  onThemeChange,
  paperSize,
  onPaperSizeChange,
  marginPreset,
  onMarginPresetChange,
  headerFooter,
  onHeaderFooterChange,
  onExport,
  exporting = false,
}: ThemeDockProps) {
  const [openMenu, setOpenMenu] = useState<'theme' | 'margin' | 'hf' | null>(null);
  const dockRef = useRef<HTMLDivElement>(null);

  const activeTheme =
    TYPESET_THEMES.find((t) => t.id === theme) ?? TYPESET_THEMES[0];
  const activeMargin = MARGIN_PRESETS[marginPreset];

  useEffect(() => {
    if (!openMenu) return;
    const onPointerDown = (e: PointerEvent) => {
      if (dockRef.current && !dockRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [openMenu]);

  return (
    <div
      ref={dockRef}
      className="relative z-30 flex h-[56px] w-full shrink-0 items-center justify-between gap-2 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 sm:px-5"
    >
      {/* Left controls: strictly single-row scrollable on narrow phones */}
      <div className="no-scrollbar flex min-w-0 items-center gap-1.5 overflow-x-auto sm:gap-3 sm:overflow-visible">
        {/* Theme Selector */}
        <div className="relative flex shrink-0 items-center gap-2">
          <span className="hidden text-[12px] text-[var(--text-muted)] md:inline">
            Theme
          </span>
          <button
            type="button"
            onClick={() => setOpenMenu((m) => (m === 'theme' ? null : 'theme'))}
            aria-expanded={openMenu === 'theme'}
            aria-label={`Typeset theme: ${activeTheme.label}`}
            className="flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2.5 text-[12px] font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] sm:gap-2 sm:text-[12.5px]"
          >
            <span>{activeTheme.label}</span>
            <ChevronUp className="h-3.5 w-3.5 text-[var(--text-muted)]" />
          </button>

          <AnimatePresence>
            {openMenu === 'theme' && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
                role="menu"
                aria-label="Choose typeset theme"
                className="fixed bottom-[calc(64px+env(safe-area-inset-bottom))] left-3 right-3 z-50 rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-1.5 shadow-2xl sm:absolute sm:bottom-[calc(100%+8px)] sm:left-0 sm:right-auto sm:w-[264px]"
              >
                {TYPESET_THEMES.map((item) => {
                  const selected = item.id === theme;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="menuitemradio"
                      aria-checked={selected}
                      onClick={() => {
                        onThemeChange(item.id);
                        setOpenMenu(null);
                      }}
                      className={`flex w-full items-start justify-between gap-2 rounded-[6px] px-2.5 py-2 text-left transition-colors ${
                        selected
                          ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <div>
                        <div className="text-[12.5px] font-medium text-[var(--text-primary)]">
                          {item.label}
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)]">
                          {item.subtitle}
                        </div>
                      </div>
                      {selected && (
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-vermilion)]" />
                      )}
                    </button>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <span
          aria-hidden="true"
          className="hidden h-4 w-[1px] shrink-0 bg-[var(--border-hairline)] sm:inline-block"
        />

        {/* Paper Size Segmented Switch */}
        <div
          role="group"
          aria-label="Paper size"
          className="flex shrink-0 items-center rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-[2px]"
        >
          {(['a4', 'letter'] as PaperSizeId[]).map((size) => {
            const active = paperSize === size;
            return (
              <button
                key={size}
                type="button"
                aria-pressed={active}
                onClick={() => onPaperSizeChange(size)}
                className={`h-[26px] shrink-0 whitespace-nowrap rounded-[4px] px-2 text-[11.5px] font-medium transition-colors sm:px-2.5 sm:text-[12px] ${
                  active
                    ? 'border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {size === 'a4' ? 'A4' : 'Letter'}
              </button>
            );
          })}
        </div>

        <span
          aria-hidden="true"
          className="hidden h-4 w-[1px] shrink-0 bg-[var(--border-hairline)] md:inline-block"
        />

        {/* Margins Selector */}
        <div className="relative flex shrink-0 items-center gap-2">
          <span className="hidden text-[12px] text-[var(--text-muted)] lg:inline">
            Margins
          </span>
          <button
            type="button"
            onClick={() => setOpenMenu((m) => (m === 'margin' ? null : 'margin'))}
            aria-expanded={openMenu === 'margin'}
            aria-label={`Margins: ${activeMargin.label}`}
            className="flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2 text-[12px] font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] sm:gap-1.5 sm:px-2.5 sm:text-[12.5px]"
          >
            <span>{activeMargin.label}</span>
            <ChevronUp className="h-3.5 w-3.5 text-[var(--text-muted)]" />
          </button>

          <AnimatePresence>
            {openMenu === 'margin' && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                transition={{ duration: 0.14 }}
                role="menu"
                aria-label="Choose page margins"
                className="fixed bottom-[calc(64px+env(safe-area-inset-bottom))] left-3 right-3 z-50 rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-1.5 shadow-2xl sm:absolute sm:bottom-[calc(100%+8px)] sm:left-0 sm:right-auto sm:w-[208px]"
              >
                {MARGIN_LIST.map((mId) => {
                  const preset = MARGIN_PRESETS[mId];
                  const selected = mId === marginPreset;
                  return (
                    <button
                      key={mId}
                      type="button"
                      role="menuitemradio"
                      aria-checked={selected}
                      onClick={() => {
                        onMarginPresetChange(mId);
                        setOpenMenu(null);
                      }}
                      className={`flex w-full items-center justify-between gap-2 rounded-[6px] px-2.5 py-2 text-left text-[12.5px] transition-colors ${
                        selected
                          ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                          : 'hover:bg-[var(--bg-surface)]'
                      }`}
                    >
                      <span className="flex items-center gap-1.5 font-medium text-[var(--text-primary)]">
                        <span>{preset.label}</span>
                        {selected && (
                          <Check className="h-3.5 w-3.5 shrink-0 text-[var(--accent-vermilion)]" />
                        )}
                      </span>
                      <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                        {preset.leftMm} mm
                      </span>
                    </button>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Header & Footer Popover */}
        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => setOpenMenu((m) => (m === 'hf' ? null : 'hf'))}
            aria-expanded={openMenu === 'hf'}
            aria-label="Header and footer settings"
            title="Running header & footer"
            className={`flex h-8 w-8 items-center justify-center rounded-[6px] border transition-colors ${
              openMenu === 'hf'
                ? 'border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
          </button>

          <AnimatePresence>
            {openMenu === 'hf' && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                transition={{ duration: 0.14 }}
                role="dialog"
                aria-label="Header and footer options"
                className="fixed bottom-[calc(64px+env(safe-area-inset-bottom))] left-3 right-3 z-50 rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-3.5 shadow-2xl sm:absolute sm:bottom-[calc(100%+8px)] sm:left-0 sm:right-auto sm:w-[228px] sm:p-3"
              >
                <div className="mb-2.5 text-[11.5px] font-medium text-[var(--text-muted)]">
                  Page chrome
                </div>
                <div className="space-y-2.5">
                  <label className="flex cursor-pointer items-center justify-between text-[12.5px] text-[var(--text-primary)]">
                    <span>Page numbers</span>
                    <input
                      type="checkbox"
                      checked={headerFooter.showPageNumbers}
                      onChange={(e) =>
                        onHeaderFooterChange({ showPageNumbers: e.target.checked })
                      }
                      className="h-4 w-4 accent-[var(--accent-vermilion)]"
                    />
                  </label>
                  <label className="flex cursor-pointer items-center justify-between text-[12.5px] text-[var(--text-primary)]">
                    <span>Running header</span>
                    <input
                      type="checkbox"
                      checked={headerFooter.showRunningHeader}
                      onChange={(e) =>
                        onHeaderFooterChange({ showRunningHeader: e.target.checked })
                      }
                      className="h-4 w-4 accent-[var(--accent-vermilion)]"
                    />
                  </label>
                  <label className="flex cursor-pointer items-center justify-between text-[12.5px] text-[var(--text-primary)]">
                    <span>Export date</span>
                    <input
                      type="checkbox"
                      checked={headerFooter.showExportDate}
                      onChange={(e) =>
                        onHeaderFooterChange({ showExportDate: e.target.checked })
                      }
                      className="h-4 w-4 accent-[var(--accent-vermilion)]"
                    />
                  </label>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Primary Action: Export PDF */}
      <button
        type="button"
        onClick={onExport}
        disabled={exporting}
        className="flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[6px] bg-[var(--text-primary)] px-3 text-[12px] font-semibold text-[var(--bg-canvas)] transition-opacity hover:opacity-90 disabled:opacity-60 sm:gap-2 sm:px-4 sm:text-[12.5px]"
      >
        <Printer className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">
          {exporting ? 'Preparing…' : 'Export PDF'}
        </span>
        <span className="sm:hidden">{exporting ? '…' : 'Export'}</span>
        <kbd className="hidden rounded-[3px] border border-current/20 px-1 py-0.5 font-mono text-[10px] leading-none opacity-75 sm:inline">
          ⌘E
        </kbd>
      </button>
    </div>
  );
}
