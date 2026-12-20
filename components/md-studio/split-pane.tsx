'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

interface SplitPaneProps {
  left: React.ReactNode;
  right: React.ReactNode;
  ratio: number;
  onRatioChange: (ratio: number) => void;
  previewOnly?: boolean;
}

export function SplitPane({
  left,
  right,
  ratio,
  onRatioChange,
  previewOnly = false,
}: SplitPaneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);

  const onPointerMove = useCallback(
    (e: PointerEvent) => {
      if (!dragging || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      if (rect.width <= 0) return;
      const next = (e.clientX - rect.left) / rect.width;
      onRatioChange(Math.min(0.75, Math.max(0.28, next)));
    },
    [dragging, onRatioChange]
  );

  const onPointerUp = useCallback(() => {
    setDragging(false);
  }, []);

  useEffect(() => {
    if (!dragging) return;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    return () => {
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, [dragging, onPointerMove, onPointerUp]);

  if (previewOnly) {
    return (
      <div
        ref={containerRef}
        className="flex h-full min-h-0 w-full flex-1 overflow-hidden"
      >
        <div className="min-w-0 flex-1 overflow-hidden">{right}</div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="flex h-full min-h-0 w-full flex-1 overflow-hidden">
      <div
        className="h-full min-h-0 min-w-0 shrink-0 overflow-hidden"
        style={{ width: `${ratio * 100}%` }}
      >
        {left}
      </div>

      {/* Draggable 1px hairline split handle */}
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize editor and preview panes"
        aria-valuemin={28}
        aria-valuemax={75}
        aria-valuenow={Math.round(ratio * 100)}
        tabIndex={0}
        onPointerDown={() => setDragging(true)}
        onDoubleClick={() => onRatioChange(0.5)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') {
            e.preventDefault();
            onRatioChange(Math.max(0.28, ratio - 0.03));
          }
          if (e.key === 'ArrowRight') {
            e.preventDefault();
            onRatioChange(Math.min(0.75, ratio + 0.03));
          }
        }}
        className="group relative z-20 flex w-[1px] shrink-0 cursor-col-resize items-center justify-center bg-[var(--border-hairline)] focus-visible:outline-none"
      >
        {/* Wider invisible hit zone for effortless grabbing */}
        <span className="absolute inset-y-0 -left-[5px] -right-[5px]" />
        {/* Hairline vermilion highlight on hover/drag */}
        <span
          className={`absolute inset-y-0 w-[2px] transition-opacity duration-150 ${
            dragging
              ? 'bg-[var(--accent-vermilion)] opacity-100'
              : 'bg-[var(--accent-vermilion)] opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'
          }`}
        />
      </div>

      <div className="h-full min-h-0 min-w-0 flex-1 overflow-hidden">{right}</div>
    </div>
  );
}
