import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from './i18n';

export type CelebrationKind = 'puzzle' | 'daily' | 'lesson' | 'win';

interface CelebrationContextValue {
  celebrate: (kind: CelebrationKind) => void;
}

const NOOP_CONTEXT: CelebrationContextValue = { celebrate: () => {} };
const CelebrationContext = createContext<CelebrationContextValue>(NOOP_CONTEXT);

const CELEBRATION_DURATION_MS = 2600;

const COPY_KEYS: Record<CelebrationKind, { title: string; body: string }> = {
  puzzle: { title: 'celebration.puzzle_title', body: 'celebration.puzzle_body' },
  daily: { title: 'celebration.daily_title', body: 'celebration.daily_body' },
  lesson: { title: 'celebration.lesson_title', body: 'celebration.lesson_body' },
  win: { title: 'celebration.win_title', body: 'celebration.win_body' },
};

export function CelebrationProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const [active, setActive] = useState<{ kind: CelebrationKind; id: number } | null>(null);
  const timerRef = useRef<number | null>(null);
  const counterRef = useRef(0);

  const dismiss = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setActive(null);
  }, []);

  const celebrate = useCallback((kind: CelebrationKind) => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    counterRef.current += 1;
    setActive({ kind, id: counterRef.current });
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      setActive(null);
    }, CELEBRATION_DURATION_MS);
  }, []);

  useEffect(() => () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
  }, []);

  const value = useMemo<CelebrationContextValue>(() => ({ celebrate }), [celebrate]);
  const copy = active ? COPY_KEYS[active.kind] : null;

  return (
    <CelebrationContext.Provider value={value}>
      {children}
      {active && copy ? (
        <div
          key={active.id}
          role="status"
          aria-live="polite"
          data-testid="celebration-toast"
          data-celebration-kind={active.kind}
          className="fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-1/2 z-[60] flex w-[min(92vw,22rem)] -translate-x-1/2 items-start gap-3 rounded-xl border border-accent/40 bg-surface-alt px-4 py-3 text-left shadow-[0_18px_40px_rgba(0,0,0,0.35)] animate-slideUp"
        >
          <span aria-hidden="true" className="text-xl leading-none">✦</span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-text-bright">{t(copy.title)}</p>
            <p className="mt-0.5 text-xs leading-5 text-text-dim">{t(copy.body)}</p>
          </div>
          <button
            type="button"
            onClick={dismiss}
            aria-label={t('celebration.dismiss')}
            className="rounded-md px-2 py-1 text-xs font-semibold text-text-dim transition-colors hover:bg-surface-hover hover:text-text-bright"
          >
            ✕
          </button>
        </div>
      ) : null}
    </CelebrationContext.Provider>
  );
}

export function useCelebration(): CelebrationContextValue {
  return useContext(CelebrationContext);
}
