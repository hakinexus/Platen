'use client';

import { Download, RotateCcw } from 'lucide-react';
import {
  COMPRESSION_PROFILES,
  resolveProfileSettings,
  type CompressionSettings,
} from '@/lib/compress/guard';

interface ProfilePanelProps {
  settings: CompressionSettings;
  onChange: (next: CompressionSettings) => void;
  onRecompress: () => void;
  onDownloadAll: () => void;
  fileCount: number;
  isProcessing: boolean;
  readyCount: number;
}

export function ProfilePanel({
  settings,
  onChange,
  onRecompress,
  onDownloadAll,
  fileCount,
  isProcessing,
  readyCount,
}: ProfilePanelProps) {
  return (
    <aside className="flex w-full shrink-0 flex-col justify-between gap-6 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 lg:w-[320px] lg:border-l lg:border-t-0">
      <div className="space-y-6">
        {/* Profile Cards */}
        <div>
          <h2 className="mb-3 text-[12px] font-medium text-[var(--text-secondary)]">
            Compression profile
          </h2>
          <div className="overflow-hidden rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] divide-y divide-[var(--border-hairline)]">
            {COMPRESSION_PROFILES.map((profile) => {
              const active = settings.profile === profile.id;
              return (
                <button
                  key={profile.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChange(resolveProfileSettings(settings, profile.id))}
                  className={`flex w-full items-start gap-2.5 px-3.5 py-3 text-left transition-colors ${
                    active
                      ? 'bg-[var(--bg-elevated)]'
                      : 'hover:bg-[var(--bg-surface)]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`mt-[3px] flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border ${
                      active
                        ? 'border-[var(--accent-vermilion)]'
                        : 'border-[var(--border-strong)]'
                    }`}
                  >
                    {active && (
                      <span className="h-[6px] w-[6px] rounded-full bg-[var(--accent-vermilion)]" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-medium text-[var(--text-primary)]">
                      {profile.label}
                    </div>
                    <div className="text-[11.5px] text-[var(--text-secondary)]">
                      {profile.description}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Custom precision controls */}
          {settings.profile === 'custom' && (
            <div className="mt-4 space-y-4 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5">
              <div>
                <div className="mb-2 flex items-center justify-between text-[12px]">
                  <label htmlFor="platen-dpi" className="text-[var(--text-secondary)]">
                    Target resolution
                  </label>
                  <span className="font-mono font-medium text-[var(--text-primary)] tabular-nums">
                    {settings.targetDpi} DPI
                  </span>
                </div>
                <input
                  id="platen-dpi"
                  type="range"
                  min={72}
                  max={300}
                  step={6}
                  value={settings.targetDpi}
                  onChange={(e) =>
                    onChange({ ...settings, targetDpi: Number(e.target.value) })
                  }
                  className="platen-range"
                />
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between text-[12px]">
                  <label
                    htmlFor="platen-quality"
                    className="text-[var(--text-secondary)]"
                  >
                    Image quality
                  </label>
                  <span className="font-mono font-medium text-[var(--text-primary)] tabular-nums">
                    {Math.round(settings.imageQuality * 100)}%
                  </span>
                </div>
                <input
                  id="platen-quality"
                  type="range"
                  min={40}
                  max={95}
                  step={5}
                  value={Math.round(settings.imageQuality * 100)}
                  onChange={(e) =>
                    onChange({ ...settings, imageQuality: Number(e.target.value) / 100 })
                  }
                  className="platen-range"
                />
              </div>
            </div>
          )}
        </div>

        {/* Toggle Options */}
        <div className="space-y-3 border-t border-[var(--border-hairline)] pt-5">
          <label
            className={`flex items-center justify-between gap-3 text-[13px] ${
              settings.profile === 'lossless'
                ? 'cursor-not-allowed text-[var(--text-muted)]'
                : 'cursor-pointer text-[var(--text-primary)]'
            }`}
          >
            <span>Convert to Grayscale</span>
            <input
              type="checkbox"
              disabled={settings.profile === 'lossless'}
              checked={settings.profile === 'lossless' ? false : settings.grayscale}
              onChange={(e) => onChange({ ...settings, grayscale: e.target.checked })}
              className="h-4 w-4 rounded-[3px] accent-[var(--accent-vermilion)] disabled:opacity-40"
            />
          </label>
          <label
            className={`flex items-center justify-between gap-3 text-[13px] ${
              settings.profile === 'lossless'
                ? 'cursor-not-allowed text-[var(--text-muted)]'
                : 'cursor-pointer text-[var(--text-primary)]'
            }`}
          >
            <span>Preserve vector text</span>
            <input
              type="checkbox"
              disabled={settings.profile === 'lossless'}
              checked={
                settings.profile === 'lossless' ? true : settings.preserveVectorText
              }
              onChange={(e) =>
                onChange({ ...settings, preserveVectorText: e.target.checked })
              }
              className="h-4 w-4 rounded-[3px] accent-[var(--accent-vermilion)] disabled:opacity-40"
            />
          </label>
          <label className="flex cursor-pointer items-center justify-between gap-3 text-[13px] text-[var(--text-primary)]">
            <span>Strip metadata</span>
            <input
              type="checkbox"
              checked={settings.stripMetadata}
              onChange={(e) =>
                onChange({ ...settings, stripMetadata: e.target.checked })
              }
              className="h-4 w-4 rounded-[3px] accent-[var(--accent-vermilion)]"
            />
          </label>
          {settings.profile === 'lossless' && (
            <p className="text-[11.5px] leading-[1.45] text-[var(--text-muted)]">
              Lossless preserves every image stream and vector glyph untouched.
            </p>
          )}
          {settings.profile !== 'lossless' && !settings.preserveVectorText && (
            <p className="text-[11.5px] leading-[1.45] text-[var(--text-muted)]">
              Raster mode turns pages into compressed images. Ideal for scanned
              documents; disables text selection.
            </p>
          )}
        </div>
      </div>

      {/* Bottom Action Controls */}
      <div className="space-y-2.5 pt-2">
        <button
          type="button"
          onClick={onDownloadAll}
          disabled={readyCount === 0 || isProcessing}
          className="flex h-10 w-full items-center justify-center gap-2 rounded-[6px] bg-[var(--text-primary)] px-4 text-[13px] font-semibold text-[var(--bg-canvas)] transition-opacity hover:opacity-90 disabled:opacity-40"
        >
          <Download className="h-4 w-4" />
          <span>
            {fileCount > 1 ? `Download All (${readyCount}) · ZIP` : 'Download PDF'}
          </span>
        </button>

        <button
          type="button"
          onClick={onRecompress}
          disabled={fileCount === 0 || isProcessing}
          className="flex h-9 w-full items-center justify-center gap-1.5 rounded-[6px] border border-[var(--border-hairline)] bg-transparent px-3 text-[12px] font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] disabled:opacity-40"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>{isProcessing ? 'Pressing…' : 'Re-apply profile'}</span>
        </button>
      </div>
    </aside>
  );
}
