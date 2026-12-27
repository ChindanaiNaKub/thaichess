import type { Language } from '../lib/i18n';
import { interpolateGuideCopy, type ChessToMakrukCopy } from '../lib/chessToMakrukUiCopy';
import { GUIDE_COUNTING_LIMITS, type Localized } from '../lib/chessToMakrukGuide';

interface ChessToMakrukCountingPanelProps {
  lang: Language;
  copy: ChessToMakrukCopy;
  countdown: number | null;
  onStartCountdown: () => void;
}

function pick(value: Localized, lang: Language): string {
  return value[lang];
}

function getCountdownMessage(countdown: number | null, copy: ChessToMakrukCopy): string {
  if (countdown === null) return copy.countingDemoText;
  if (countdown === 0) return copy.countingDone;
  return interpolateGuideCopy(copy.countingRunning, { moves: countdown });
}

export default function ChessToMakrukCountingPanel({
  lang,
  copy,
  countdown,
  onStartCountdown,
}: ChessToMakrukCountingPanelProps) {
  const countdownDone = countdown === 0;
  return (
    <div className="mt-6">
      <div className="overflow-hidden rounded-xl border border-surface-hover/70">
        <div className="border-b border-surface-hover/60 bg-surface/60 px-4 py-3">
          <p className="text-sm font-semibold text-text-bright">{copy.countingTableTitle}</p>
          <p className="mt-0.5 text-xs text-text-dim">{copy.countingTableNote}</p>
        </div>
        <ul className="grid grid-cols-2 divide-surface-hover/50 sm:grid-cols-3 sm:divide-x">
          {GUIDE_COUNTING_LIMITS.map((entry) => (
            <li key={entry.moves} className="flex items-baseline justify-between gap-2 px-4 py-3">
              <span className="text-xs leading-5 text-text">{pick(entry.pieces, lang)}</span>
              <span className="font-display text-lg font-bold text-text-bright">{entry.moves}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-5 rounded-xl border border-surface-hover/70 bg-surface/40 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-semibold text-text-bright">{getCountdownMessage(countdown, copy)}</p>
          <button
            type="button"
            onClick={onStartCountdown}
            className="ui-btn-secondary px-4 py-2 text-xs"
          >
            {countdown !== null && countdownDone ? copy.countingAgain : copy.countingStart}
          </button>
        </div>
        <div className="mt-4 grid grid-cols-[repeat(16,minmax(0,1fr))] gap-1" aria-hidden>
          {Array.from({ length: 16 }, (_, index) => (
            <span
              key={index}
              className={[
                'h-2.5 rounded-full transition-colors duration-150',
                countdown === null || index < countdown
                  ? 'bg-accent/75'
                  : 'bg-surface-hover/80',
              ].join(' ')}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
