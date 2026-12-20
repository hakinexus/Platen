'use client';

import { useEffect, useRef, useState } from 'react';
import { EditorState } from '@codemirror/state';
import {
  EditorView,
  keymap,
  lineNumbers,
  highlightActiveLine,
  highlightActiveLineGutter,
  drawSelection,
  rectangularSelection,
} from '@codemirror/view';
import {
  defaultKeymap,
  history,
  historyKeymap,
  indentWithTab,
} from '@codemirror/commands';
import { markdown as markdownLang } from '@codemirror/lang-markdown';
import { languages } from '@codemirror/language-data';
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { tags as t } from '@lezer/highlight';
import { Bold, Italic, Code, Quote, Link2, FolderOpen, Trash2, ChevronDown, Undo2 } from 'lucide-react';
import { countWords, estimateReadingTime, sanitizeFilename } from '@/lib/utils';
import { SAMPLE_DOCUMENTS } from '@/lib/markdown/sample';
import { usePlatenStore } from '@/store/use-platen-store';

interface MarkdownEditorProps {
  value: string;
  onChange: (value: string) => void;
  filename: string;
  onFilenameChange: (name: string) => void;
  onOpenFile: () => void;
  onScrollRatio?: (ratio: number) => void;
}

const platenHighlightStyle = HighlightStyle.define([
  { tag: t.heading, color: 'var(--text-primary)', fontWeight: '600' },
  { tag: t.heading1, color: 'var(--text-primary)', fontWeight: '700' },
  { tag: t.strong, color: 'var(--text-primary)', fontWeight: '600' },
  { tag: t.emphasis, color: 'var(--text-primary)', fontStyle: 'italic' },
  { tag: t.quote, color: 'var(--text-secondary)', fontStyle: 'italic' },
  { tag: t.link, color: 'var(--accent-vermilion)', textDecoration: 'underline' },
  { tag: t.url, color: 'var(--text-secondary)' },
  { tag: t.monospace, color: 'var(--text-primary)' },
  { tag: t.meta, color: 'var(--text-muted)' },
  { tag: t.comment, color: 'var(--text-muted)', fontStyle: 'italic' },
  { tag: t.keyword, color: 'var(--accent-vermilion)' },
  { tag: t.string, color: 'var(--status-success)' },
  { tag: t.number, color: 'var(--text-primary)' },
  { tag: t.processingInstruction, color: 'var(--text-muted)' },
  { tag: t.punctuation, color: 'var(--text-muted)' },
]);

interface BubblePos {
  top: number;
  left: number;
}

