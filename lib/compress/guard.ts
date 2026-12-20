export type CompressionProfileId = 'lossless' | 'balanced' | 'aggressive' | 'custom';

export interface CompressionSettings {
  profile: CompressionProfileId;
  targetDpi: number;
  imageQuality: number; // 0.4 to 0.95
  grayscale: boolean;
  preserveVectorText: boolean;
  stripMetadata: boolean;
}

export interface ProfileDefinition {
  id: CompressionProfileId;
  label: string;
  description: string;
  targetDpi: number;
  imageQuality: number;
}

export const COMPRESSION_PROFILES: ProfileDefinition[] = [
  {
    id: 'lossless',
    label: 'Lossless',
    description: 'Metadata & streams only',
    targetDpi: 300,
    imageQuality: 1,
  },
  {
    id: 'balanced',
    label: 'Balanced (150 DPI)',
    description: 'Sharp text, lean images',
    targetDpi: 150,
    imageQuality: 0.72,
  },
  {
    id: 'aggressive',
    label: 'Aggressive (72 DPI)',
    description: 'Smallest email size',
    targetDpi: 72,
    imageQuality: 0.48,
  },
  {
    id: 'custom',
    label: 'Custom',
    description: 'Precision DPI & quality',
    targetDpi: 120,
    imageQuality: 0.65,
  },
];

export const DEFAULT_COMPRESSION_SETTINGS: CompressionSettings = {
  profile: 'balanced',
  targetDpi: 150,
  imageQuality: 0.72,
  grayscale: false,
  preserveVectorText: true,
  stripMetadata: true,
};

export function resolveProfileSettings(
  current: CompressionSettings,
  profile: CompressionProfileId
): CompressionSettings {
  if (profile === 'custom') {
    return { ...current, profile: 'custom' };
  }
  const preset = COMPRESSION_PROFILES.find((p) => p.id === profile);
  if (!preset) return current;
  return {
    ...current,
    profile,
    targetDpi: preset.targetDpi,
    imageQuality: preset.imageQuality,
  };
}

export interface OptimalGuardResult<T extends { byteLength: number }> {
  bytes: T;
  finalSize: number;
  savedBytes: number;
  savedPercent: number;
  isAlreadyOptimal: boolean;
}

/**
 * Honest Optimization Guard:
 * Never returns a compressed file that is larger than or equal to the original.
 */
export function resolveOptimalOutput<T extends { byteLength: number }>(
  originalBytes: T,
  candidateBytes: T
): OptimalGuardResult<T> {
  const originalSize = originalBytes.byteLength;
  const candidateSize = candidateBytes.byteLength;

  if (originalSize <= 0 || candidateSize >= originalSize) {
    return {
      bytes: originalBytes,
      finalSize: originalSize,
      savedBytes: 0,
      savedPercent: 0,
      isAlreadyOptimal: true,
    };
  }

  const savedBytes = originalSize - candidateSize;
  const savedPercent = Number(((savedBytes / originalSize) * 100).toFixed(1));
  return {
    bytes: candidateBytes,
    finalSize: candidateSize,
    savedBytes,
    savedPercent,
    isAlreadyOptimal: false,
  };
}

export interface BatchSizeSummary {
  originalBytes: number;
  finalBytes: number;
  savedBytes: number;
  savedPercent: number;
  completedCount: number;
}

export function aggregateBatchStats(
  items: Array<{ originalSize: number; finalSize?: number; status: string }>
): BatchSizeSummary {
  let originalBytes = 0;
  let finalBytes = 0;
  let completedCount = 0;

  for (const item of items) {
    originalBytes += Math.max(0, item.originalSize);
    if (
      (item.status === 'done' || item.status === 'optimal') &&
      typeof item.finalSize === 'number'
    ) {
      finalBytes += Math.max(0, item.finalSize);
      completedCount += 1;
    } else {
      finalBytes += Math.max(0, item.originalSize);
    }
  }

  const savedBytes = Math.max(0, originalBytes - finalBytes);
  const savedPercent =
    originalBytes > 0 ? Number(((savedBytes / originalBytes) * 100).toFixed(1)) : 0;

  return {
    originalBytes,
    finalBytes,
    savedBytes,
    savedPercent,
    completedCount,
  };
}
