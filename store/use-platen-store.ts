'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DEFAULT_MARKDOWN } from '@/lib/markdown/sample';
import type {
  HeaderFooterConfig,
  MarginPresetId,
  PaperSizeId,
  TypesetThemeId,
} from '@/lib/pdf/themes/types';

export type UiThemeMode = 'dark' | 'light';
export type ZoomPreset = 'fit' | '75' | '100' | '125';
export type MobileStudioTab = 'edit' | 'preview';

interface PlatenState {
  // UI appearance
  uiTheme: UiThemeMode;
  setUiTheme: (mode: UiThemeMode) => void;
  toggleUiTheme: () => void;

  // Global overlays
  commandOpen: boolean;
  setCommandOpen: (open: boolean) => void;
  shortcutsOpen: boolean;
  setShortcutsOpen: (open: boolean) => void;

  // MD -> PDF Studio document state
  filename: string;
  setFilename: (name: string) => void;
  markdown: string;
  setMarkdown: (content: string) => void;

  // Typeset settings
  typesetTheme: TypesetThemeId;
  setTypesetTheme: (theme: TypesetThemeId) => void;
  paperSize: PaperSizeId;
  setPaperSize: (size: PaperSizeId) => void;
  marginPreset: MarginPresetId;
  setMarginPreset: (preset: MarginPresetId) => void;
  headerFooter: HeaderFooterConfig;
  setHeaderFooter: (patch: Partial<HeaderFooterConfig>) => void;

  // Workspace layout
  splitRatio: number;
  setSplitRatio: (ratio: number) => void;
  previewOnly: boolean;
  togglePreviewOnly: () => void;
  zoom: ZoomPreset;
  setZoom: (zoom: ZoomPreset) => void;
  spreadMode: boolean;
  setSpreadMode: (spread: boolean) => void;
  mobileTab: MobileStudioTab;
  setMobileTab: (tab: MobileStudioTab) => void;
}

export const usePlatenStore = create<PlatenState>()(
  persist(
    (set) => ({
      uiTheme: 'dark',
      setUiTheme: (uiTheme) => set({ uiTheme }),
      toggleUiTheme: () =>
        set((state) => ({ uiTheme: state.uiTheme === 'dark' ? 'light' : 'dark' })),

      commandOpen: false,
      setCommandOpen: (commandOpen) => set({ commandOpen }),
      shortcutsOpen: false,
      setShortcutsOpen: (shortcutsOpen) => set({ shortcutsOpen }),

      filename: 'architecture-notes.md',
      setFilename: (filename) => set({ filename }),
      markdown: DEFAULT_MARKDOWN,
      setMarkdown: (markdown) => set({ markdown }),

      typesetTheme: 'swiss',
      setTypesetTheme: (typesetTheme) => set({ typesetTheme }),
      paperSize: 'a4',
      setPaperSize: (paperSize) => set({ paperSize }),
      marginPreset: 'normal',
      setMarginPreset: (marginPreset) => set({ marginPreset }),
      headerFooter: {
        showPageNumbers: true,
        showRunningHeader: true,
        showExportDate: false,
      },
      setHeaderFooter: (patch) =>
        set((state) => ({ headerFooter: { ...state.headerFooter, ...patch } })),

      splitRatio: 0.48,
      setSplitRatio: (ratio) =>
        set({ splitRatio: Math.min(0.75, Math.max(0.28, ratio)) }),
      previewOnly: false,
      togglePreviewOnly: () => set((state) => ({ previewOnly: !state.previewOnly })),
      zoom: 'fit',
      setZoom: (zoom) => set({ zoom }),
      spreadMode: false,
      setSpreadMode: (spreadMode) => set({ spreadMode }),
      mobileTab: 'edit',
      setMobileTab: (mobileTab) => set({ mobileTab }),
    }),
    {
      name: 'platen-studio-v1',
      partialize: (state) => ({
        uiTheme: state.uiTheme,
        filename: state.filename,
        markdown: state.markdown,
        typesetTheme: state.typesetTheme,
        paperSize: state.paperSize,
        marginPreset: state.marginPreset,
        headerFooter: state.headerFooter,
        splitRatio: state.splitRatio,
        zoom: state.zoom,
      }),
      merge: (persistedState, currentState) => {
        if (!persistedState || typeof persistedState !== 'object') {
          return currentState;
        }
        const raw = persistedState as Partial<PlatenState>;
        const validUiThemes = new Set(['dark', 'light']);
        const validThemes = new Set(['swiss', 'manuscript', 'academic', 'technical', 'cv']);
        const validPapers = new Set(['a4', 'letter']);
        const validMargins = new Set(['tight', 'normal', 'generous']);
        const validZooms = new Set(['fit', '75', '100', '125']);

        return {
          ...currentState,
          uiTheme:
            raw.uiTheme && validUiThemes.has(raw.uiTheme)
              ? raw.uiTheme
              : currentState.uiTheme,
          filename:
            typeof raw.filename === 'string' && raw.filename.trim()
              ? raw.filename
              : currentState.filename,
          markdown:
            typeof raw.markdown === 'string' ? raw.markdown : currentState.markdown,
          typesetTheme:
            raw.typesetTheme && validThemes.has(raw.typesetTheme)
              ? raw.typesetTheme
              : currentState.typesetTheme,
          paperSize:
            raw.paperSize && validPapers.has(raw.paperSize)
              ? raw.paperSize
              : currentState.paperSize,
          marginPreset:
            raw.marginPreset && validMargins.has(raw.marginPreset)
              ? raw.marginPreset
              : currentState.marginPreset,
          headerFooter: {
            ...currentState.headerFooter,
            ...(raw.headerFooter && typeof raw.headerFooter === 'object'
              ? {
                  showPageNumbers:
                    typeof raw.headerFooter.showPageNumbers === 'boolean'
                      ? raw.headerFooter.showPageNumbers
                      : currentState.headerFooter.showPageNumbers,
                  showRunningHeader:
                    typeof raw.headerFooter.showRunningHeader === 'boolean'
                      ? raw.headerFooter.showRunningHeader
                      : currentState.headerFooter.showRunningHeader,
                  showExportDate:
                    typeof raw.headerFooter.showExportDate === 'boolean'
                      ? raw.headerFooter.showExportDate
                      : currentState.headerFooter.showExportDate,
                }
              : {}),
          },
          splitRatio:
            typeof raw.splitRatio === 'number' && Number.isFinite(raw.splitRatio)
              ? Math.min(0.75, Math.max(0.28, raw.splitRatio))
              : currentState.splitRatio,
          zoom:
            raw.zoom && validZooms.has(raw.zoom) ? raw.zoom : currentState.zoom,
        };
      },
    }
  )
);