export function MarkdownEditor({
  value,
  onChange,
  filename,
  onFilenameChange,
  onOpenFile,
  onScrollRatio,
}: MarkdownEditorProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  const onScrollRatioRef = useRef(onScrollRatio);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [bubble, setBubble] = useState<BubblePos | null>(null);
  const [editingName, setEditingName] = useState(false);
  const [samplesOpen, setSamplesOpen] = useState(false);
  const [clearedBackup, setClearedBackup] = useState<string | null>(null);
  const samplesRef = useRef<HTMLDivElement>(null);

  const setTypesetTheme = usePlatenStore((s) => s.setTypesetTheme);

  useEffect(() => {
    onChangeRef.current = onChange;
    onScrollRatioRef.current = onScrollRatio;
  }, [onChange, onScrollRatio]);

  const words = countWords(value);
  const readTime = estimateReadingTime(words);

  useEffect(() => {
    return () => {
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!samplesOpen) return;
    const onDown = (e: PointerEvent) => {
      if (samplesRef.current && !samplesRef.current.contains(e.target as Node)) {
        setSamplesOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSamplesOpen(false);
    };
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [samplesOpen]);

  const handleClear = () => {
    if (!value.trim()) return;
    setClearedBackup(value);
    onChange('');
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    undoTimerRef.current = setTimeout(() => setClearedBackup(null), 6500);
  };

  const handleUndoClear = () => {
    if (clearedBackup !== null) {
      onChange(clearedBackup);
      setClearedBackup(null);
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    }
  };

  useEffect(() => {
    if (!hostRef.current) return;

    const updateListener = EditorView.updateListener.of((update) => {
      if (update.docChanged) {
        onChangeRef.current(update.state.doc.toString());
      }

      if (update.selectionSet || update.viewportChanged || update.docChanged) {
        const sel = update.state.selection.main;
        if (!sel.empty && sel.to - sel.from < 2000) {
          const coords = update.view.coordsAtPos(sel.from);
          const hostRect = hostRef.current?.getBoundingClientRect();
          if (coords && hostRect) {
            const aboveOffset = coords.top - hostRect.top;
            const rawTop =
              aboveOffset < 50 ? coords.bottom - hostRect.top + 8 : aboveOffset - 42;
            const top = Math.max(8, Math.min(rawTop, Math.max(8, hostRect.height - 44)));
            const left = Math.max(
              8,
              Math.min(coords.left - hostRect.left, Math.max(8, hostRect.width - 184))
            );
            setBubble({ top, left });
            return;
          }
        }
        setBubble(null);
      }
    });

    const scrollListener = EditorView.domEventHandlers({
      scroll(_event, view) {
        const scroller = view.scrollDOM;
        const max = scroller.scrollHeight - scroller.clientHeight;
        if (max > 0 && onScrollRatioRef.current) {
          onScrollRatioRef.current(scroller.scrollTop / max);
        }
        setBubble(null);
      },
    });

    const state = EditorState.create({
      doc: value,
      extensions: [
        lineNumbers(),
        highlightActiveLine(),
        highlightActiveLineGutter(),
        drawSelection(),
        rectangularSelection(),
        history(),
        EditorView.lineWrapping,
        markdownLang({ codeLanguages: languages }),
        syntaxHighlighting(platenHighlightStyle),
        keymap.of([indentWithTab, ...defaultKeymap, ...historyKeymap]),
        updateListener,
        scrollListener,
      ],
    });

    const view = new EditorView({
      state,
      parent: hostRef.current,
    });
    viewRef.current = view;

    return () => {
      view.destroy();
      viewRef.current = null;
    };
    // Mount CodeMirror once; external value changes are synced below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const view = viewRef.current;
    if (!view || view.composing) return;
    const current = view.state.doc.toString();
    if (value !== current) {
      view.dispatch({
        changes: { from: 0, to: current.length, insert: value },
      });
    }
  }, [value]);

  const wrapSelection = (before: string, after: string, fallback: string) => {
    const view = viewRef.current;
    if (!view) return;
    const { from, to } = view.state.selection.main;
    const selected = view.state.sliceDoc(from, to) || fallback;
    const inserted = `${before}${selected}${after}`;
    view.dispatch({
      changes: { from, to, insert: inserted },
      selection: {
        anchor: from + before.length,
        head: from + before.length + selected.length,
      },
    });
    view.focus();
    setBubble(null);
  };

  const prefixLine = (prefix: string) => {
    const view = viewRef.current;
    if (!view) return;
    const { from } = view.state.selection.main;
    const line = view.state.doc.lineAt(from);
    view.dispatch({
      changes: { from: line.from, to: line.from, insert: prefix },
    });
    view.focus();
    setBubble(null);
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-[var(--bg-surface)]">
      {/* Compact top meta strip */}
      <div className="flex h-[42px] shrink-0 items-center justify-between gap-3 border-b border-[var(--border-hairline)] px-4">
        <div className="flex min-w-0 items-center gap-2.5 overflow-hidden">
          {editingName ? (
            <input
              type="text"
              autoFocus
              aria-label="Document filename"
              value={filename}
              onChange={(e) => onFilenameChange(e.target.value)}
              onBlur={() => {
                setEditingName(false);
                onFilenameChange(sanitizeFilename(filename, '.md'));
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === 'Escape') {
                  setEditingName(false);
                  onFilenameChange(sanitizeFilename(filename, '.md'));
                }
              }}
              className="w-[180px] rounded-[4px] border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[12px] text-[var(--text-primary)] outline-none"
            />
          ) : (
            <button
              type="button"
              onClick={() => setEditingName(true)}
              title="Click to rename file"
              className="truncate font-mono text-[12px] font-medium text-[var(--text-primary)] transition-colors hover:text-[var(--accent-vermilion)]"
            >
              {filename}
            </button>
          )}
          <span aria-hidden="true" className="text-[var(--text-muted)]">
            ·
          </span>
          <span className="shrink-0 whitespace-nowrap font-mono text-[11px] text-[var(--text-secondary)] tabular-nums">
            {words} {words === 1 ? 'word' : 'words'}
          </span>
          <span
            aria-hidden="true"
            className="hidden text-[var(--text-muted)] sm:inline"
          >
            ·
          </span>
          <span className="hidden shrink-0 whitespace-nowrap font-mono text-[11px] text-[var(--text-muted)] tabular-nums sm:inline">
            {readTime}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <div className="relative" ref={samplesRef}>
            <button
              type="button"
              onClick={() => setSamplesOpen((v) => !v)}
              aria-expanded={samplesOpen}
              className="flex h-7 items-center gap-1 whitespace-nowrap rounded-[5px] px-2 text-[12px] font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            >
              <span>Samples</span>
              <ChevronDown className="h-3 w-3" />
            </button>
            {samplesOpen && (
              <div
                role="menu"
                aria-label="Sample documents"
                className="absolute right-0 top-[calc(100%+6px)] z-40 w-[238px] rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-1 shadow-xl"
              >
                {SAMPLE_DOCUMENTS.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onFilenameChange(sample.filename);
                      onChange(sample.content);
                      setTypesetTheme(sample.theme);
                      setSamplesOpen(false);
                    }}
                    className="flex w-full items-center rounded-[5px] px-2.5 py-2 text-left text-[12px] text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-surface)]"
                  >
                    {sample.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenFile}
            aria-label="Open Markdown file"
            title="Open file (⌘O)"
            className="flex h-7 items-center gap-1.5 whitespace-nowrap rounded-[5px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 text-[12px] font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <FolderOpen className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Open</span>
          </button>

          <button
            type="button"
            onClick={handleClear}
            disabled={!value.trim()}
            aria-label="Clear editor"
            title="Clear document"
            className="flex h-7 w-7 items-center justify-center rounded-[5px] text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] disabled:opacity-35"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Editor surface with selection-only floating bubble bar */}
      <div className="relative min-h-0 flex-1 overflow-hidden">
        <div
          ref={hostRef}
          className="platen-scroll h-full w-full overflow-hidden"
          aria-label="Markdown source editor"
          data-testid="markdown-editor"
        />

        {clearedBackup !== null && (
          <div
            role="status"
            aria-live="polite"
            className="absolute bottom-3 left-3 z-30 flex items-center gap-3 rounded-[6px] border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-1.5 text-[12px] text-[var(--text-primary)] shadow-lg"
          >
            <span className="text-[var(--text-secondary)]">Document cleared.</span>
            <button
              type="button"
              onClick={handleUndoClear}
              className="inline-flex items-center gap-1 font-medium text-[var(--accent-vermilion)] transition-opacity hover:opacity-80"
            >
              <Undo2 className="h-3 w-3" />
              <span>Undo</span>
            </button>
          </div>
        )}

        {bubble && (
          <div
            role="toolbar"
            aria-label="Formatting actions"
            className="absolute z-30 flex items-center gap-0.5 rounded-[6px] border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-1 shadow-xl"
            style={{ top: bubble.top, left: bubble.left }}
            onMouseDown={(e) => e.preventDefault()}
          >
            <button
              type="button"
              onClick={() => wrapSelection('**', '**', 'bold')}
              aria-label="Bold"
              className="flex h-6 w-6 items-center justify-center rounded-[4px] text-[var(--text-primary)] hover:bg-[var(--bg-surface)]"
            >
              <Bold className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => wrapSelection('*', '*', 'italic')}
              aria-label="Italic"
              className="flex h-6 w-6 items-center justify-center rounded-[4px] text-[var(--text-primary)] hover:bg-[var(--bg-surface)]"
            >
              <Italic className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => wrapSelection('`', '`', 'code')}
              aria-label="Inline code"
              className="flex h-6 w-6 items-center justify-center rounded-[4px] text-[var(--text-primary)] hover:bg-[var(--bg-surface)]"
            >
              <Code className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => prefixLine('> ')}
              aria-label="Quote"
              className="flex h-6 w-6 items-center justify-center rounded-[4px] text-[var(--text-primary)] hover:bg-[var(--bg-surface)]"
            >
              <Quote className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => wrapSelection('[', '](https://)', 'link')}
              aria-label="Link"
              className="flex h-6 w-6 items-center justify-center rounded-[4px] text-[var(--text-primary)] hover:bg-[var(--bg-surface)]"
            >
              <Link2 className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
