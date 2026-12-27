import { useEffect, useState } from 'react';

export type BoardActionCaptionData = {
  id: number;
  title: string;
  detail?: string | null;
  tone: 'state' | 'neutral';
};

const CAPTION_VISIBLE_MS = 1700;

export default function BoardActionCaption({ caption }: { caption: BoardActionCaptionData | null }) {
  const [shown, setShown] = useState<BoardActionCaptionData | null>(caption);

  useEffect(() => {
    if (!caption) {
      setShown(null);
      return;
    }
    setShown(caption);
    const timeout = window.setTimeout(() => {
      setShown((current) => (current && current.id === caption.id ? null : current));
    }, CAPTION_VISIBLE_MS);
    return () => window.clearTimeout(timeout);
  }, [caption]);

  if (!shown) return null;

  return (
    <div
      key={shown.id}
      data-testid="board-action-caption"
      data-tone={shown.tone}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center px-4"
    >
      <div
        className={`board-action-caption flex max-w-full flex-col items-center rounded-xl border px-5 py-2.5 text-center shadow-[0_14px_36px_oklch(0.08_0.02_65_/_0.45)] backdrop-blur-md ${
          shown.tone === 'state'
            ? 'border-gold/45 bg-surface/90'
            : 'border-surface-hover bg-surface/92'
        }`}
      >
        <span
          className={`font-display text-lg font-bold uppercase tracking-[0.22em] sm:text-xl ${
            shown.tone === 'state' ? 'text-gold' : 'text-text-bright'
          }`}
        >
          {shown.title}
        </span>
        {shown.detail ? (
          <span className="mt-0.5 text-xs font-medium text-text sm:text-sm">{shown.detail}</span>
        ) : null}
      </div>
    </div>
  );
}
