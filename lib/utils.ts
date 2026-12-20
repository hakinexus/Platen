import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatBytes(bytes: number, decimals = 2): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), sizes.length - 1);
  const value = bytes / Math.pow(k, i);
  const formatted = i === 1 ? value.toFixed(1) : value.toFixed(dm);
  return `${formatted} ${sizes[i]}`;
}

export function calculateSavingsPercent(originalBytes: number, compressedBytes: number): number {
  if (!Number.isFinite(originalBytes) || originalBytes <= 0) return 0;
  if (compressedBytes >= originalBytes) return 0;
  return Number((((originalBytes - compressedBytes) / originalBytes) * 100).toFixed(1));
}

export function formatDelta(originalBytes: number, compressedBytes: number): string {
  const pct = calculateSavingsPercent(originalBytes, compressedBytes);
  if (pct <= 0) return '0.0%';
  return `-${pct.toFixed(1)}%`;
}

export function countWords(markdown: string): number {
  const stripped = markdown
    .replace(/^---[\s\S]*?---\s*/, '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/\$\$[\s\S]*?\$\$/g, ' ')
    .replace(/\$[^$\n]*\$/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_~|-]+/g, ' ')
    .trim();

  if (!stripped) return 0;
  return stripped
    .split(/\s+/)
    .filter((token) => /[a-zA-Z0-9\u00C0-\u024F\u0400-\u04FF\u0600-\u06FF]/.test(token))
    .length;
}

export function estimateReadingTime(words: number): string {
  if (words <= 0) return '0 min read';
  const minutes = Math.max(1, Math.ceil(words / 220));
  return `${minutes} min read`;
}

export function sanitizeFilename(raw: string, ext = '.md'): string {
  const cleaned = raw
    .trim()
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');

  if (!cleaned) return `untitled${ext}`;
  const lower = cleaned.toLowerCase();
  if (ext === '.md' && (lower.endsWith('.md') || lower.endsWith('.markdown'))) {
    return cleaned;
  }
  if (lower.endsWith(ext.toLowerCase())) {
    return cleaned;
  }
  return `${cleaned}${ext}`;
}

export function stripExtension(filename: string): string {
  return filename.replace(/\.(md|markdown|txt|pdf)$/i, '');
}
