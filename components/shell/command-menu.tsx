'use client';

import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Command } from 'cmdk';
import {
  FileText,
  Minimize2,
  Printer,
  FolderOpen,
  Sun,
  Moon,
  BookOpen,
  Keyboard,
  Columns2,
  Copy,
} from 'lucide-react';
import { usePlatenStore } from '@/store/use-platen-store';
import { SAMPLE_DOCUMENTS } from '@/lib/markdown/sample';
import { MARGIN_PRESETS, TYPESET_THEMES, type MarginPresetId } from '@/lib/pdf/themes/types';

export function CommandMenu() {
  const router = useRouter();
  const pathname = usePathname();
  const open = usePlatenStore((s) => s.commandOpen);
  const setOpen = usePlatenStore((s) => s.setCommandOpen);
  const setShortcutsOpen = usePlatenStore((s) => s.setShortcutsOpen);
  const uiTheme = usePlatenStore((s) => s.uiTheme);
  const toggleUiTheme = usePlatenStore((s) => s.toggleUiTheme);
  const setTypesetTheme = usePlatenStore((s) => s.setTypesetTheme);
  const paperSize = usePlatenStore((s) => s.paperSize);
  const setPaperSize = usePlatenStore((s) => s.setPaperSize);
  const setMarginPreset = usePlatenStore((s) => s.setMarginPreset);
  const setZoom = usePlatenStore((s) => s.setZoom);
  const setMarkdown = usePlatenStore((s) => s.setMarkdown);
  const setFilename = usePlatenStore((s) => s.setFilename);
  const togglePreviewOnly = usePlatenStore((s) => s.togglePreviewOnly);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target instanceof Element ? e.target : null;
      const isEditable =
        target !== null &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          (target instanceof HTMLElement && target.isContentEditable) ||
          target.closest('.cm-editor'));

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(!usePlatenStore.getState().commandOpen);
        return;
      }

      if (pathname === '/' && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent('platen:export-pdf'));
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'o') {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent('platen:open-file'));
        return;
      }

      if (
        pathname === '/' &&
        (e.metaKey || e.ctrlKey) &&
        (e.key === '\\' || e.code === 'Backslash')
      ) {
        e.preventDefault();
        togglePreviewOnly();
        return;
      }

      if (e.shiftKey && e.altKey && e.key.toLowerCase() === 't') {
        e.preventDefault();
        toggleUiTheme();
        return;
      }

      if (!isEditable && e.key === '?' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        setShortcutsOpen(true);
      }

      if (e.key === 'Escape' && usePlatenStore.getState().commandOpen) {
        setOpen(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pathname, setOpen, setShortcutsOpen, togglePreviewOnly, toggleUiTheme]);

  const runAction = (fn: () => void) => {
    setOpen(false);
    fn();
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/55 px-4 pt-[11vh] backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      <div className="w-full max-w-[540px]" role="dialog" aria-label="Command palette">
        <Command label="Platen command menu" loop>
          <Command.Input autoFocus placeholder="Search commands, themes, margins, or samples..." />
          <Command.List className="platen-scroll">
            <Command.Empty>No matching commands.</Command.Empty>

            <Command.Group heading="Workspace">
              <Command.Item
                value="go to md pdf studio typeset"
                onSelect={() => runAction(() => router.push('/'))}
              >
                <span className="flex items-center gap-2.5">
                  <FileText className="h-4 w-4 text-[var(--text-secondary)]" />
                  <span>MD → PDF Studio</span>
                </span>
                <span className="font-mono text-[11px] text-[var(--text-muted)]">/</span>
              </Command.Item>
              <Command.Item
                value="go to compress pdf shrink"
                onSelect={() => runAction(() => router.push('/compress'))}
              >
                <span className="flex items-center gap-2.5">
                  <Minimize2 className="h-4 w-4 text-[var(--text-secondary)]" />
                  <span>Compress PDF</span>
                </span>
                <span className="font-mono text-[11px] text-[var(--text-muted)]">
                  /compress
                </span>
              </Command.Item>
              <Command.Item
                value="open local file browse markdown pdf"
                onSelect={() =>
                  runAction(() =>
                    window.dispatchEvent(new CustomEvent('platen:open-file'))
                  )
                }
              >
                <span className="flex items-center gap-2.5">
                  <FolderOpen className="h-4 w-4 text-[var(--text-secondary)]" />
                  <span>Open local file</span>
                </span>
                <span className="platen-kbd">⌘O</span>
              </Command.Item>
              {pathname === '/' && (
                <>
                  <Command.Item
                    value="export pdf print download"
                    onSelect={() =>
                      runAction(() =>
                        window.dispatchEvent(new CustomEvent('platen:export-pdf'))
                      )
                    }
                  >
                    <span className="flex items-center gap-2.5">
                      <Printer className="h-4 w-4 text-[var(--text-secondary)]" />
                      <span>Export Markdown as PDF</span>
                    </span>
                    <span className="platen-kbd">⌘E</span>
                  </Command.Item>
                  <Command.Item
                    value="copy compiled html clipboard"
                    onSelect={() =>
                      runAction(() =>
                        window.dispatchEvent(new CustomEvent('platen:copy-html'))
                      )
                    }
                  >
                    <span className="flex items-center gap-2.5">
                      <Copy className="h-4 w-4 text-[var(--text-secondary)]" />
                      <span>Copy compiled HTML</span>
                    </span>
                  </Command.Item>
                  <Command.Item
                    value="toggle focus preview split pane"
                    onSelect={() => runAction(() => togglePreviewOnly())}
                  >
                    <span className="flex items-center gap-2.5">
                      <Columns2 className="h-4 w-4 text-[var(--text-secondary)]" />
                      <span>Toggle editor / full preview</span>
                    </span>
                    <span className="platen-kbd">⌘\</span>
                  </Command.Item>
                </>
              )}
            </Command.Group>

            <Command.Group heading="Typeset Themes">
              {TYPESET_THEMES.map((t) => (
                <Command.Item
                  key={t.id}
                  value={`theme ${t.label} ${t.subtitle}`}
                  onSelect={() =>
                    runAction(() => {
                      setTypesetTheme(t.id);
                      if (pathname !== '/') router.push('/');
                    })
                  }
                >
                  <span className="flex items-center gap-2.5">
                    <span className="text-[var(--text-primary)]">{t.label}</span>
                    <span className="text-[12px] text-[var(--text-muted)]">
                      {t.subtitle}
                    </span>
                  </span>
                </Command.Item>
              ))}
            </Command.Group>

            <Command.Group heading="Page Geometry">
              <Command.Item
                value="toggle paper size a4 letter"
                onSelect={() =>
                  runAction(() => setPaperSize(paperSize === 'a4' ? 'letter' : 'a4'))
                }
              >
                <span>
                  Switch paper size to {paperSize === 'a4' ? 'US Letter' : 'A4'}
                </span>
                <span className="font-mono text-[11px] text-[var(--text-muted)]">
                  {paperSize.toUpperCase()}
                </span>
              </Command.Item>
              {(['tight', 'normal', 'generous'] as MarginPresetId[]).map((mId) => (
                <Command.Item
                  key={mId}
                  value={`margin ${MARGIN_PRESETS[mId].label}`}
                  onSelect={() => runAction(() => setMarginPreset(mId))}
                >
                  <span>Margins: {MARGIN_PRESETS[mId].label}</span>
                  <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                    {MARGIN_PRESETS[mId].leftMm} mm
                  </span>
                </Command.Item>
              ))}
              {(['fit', '75', '100', '125'] as const).map((z) => (
                <Command.Item
                  key={z}
                  value={`zoom preview ${z}`}
                  onSelect={() => runAction(() => setZoom(z))}
                >
                  <span>Preview zoom: {z === 'fit' ? 'Fit sheet' : `${z}%`}</span>
                </Command.Item>
              ))}
            </Command.Group>

            <Command.Group heading="Sample Documents">
              {SAMPLE_DOCUMENTS.map((doc) => (
                <Command.Item
                  key={doc.id}
                  value={`sample load ${doc.label}`}
                  onSelect={() =>
                    runAction(() => {
                      setFilename(doc.filename);
                      setMarkdown(doc.content);
                      setTypesetTheme(doc.theme);
                      if (pathname !== '/') router.push('/');
                    })
                  }
                >
                  <span className="flex items-center gap-2.5">
                    <BookOpen className="h-4 w-4 text-[var(--text-secondary)]" />
                    <span>Load: {doc.label}</span>
                  </span>
                </Command.Item>
              ))}
            </Command.Group>

            <Command.Group heading="Preferences">
              <Command.Item
                value="toggle dark light appearance obsidian cotton"
                onSelect={() => runAction(() => toggleUiTheme())}
              >
                <span className="flex items-center gap-2.5">
                  {uiTheme === 'dark' ? (
                    <Sun className="h-4 w-4 text-[var(--text-secondary)]" />
                  ) : (
                    <Moon className="h-4 w-4 text-[var(--text-secondary)]" />
                  )}
                  <span>
                    Switch to{' '}
                    {uiTheme === 'dark'
                      ? 'Archival Cotton (Light)'
                      : 'Drafting Obsidian (Dark)'}
                  </span>
                </span>
                <span className="platen-kbd">⇧⌥T</span>
              </Command.Item>
              <Command.Item
                value="keyboard shortcuts help"
                onSelect={() => runAction(() => setShortcutsOpen(true))}
              >
                <span className="flex items-center gap-2.5">
                  <Keyboard className="h-4 w-4 text-[var(--text-secondary)]" />
                  <span>Keyboard shortcuts</span>
                </span>
                <span className="platen-kbd">?</span>
              </Command.Item>
            </Command.Group>
          </Command.List>

          {/* Quiet keyboard navigation footer */}
          <div className="flex items-center justify-between border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2 font-mono text-[10.5px] text-[var(--text-muted)]">
            <span>↑↓ navigate · ↵ select</span>
            <span>esc close</span>
          </div>
        </Command>
      </div>
    </div>
  );
}
