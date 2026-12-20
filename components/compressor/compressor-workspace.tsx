'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import JSZip from 'jszip';
import { UploadZone } from './upload-zone';
import { SplitLoupe } from './split-loupe';
import { ProfilePanel } from './profile-panel';
import { BatchQueue, type QueueItem } from './batch-queue';
import { DropOverlay } from '@/components/shell/drop-overlay';
import { StatusFooter } from '@/components/shell/footer';
import {
  DEFAULT_COMPRESSION_SETTINGS,
  aggregateBatchStats,
  type CompressionSettings,
} from '@/lib/compress/guard';
import { compressPdfFile } from '@/lib/compress/engine';
import { generateSamplePdf } from '@/lib/compress/sample-pdf';
import { formatBytes } from '@/lib/utils';

function triggerDownload(bytes: Uint8Array, filename: string, mime = 'application/pdf') {
  const blob = new Blob([new Uint8Array(bytes)], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function makeCompressedName(name: string): string {
  if (/\.pdf$/i.test(name)) return name.replace(/\.pdf$/i, '-compressed.pdf');
  return `${name}-compressed.pdf`;
}

export function CompressorWorkspace() {
  const [settings, setSettings] = useState<CompressionSettings>(
    DEFAULT_COMPRESSION_SETTINGS
  );
  const [items, setItems] = useState<QueueItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [loadingSample, setLoadingSample] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const dragDepthRef = useRef(0);
  const runTokenRef = useRef(0);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const compressItem = useCallback(
    async (item: QueueItem, activeSettings: CompressionSettings, token: number) => {
      setItems((prev) =>
        prev.map((q) =>
          q.id === item.id ? { ...q, status: 'processing', progress: 6 } : q
        )
      );

      try {
        const result = await compressPdfFile(
          item.originalBytes,
          activeSettings,
          (pct) => {
            if (token !== runTokenRef.current) return;
            setItems((prev) =>
              prev.map((q) => (q.id === item.id ? { ...q, progress: pct } : q))
            );
          }
        );

        if (token !== runTokenRef.current) return;

        setItems((prev) =>
          prev.map((q) =>
            q.id === item.id
              ? {
                  ...q,
                  compressedBytes: result.bytes,
                  finalSize: result.finalSize,
                  pageCount: result.pageCount,
                  imagesOptimized: result.imagesOptimized,
                  progress: 100,
                  status: result.isAlreadyOptimal ? 'optimal' : 'done',
                  errorMessage: undefined,
                }
              : q
          )
        );
      } catch (err) {
        if (token !== runTokenRef.current) return;
        const msg =
          err instanceof Error ? err.message : 'Unable to read PDF structure';
        setItems((prev) =>
          prev.map((q) =>
            q.id === item.id
              ? { ...q, status: 'error', progress: 0, errorMessage: msg }
              : q
          )
        );
      }
    },
    []
  );

  const runBatch = useCallback(
    async (targets: QueueItem[], activeSettings: CompressionSettings) => {
      if (targets.length === 0) return;
      const token = ++runTokenRef.current;
      setIsProcessing(true);
      try {
        for (const item of targets) {
          if (token !== runTokenRef.current) break;
          await compressItem(item, activeSettings, token);
        }
      } finally {
        if (token === runTokenRef.current) setIsProcessing(false);
      }
    },
    [compressItem]
  );

  const addFiles = useCallback(
    async (fileList: File[]) => {
      const pdfs = fileList.filter(
        (f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name)
      );
      if (pdfs.length === 0) return;

      const newItems: QueueItem[] = [];
      for (const file of pdfs) {
        const buf = await file.arrayBuffer();
        const bytes = new Uint8Array(buf);
        newItems.push({
          id: `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          name: file.name,
          originalBytes: bytes,
          originalSize: bytes.byteLength,
          pageCount: 1,
          imagesOptimized: 0,
          progress: 0,
          status: 'queued',
        });
      }

      setItems((prev) => [...prev, ...newItems]);
      setSelectedId((curr) => curr || newItems[0].id);
      void runBatch(newItems, settingsRef.current);
    },
    [runBatch]
  );

  const handleSettingsChange = useCallback(
    (next: CompressionSettings) => {
      setSettings(next);
      if (items.length > 0) {
        const snapshot = items;
        void runBatch(snapshot, next);
      }
    },
    [items, runBatch]
  );

  const handleLoadSample = useCallback(async () => {
    setLoadingSample(true);
    try {
      const file = await generateSamplePdf();
      await addFiles([file]);
    } finally {
      setLoadingSample(false);
    }
  }, [addFiles]);

  const handleDownloadOne = useCallback((item: QueueItem) => {
    if (!item.compressedBytes) return;
    triggerDownload(
      item.compressedBytes,
      item.status === 'optimal' ? item.name : makeCompressedName(item.name)
    );
  }, []);

  const handleDownloadAll = useCallback(async () => {
    const ready = items.filter(
      (q) => (q.status === 'done' || q.status === 'optimal') && q.compressedBytes
    );
    if (ready.length === 0) return;
    if (ready.length === 1) {
      handleDownloadOne(ready[0]);
      return;
    }

    const zip = new JSZip();
    for (const item of ready) {
      const name =
        item.status === 'optimal' ? item.name : makeCompressedName(item.name);
      zip.file(name, item.compressedBytes!);
    }
    const zipBytes = await zip.generateAsync({ type: 'uint8array' });
    triggerDownload(zipBytes, 'platen-compressed-pdfs.zip', 'application/zip');
  }, [items, handleDownloadOne]);

  const handleRemove = useCallback(
    (id: string) => {
      setItems((prev) => {
        const next = prev.filter((q) => q.id !== id);
        if (selectedId === id) {
          setSelectedId(next[0]?.id ?? null);
        }
        return next;
      });
    },
    [selectedId]
  );

  // Command palette open-file listener
  useEffect(() => {
    const onOpen = () => fileInputRef.current?.click();
    window.addEventListener('platen:open-file', onOpen);
    return () => window.removeEventListener('platen:open-file', onOpen);
  }, []);

  // Full-window drag and drop
  useEffect(() => {
    const onDragEnter = (e: DragEvent) => {
      if (!e.dataTransfer?.types.includes('Files')) return;
      e.preventDefault();
      dragDepthRef.current += 1;
      setDragging(true);
    };
    const onDragOver = (e: DragEvent) => {
      if (!e.dataTransfer?.types.includes('Files')) return;
      e.preventDefault();
    };
    const onDragLeave = (e: DragEvent) => {
      e.preventDefault();
      dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
      if (dragDepthRef.current === 0) setDragging(false);
    };
    const onDrop = (e: DragEvent) => {
      e.preventDefault();
      dragDepthRef.current = 0;
      setDragging(false);
      const files = Array.from(e.dataTransfer?.files || []);
      if (files.length > 0) void addFiles(files);
    };
    window.addEventListener('dragenter', onDragEnter);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('dragenter', onDragEnter);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('drop', onDrop);
    };
  }, [addFiles]);

  const activeItem = items.find((q) => q.id === selectedId) || items[0] || null;
  const readyCount = items.filter(
    (q) => (q.status === 'done' || q.status === 'optimal') && q.compressedBytes
  ).length;
  const batchSummary = aggregateBatchStats(items);

  return (
    <div className="flex min-h-[calc(100dvh-52px)] flex-col">
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,application/pdf"
        multiple
        className="sr-only"
        aria-label="Choose PDF files"
        onChange={(e) => {
          const files = Array.from(e.target.files || []);
          if (files.length > 0) void addFiles(files);
          e.target.value = '';
        }}
      />

      {items.length === 0 ? (
        <main className="flex flex-1 flex-col">
          <UploadZone
            onBrowse={() => fileInputRef.current?.click()}
            onLoadSample={() => void handleLoadSample()}
            loadingSample={loadingSample}
          />
          <StatusFooter />
        </main>
      ) : (
        <main className="flex flex-1 flex-col lg:flex-row">
          {/* Left main canvas: Split Loupe + Batch Queue */}
          <div className="flex-1 overflow-auto px-4 py-6 sm:px-8 sm:py-8">
            {activeItem && (
              <>
                <SplitLoupe
                  originalBytes={activeItem.originalBytes}
                  compressedBytes={activeItem.compressedBytes}
                  originalSize={activeItem.originalSize}
                  finalSize={activeItem.finalSize}
                  isAlreadyOptimal={activeItem.status === 'optimal'}
                  pageCount={activeItem.pageCount}
                  processing={activeItem.status === 'processing'}
                />

                {items.length > 1 && (
                  <div className="mx-auto mt-3 flex max-w-[660px] items-center justify-between border-t border-[var(--border-hairline)] pt-3 font-mono text-[11.5px] text-[var(--text-secondary)] tabular-nums">
                    <span>Batch total ({items.length} files)</span>
                    <span>
                      {formatBytes(batchSummary.originalBytes)} →{' '}
                      <strong className="text-[var(--text-primary)]">
                        {formatBytes(batchSummary.finalBytes)}
                      </strong>{' '}
                      <span className="text-[var(--status-success)]">
                        (-{batchSummary.savedPercent.toFixed(1)}%)
                      </span>
                    </span>
                  </div>
                )}

                <BatchQueue
                  items={items}
                  selectedId={activeItem.id}
                  onSelect={setSelectedId}
                  onDownloadOne={handleDownloadOne}
                  onRemove={handleRemove}
                  onAddMore={() => fileInputRef.current?.click()}
                />
              </>
            )}
          </div>

          {/* Right control sidebar */}
          <ProfilePanel
            settings={settings}
            onChange={handleSettingsChange}
            onRecompress={() => void runBatch(items, settings)}
            onDownloadAll={() => void handleDownloadAll()}
            fileCount={items.length}
            isProcessing={isProcessing}
            readyCount={readyCount}
          />
        </main>
      )}

      <DropOverlay
        visible={dragging}
        label="Release to press PDF"
        hint="Single file or batch queue · Zero uploads"
      />
    </div>
  );
}
