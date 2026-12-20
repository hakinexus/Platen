'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Moon, Sun, ShieldCheck } from 'lucide-react';
import { usePlatenStore } from '@/store/use-platen-store';

export function PlatenLogoMark() {
  return (
    <span
      aria-hidden="true"
      className="relative inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center"
    >
      <span className="absolute top-[1px] left-[1px] h-[11px] w-[11px] rounded-[1.5px] border border-[var(--text-muted)]" />
      <span className="absolute right-[1px] bottom-[1px] h-[11px] w-[11px] rounded-[1.5px] border border-[var(--text-primary)] bg-[var(--bg-surface)]" />
    </span>
  );
}

const NAV_ITEMS = [
  { href: '/', label: 'MD → PDF' },
  { href: '/compress', label: 'Compress' },
] as const;

export function Header() {
  const pathname = usePathname();
  const uiTheme = usePlatenStore((s) => s.uiTheme);
  const toggleUiTheme = usePlatenStore((s) => s.toggleUiTheme);
  const setCommandOpen = usePlatenStore((s) => s.setCommandOpen);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!privacyOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setPrivacyOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPrivacyOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [privacyOpen]);

  return (
    <header
      className="sticky top-0 z-40 flex h-[52px] w-full items-center justify-between border-b border-[var(--border-hairline)] px-3 sm:px-5"
      style={{
        backgroundColor: 'var(--bg-header)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
      }}
    >
      {/* Left: Brand mark + lowercase wordmark */}
      <Link
        href="/"
        className="flex shrink-0 items-center gap-2 whitespace-nowrap text-[15px] font-bold tracking-[-0.03em] text-[var(--text-primary)] transition-opacity hover:opacity-85"
        aria-label="Platen home"
      >
        <PlatenLogoMark />
        <span>platen</span>
      </Link>

      {/* Center: Compact segmented route switcher with gliding pill */}
      <nav
        aria-label="Primary tools"
        className="flex items-center rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-[3px]"
      >
        {NAV_ITEMS.map((item) => {
          const currentPath = pathname ?? '';
          const isActive =
            item.href === '/'
              ? currentPath === '/'
              : currentPath.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? 'page' : undefined}
              className={`relative shrink-0 whitespace-nowrap rounded-[4px] px-2.5 py-1 text-[12px] font-medium transition-colors duration-150 sm:px-3.5 ${
                isActive
                  ? 'text-[var(--text-primary)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="platen-route-pill"
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute inset-0 rounded-[4px] border border-[var(--border-hairline)] bg-[var(--bg-elevated)]"
                />
              )}
              <span className="relative z-10">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Right: Quiet utilities only */}
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        {/* Local privacy indicator */}
        <div className="relative" ref={popoverRef}>
          <button
            type="button"
            onClick={() => setPrivacyOpen((v) => !v)}
            aria-expanded={privacyOpen}
            aria-label="Local processing privacy details"
            className="flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[6px] px-2.5 text-[12px] font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] sm:h-8 sm:px-2"
          >
            <span
              aria-hidden="true"
              className="h-[6px] w-[6px] rounded-full bg-[var(--status-success)]"
            />
            <span className="hidden sm:inline">Local</span>
          </button>

          <AnimatePresence>
            {privacyOpen && (
              <motion.div
                initial={{ opacity: 0, y: 4, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 3, scale: 0.98 }}
                transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
                role="dialog"
                aria-label="Local privacy guarantee"
                className="fixed right-3 top-[60px] z-50 w-[min(272px,calc(100vw-24px))] rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-3.5 shadow-xl sm:absolute sm:right-0 sm:top-[calc(100%+8px)] sm:w-[264px]"
              >
                <div className="mb-2 flex items-center gap-2 text-[12.5px] font-semibold text-[var(--text-primary)]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[var(--status-success)]" />
                  <span>Processed locally</span>
                </div>
                <div className="space-y-1.5 text-[12px] leading-[1.5] text-[var(--text-secondary)]">
                  <p>Zero uploads — files never leave your browser memory.</p>
                  <p>Zero cookies, accounts, ads, or analytics scripts.</p>
                  <p>Documents stay private even when offline.</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Command Palette trigger */}
        <button
          type="button"
          onClick={() => setCommandOpen(true)}
          aria-label="Open command palette"
          className="hidden h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 font-mono text-[11px] font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] sm:inline-flex"
        >
          <span>⌘K</span>
        </button>

        {/* Dark / Light mode toggle */}
        <button
          type="button"
          onClick={toggleUiTheme}
          aria-label={
            uiTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
          }
          title={
            uiTheme === 'dark'
              ? 'Archival Cotton (Light) · Shift+Alt+T'
              : 'Drafting Obsidian (Dark) · Shift+Alt+T'
          }
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] border border-transparent text-[var(--text-secondary)] transition-colors hover:border-[var(--border-hairline)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] sm:h-8 sm:w-8"
        >
          {uiTheme === 'dark' ? (
            <Sun className="h-[15px] w-[15px]" />
          ) : (
            <Moon className="h-[15px] w-[15px]" />
          )}
        </button>
      </div>
    </header>
  );
}
