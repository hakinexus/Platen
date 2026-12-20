'use client';

import { useEffect } from 'react';
import { usePlatenStore } from '@/store/use-platen-store';

export function ThemeSync() {
  const uiTheme = usePlatenStore((s) => s.uiTheme);

  useEffect(() => {
    const root = document.documentElement;
    if (uiTheme === 'dark') {
      root.classList.add('dark');
      root.style.colorScheme = 'dark';
    } else {
      root.classList.remove('dark');
      root.style.colorScheme = 'light';
    }
    try {
      localStorage.setItem('platen-theme', uiTheme);
    } catch {
      // ignore storage errors
    }
  }, [uiTheme]);

  return null;
}
