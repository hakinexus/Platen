'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { MarkdownEditor } from './editor';
import { PaperPreview, type PaperPreviewHandle } from './paper-preview';
import { SplitPane } from './split-pane';
import { ThemeDock } from './theme-dock';
import { DropOverlay } from '@/components/shell/drop-overlay';
import { usePlatenStore } from '@/store/use-platen-store';
import { exportMarkdownToPdf } from '@/lib/pdf/export-paged';
import { sanitizeFilename } from '@/lib/utils';

export function StudioWorkspace() {
  const filename = usePlatenStore((s) => s.filename);
  const setFilename = usePlatenStore((s) => s.setFilename);
  const markdown = usePlatenStore((s) => s.markdown);
  const setMarkdown = usePlatenStore((s) => s.setMarkdown);
  const typesetTheme = usePlatenStore((s) => s.typesetTheme);
  const setTypesetTheme = usePlatenStore((s) => s.setTypesetTheme);
  const paperSize = usePlatenStore((s) => s.paperSize);
  const setPaperSize = usePlatenStore((s) => s.setPaperSize);
  const marginPreset = usePlatenStore((s) => s.marginPreset);
  const setMarginPreset = usePlatenStore((s) => s.setMarginPreset);
  const headerFooter = usePlatenStore((s) => s.headerFooter);
  const setHeaderFooter = usePlatenStore((s) => s.setHeaderFooter);
  const splitRatio = usePlatenStore((s) => s.splitRatio);
  const setSplitRatio = usePlatenStore((s) => s.setSplitRatio);
  const previewOnly = usePlatenStore((s) => s.previewOnly);
  const togglePreviewOnly = usePlatenStore((s) => s.togglePreviewOnly);
  const zoom = usePlatenStore((s) => s.zoom);
  const setZoom = usePlatenStore((s) => s.setZoom);
  const spreadMode = usePlatenStore((s) => s.spreadMode);
  const setSpreadMode = usePlatenStore((s) => s.setSpreadMode);
  const mobileTab = usePlatenStore((s) => s.mobileTab);
  const setMobileTab = usePlatenStore((s) => s.setMobileTab);

  const previewRef = useRef<PaperPreviewHandle>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dragDepthRef = useRef(0);
  const [draggingFile, setDraggingFile] = useState(false);
  const [draggedFilename, setDraggedFilename] = useState<string>('');
  const [exporting, setExporting] = useState(false);
  const [scrollRatio, setScrollRatio] = useState<number | undefined>(undefined);

  const readMarkdownFile = useCallback(
    async (file: File) => {
      const text = await file.text();
      setFilename(sanitizeFilename(file.name, '.md'));
      setMarkdown(text);
    },
    [setFilename, setMarkdown]
  );

  const handleOpenFile = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleExport = useCallback(async () => {
    if (!previewRef.current) return;
    setExporting(true);
    try {
      const { html, title } = previewRef.current.getPrintableData();
      await exportMarkdownToPdf({
        html,
        title,
        filename,
        theme: typesetTheme,
        paper: paperSize,
        margin: marginPreset,
        headerFooter,
      });
    } finally {
      setExporting(false);
    }
  }, [filename, headerFooter, marginPreset, paperSize, typesetTheme]);

  // Listen for Command Palette / shortcut events
  useEffect(() => {
    const onExportEvent = () => void handleExport();
    const onOpenEvent = () => handleOpenFile();
    const onCopyHtmlEvent = () => {
      const data = previewRef.current?.getPrintableData();
      if (data?.html && navigator.clipboard?.writeText) {
        void navigator.clipboard.writeText(data.html).catch(() => {});
      }
    };
    window.addEventListener('platen:export-pdf', onExportEvent);
    window.addEventListener('platen:open-file', onOpenEvent);
    window.addEventListener('platen:copy-html', onCopyHtmlEvent);
    return () => {
      window.removeEventListener('platen:export-pdf', onExportEvent);
      window.removeEventListener('platen:open-file', onOpenEvent);
      window.removeEventListener('platen:copy-html', onCopyHtmlEvent);
    };
  }, [handleExport, handleOpenFile]);

  // Full-window drag and drop for .md / .markdown / .txt files
  useEffect(() => {
    const hasFiles = (e: DragEvent) =>
      Array.from(e.dataTransfer?.types || []).includes('Files');

    const resetDrag = () => {
      dragDepthRef.current = 0;
      setDraggingFile(false);
      setDraggedFilename('');
    };

    const onDragEnter = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      dragDepthRef.current += 1;
      setDraggingFile(true);
    };

    const onDragOver = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
    };

    const onDragLeave = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      if (!e.relatedTarget) {
        resetDrag();
        return;
      }
      dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
      if (dragDepthRef.current === 0) resetDrag();
    };

    const onDrop = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      resetDrag();
      const file = e.dataTransfer?.files?.[0];
      if (file) {
        void readMarkdownFile(file);
      }
    };

    window.addEventListener('dragenter', onDragEnter);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('drop', onDrop);
    window.addEventListener('dragend', resetDrag);
    window.addEventListener('blur', resetDrag);
    return () => {
      window.removeEventListener('dragenter', onDragEnter);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('drop', onDrop);
      window.removeEventListener('dragend', resetDrag);
      window.removeEventListener('blur', resetDrag);
    };
  }, [readMarkdownFile]);

  const editorElement = (
    <MarkdownEditor
      value={markdown}
      onChange={setMarkdown}
      filename={filename}
      onFilenameChange={setFilename}
      onOpenFile={handleOpenFile}
      onScrollRatio={setScrollRatio}
    />
  );

  const previewElement = (
    <PaperPreview
      ref={previewRef}
      markdown={markdown}
      filename={filename}
      theme={typesetTheme}
      paperSize={paperSize}
      marginPreset={marginPreset}
      headerFooter={headerFooter}
      zoom={zoom}
      onZoomChange={setZoom}
      spreadMode={spreadMode}
      onSpreadModeChange={setSpreadMode}
      previewOnly={previewOnly}
      onTogglePreviewOnly={togglePreviewOnly}
      scrollRatio={scrollRatio}
    />
  );

  return (
    <main className="flex h-[calc(100dvh-52px)] w-full flex-col overflow-hidden">
      <input
        ref={fileInputRef}
        type="file"
        accept=".md,.markdown,.txt,text/markdown,text/plain"
        className="sr-only"
        aria-label="Choose Markdown file"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void readMarkdownFile(file);
          e.target.value = '';
        }}
      />

      {/* Mobile Edit / Preview toggle (< 900px) */}
      <div className="flex h-[42px] shrink-0 items-center justify-center border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 min-[900px]:hidden">
        <div className="flex w-full max-w-[260px] rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-[2px]">
          {(['edit', 'preview'] as const).map((tab) => {
            const active = mobileTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setMobileTab(tab)}
                className={`relative flex-1 rounded-[4px] py-1 text-[12px] font-medium transition-colors ${
                  active
                    ? 'text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="platen-mobile-studio-pill"
                    transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute inset-0 rounded-[4px] border border-[var(--border-hairline)] bg-[var(--bg-elevated)]"
                  />
                )}
                <span className="relative z-10">
                  {tab === 'edit' ? 'Edit' : 'Preview'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Desktop split-pane workspace (>= 900px) */}
      <div className="hidden min-h-0 flex-1 overflow-hidden min-[900px]:flex">
        <SplitPane
          left={editorElement}
          right={previewElement}
          ratio={splitRatio}
          onRatioChange={setSplitRatio}
          previewOnly={previewOnly}
        />
      </div>

      {/* Mobile single-pane workspace (< 900px) */}
      <div className="flex min-h-0 flex-1 overflow-hidden min-[900px]:hidden">
        <div className="h-full w-full min-w-0">
          {mobileTab === 'edit' ? editorElement : previewElement}
        </div>
      </div>

      {/* Bottom 56px pinned control dock */}
      <ThemeDock
        theme={typesetTheme}
        onThemeChange={setTypesetTheme}
        paperSize={paperSize}
        onPaperSizeChange={setPaperSize}
        marginPreset={marginPreset}
        onMarginPresetChange={setMarginPreset}
        headerFooter={headerFooter}
        onHeaderFooterChange={setHeaderFooter}
        onExport={() => void handleExport()}
        exporting={exporting}
      />

      <DropOverlay
        visible={draggingFile}
        label={
          draggedFilename
            ? `Release to typeset ${draggedFilename}`
            : 'Release to typeset Markdown file'
        }
        hint=".md · .markdown · .txt — processed locally"
      />
    </main>
  );
}
