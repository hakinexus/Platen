'use client';

import { Check, Download, Plus, X, AlertCircle } from 'lucide-react';
import { formatBytes, formatDelta } from '@/lib/utils';

export interface QueueItem {
  id: string;
  name: string;
  originalBytes: Uint8Array;
  originalSize: number;
  compressedBytes?: Uint8Array;
  finalSize?: number;
  pageCount: number;
  imagesOptimized: number;
  progress: number;
  status: 'queued' | 'processing' | 'done' | 'optimal' | 'error';
  errorMessage?: string;
}

interface BatchQueueProps {
  items: QueueItem[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onDownloadOne: (item: QueueItem) => void;
  onRemove: (id: string) => void;
  onAddMore: () => void;
  onClearAll?: () => void;
}

export function BatchQueue({
  items,
  selectedId,
  onSelect,
  onDownloadOne,
  onRemove,
  onAddMore,
  onClearAll,
}: BatchQueueProps) {
  return (
    <div className="mx-auto mt-6 w-full max-w-[660px]">
      <div className="mb-2 flex items-center justify-between px-0.5">
        <span className="text-[12px] font-medium text-[var(--text-secondary)] tabular-nums">
          Queue ({items.length})
        </span>
        <div className="flex items-center gap-3">
          {onClearAll && items.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="text-[12px] text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={onAddMore}
            className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add PDF</span>
          </button>
        </div>
      </div>

      <ul className="divide-y divide-[var(--border-hairline)] overflow-hidden rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        {items.map((item) => {
          const isSelected = item.id === selectedId;
          const canDownload =
            (item.status === 'done' || item.status === 'optimal') &&
            item.compressedBytes;

          return (
            <li
              key={item.id}
              className={`relative transition-colors ${
                isSelected ? 'bg-[var(--bg-elevated)]' : 'hover:bg-[var(--bg-elevated)]/60'
              }`}
            >
              <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                <button
                  type="button"
                  onClick={() => onSelect(item.id)}
                  className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                >
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full">
                    {item.status === 'done' && (
                      <Check className="h-3.5 w-3.5 text-[var(--status-success)]" />
                    )}
                    {item.status === 'optimal' && (
                      <Check className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                    )}
                    {item.status === 'error' && (
                      <AlertCircle className="h-3.5 w-3.5 text-[var(--accent-vermilion)]" />
                    )}
                    {(item.status === 'processing' || item.status === 'queued') && (
                      <span
                        aria-hidden="true"
                        className="h-2 w-2 rounded-full bg-[var(--accent-vermilion)]"
                      />
                    )}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13px] font-medium text-[var(--text-primary)]">
                      {item.name}
                    </div>
                    <div className="font-mono text-[11px] text-[var(--text-secondary)] tabular-nums">
                      {item.status === 'processing' && 'Pressing…'}
                      {item.status === 'queued' && 'Queued'}
                      {item.status === 'error' &&
                        (item.errorMessage || 'Could not process PDF')}
                      {item.status === 'optimal' &&
                        `Already optimal (0% saved) · ${formatBytes(item.originalSize)}`}
                      {item.status === 'done' &&
                        typeof item.finalSize === 'number' &&
                        `${formatBytes(item.originalSize)} → ${formatBytes(
                          item.finalSize
                        )} (${formatDelta(item.originalSize, item.finalSize)})`}
                    </div>
                  </div>
                </button>

                <div className="flex shrink-0 items-center gap-1">
                  {canDownload && (
                    <button
                      type="button"
                      onClick={() => onDownloadOne(item)}
                      aria-label={`Download compressed ${item.name}`}
                      className="flex h-7 w-7 items-center justify-center rounded-[5px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)]"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onRemove(item.id)}
                    aria-label={`Remove ${item.name}`}
                    className="flex h-7 w-7 items-center justify-center rounded-[5px] text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-canvas)] hover:text-[var(--text-primary)]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {item.status === 'processing' && (
                <div className="h-[2px] w-full bg-[var(--border-hairline)]">
                  <div
                    className="h-full bg-[var(--accent-vermilion)] transition-[width] duration-150"
                    style={{ width: `${Math.max(6, item.progress)}%` }}
                  />
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
