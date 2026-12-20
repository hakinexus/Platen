export type TypesetThemeId = 'swiss' | 'manuscript' | 'academic' | 'technical' | 'cv';
export type PaperSizeId = 'a4' | 'letter';
export type MarginPresetId = 'tight' | 'normal' | 'generous';

export interface HeaderFooterConfig {
  showPageNumbers: boolean;
  showRunningHeader: boolean;
  showExportDate: boolean;
}

export interface PaperDimensions {
  id: PaperSizeId;
  label: string;
  cssSize: string;
  widthMm: number;
  heightMm: number;
  /** Exact px at CSS 96dpi (1in = 25.4mm = 96px) */
  widthPx: number;
  heightPx: number;
}

export const PAPER_SIZES: Record<PaperSizeId, PaperDimensions> = {
  a4: {
    id: 'a4',
    label: 'A4',
    cssSize: 'A4',
    widthMm: 210,
    heightMm: 297,
    widthPx: 794,
    heightPx: 1123,
  },
  letter: {
    id: 'letter',
    label: 'Letter',
    cssSize: 'Letter',
    widthMm: 215.9,
    heightMm: 279.4,
    widthPx: 816,
    heightPx: 1056,
  },
};

export interface MarginDimensions {
  id: MarginPresetId;
  label: string;
  topMm: number;
  rightMm: number;
  bottomMm: number;
  leftMm: number;
  topPx: number;
  rightPx: number;
  bottomPx: number;
  leftPx: number;
}

const MM_TO_PX = 96 / 25.4;

function makeMargin(
  id: MarginPresetId,
  label: string,
  topMm: number,
  rightMm: number,
  bottomMm: number,
  leftMm: number
): MarginDimensions {
  return {
    id,
    label,
    topMm,
    rightMm,
    bottomMm,
    leftMm,
    topPx: Math.round(topMm * MM_TO_PX),
    rightPx: Math.round(rightMm * MM_TO_PX),
    bottomPx: Math.round(bottomMm * MM_TO_PX),
    leftPx: Math.round(leftMm * MM_TO_PX),
  };
}

export const MARGIN_PRESETS: Record<MarginPresetId, MarginDimensions> = {
  tight: makeMargin('tight', 'Tight', 14, 14, 15, 14),
  normal: makeMargin('normal', 'Normal', 22, 22, 22, 22),
  generous: makeMargin('generous', 'Generous', 28, 30, 28, 30),
};

export interface ThemeMeta {
  id: TypesetThemeId;
  label: string;
  subtitle: string;
}

export const TYPESET_THEMES: ThemeMeta[] = [
  { id: 'swiss', label: 'Swiss', subtitle: 'Grotesk precision, hairline rules' },
  { id: 'manuscript', label: 'Manuscript', subtitle: 'Editorial serif, literary rhythm' },
  { id: 'academic', label: 'Academic', subtitle: 'Numbered headings, LaTeX math' },
  { id: 'technical', label: 'Technical', subtitle: 'Framed code, crisp callouts' },
  { id: 'cv', label: 'Minimal CV', subtitle: 'High-density single-page grid' },
];
