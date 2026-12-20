import type { Metadata } from 'next';
import { Geist, Geist_Mono, Newsreader, Instrument_Serif } from 'next/font/google';
import { MotionConfig } from 'motion/react';
import { ThemeSync } from '@/components/shell/theme-sync';
import { Header } from '@/components/shell/header';
import { CommandMenu } from '@/components/shell/command-menu';
import { ShortcutsModal } from '@/components/shell/shortcuts-modal';
import 'katex/dist/katex.min.css';
import './globals.css';

const geist = Geist({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-geist',
});

const geistMono = Geist_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-geist-mono',
});

const newsreader = Newsreader({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  style: ['normal', 'italic'],
  variable: '--font-newsreader',
});

const instrumentSerif = Instrument_Serif({
  subsets: ['latin'],
  weight: ['400'],
  style: ['normal', 'italic'],
  variable: '--font-instrument-serif',
});

export const metadata: Metadata = {
  title: 'Platen — Typeset and compress. Nothing else.',
  description:
    'Local-first Markdown-to-PDF typesetting studio and vector-preserving PDF compressor. Zero uploads, zero cookies, crisp vector output.',
  openGraph: {
    title: 'Platen — Typeset and compress. Nothing else.',
    description:
      'Local-first Markdown-to-PDF typesetting studio and vector-preserving PDF compressor.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Platen — Typeset and compress. Nothing else.',
    description:
      'Local-first Markdown-to-PDF typesetting studio and vector-preserving PDF compressor.',
  },
};

const themeInitScript = `
(function() {
  try {
    var saved = localStorage.getItem('platen-theme');
    var mode = saved === 'light' ? 'light' : 'dark';
    var root = document.documentElement;
    if (mode === 'dark') {
      root.classList.add('dark');
      root.style.colorScheme = 'dark';
    } else {
      root.classList.remove('dark');
      root.style.colorScheme = 'light';
    }
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`dark ${geist.variable} ${geistMono.variable} ${newsreader.variable} ${instrumentSerif.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body
        className="min-h-dvh bg-[var(--bg-canvas)] text-[var(--text-primary)] font-sans antialiased"
        suppressHydrationWarning
      >
        <div
          aria-hidden="true"
          className="platen-grain fixed inset-0 z-0"
        />
        <MotionConfig reducedMotion="user">
          <ThemeSync />
          <div className="relative z-10 flex min-h-dvh flex-col">
            <Header />
            {children}
          </div>
          <CommandMenu />
          <ShortcutsModal />
        </MotionConfig>
      </body>
    </html>
  );
}
