import type { Language } from '../lib/i18n';
import { interpolateGuideCopy, type ChessToMakrukCopy } from '../lib/chessToMakrukUiCopy';
import { GUIDE_STEPS, type Localized } from '../lib/chessToMakrukGuide';

interface ChessToMakrukStepNavProps {
  stepIndex: number;
  progressPercent: number;
  doneSteps: Set<string>;
  lang: Language;
  copy: ChessToMakrukCopy;
  onSelect: (index: number) => void;
}

function pick(value: Localized, lang: Language): string {
  return value[lang];
}

export default function ChessToMakrukStepNav({
  stepIndex,
  progressPercent,
  doneSteps,
  lang,
  copy,
  onSelect,
}: ChessToMakrukStepNavProps) {
  return (
    <section className="mt-7">
      <div className="flex items-center justify-between gap-3 text-xs text-text-dim">
        <span>{interpolateGuideCopy(copy.stepLabel, { current: stepIndex + 1, total: GUIDE_STEPS.length })}</span>
        <span>{progressPercent}%</span>
      </div>
      <div
        role="progressbar"
        aria-label={copy.progress}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progressPercent}
        className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface-hover/70"
      >
        <div
          className="h-full rounded-full bg-accent transition-[width] duration-300"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      <nav aria-label={copy.progress} className="mt-4 flex gap-2 overflow-x-auto pb-1">
        {GUIDE_STEPS.map((guideStep, index) => {
          const active = index === stepIndex;
          const done = doneSteps.has(guideStep.id);
          return (
            <button
              key={guideStep.id}
              type="button"
              onClick={() => onSelect(index)}
              aria-current={active ? 'step' : undefined}
              className={[
                'flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                active
                  ? 'border-accent/60 bg-accent/12 text-text-bright'
                  : done
                    ? 'border-emerald-400/35 bg-emerald-400/8 text-emerald-200/90'
                    : 'border-surface-hover/70 bg-surface-alt/60 text-text-dim hover:border-accent/35 hover:text-text',
              ].join(' ')}
            >
              <span
                aria-hidden
                className={[
                  'flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-bold',
                  done ? 'bg-emerald-400/20 text-emerald-200' : active ? 'bg-accent text-surface' : 'bg-surface-hover/70 text-text-dim',
                ].join(' ')}
              >
                {done ? '✓' : index + 1}
              </span>
              {pick(guideStep.rail, lang)}
            </button>
          );
        })}
      </nav>
    </section>
  );
}
