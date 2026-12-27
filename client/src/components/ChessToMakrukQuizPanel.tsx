import type { Language } from '../lib/i18n';
import { interpolateGuideCopy, type ChessToMakrukCopy } from '../lib/chessToMakrukUiCopy';
import {
  GUIDE_QUIZ_CORRECT,
  GUIDE_QUIZ_OPTIONS,
  type Localized,
} from '../lib/chessToMakrukGuide';

interface ChessToMakrukQuizPanelProps {
  lang: Language;
  copy: ChessToMakrukCopy;
  quizSelected: Set<number>;
  quizResult: 'idle' | 'success' | 'error';
  onToggleQuiz: (index: number) => void;
  onCheckQuiz: () => void;
}

function pick(value: Localized, lang: Language): string {
  return value[lang];
}

function getOptionClass(selected: boolean, showCorrect: boolean, showWrong: boolean): string {
  if (showCorrect) return 'border-emerald-400/60 bg-emerald-400/10 text-emerald-200';
  if (showWrong) return 'border-red-400/60 bg-red-400/10 text-red-200';
  if (selected) return 'border-accent/60 bg-accent/10 text-text-bright';
  return 'border-surface-hover/70 bg-surface/60 text-text hover:border-accent/35 hover:bg-surface-hover/40';
}

export default function ChessToMakrukQuizPanel({
  lang,
  copy,
  quizSelected,
  quizResult,
  onToggleQuiz,
  onCheckQuiz,
}: ChessToMakrukQuizPanelProps) {
  return (
    <div className="mt-6">
      <p className="text-sm font-semibold text-text-bright">{copy.quizTitle}</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {GUIDE_QUIZ_OPTIONS.map((option, index) => {
          const selected = quizSelected.has(index);
          const showCorrect = quizResult === 'success' && selected;
          const showWrong = quizResult === 'error' && selected && !GUIDE_QUIZ_CORRECT.has(index);
          return (
            <button
              key={option.en}
              type="button"
              onClick={() => onToggleQuiz(index)}
              aria-pressed={selected}
              className={`flex min-h-12 items-center gap-3 rounded-lg border px-3 py-2.5 text-left text-sm transition-colors ${getOptionClass(selected, showCorrect, showWrong)}`}
            >
              <span
                aria-hidden
                className={[
                  'flex h-5 w-5 shrink-0 items-center justify-center rounded border text-[11px] font-bold',
                  selected ? 'border-accent bg-accent text-surface' : 'border-surface-hover bg-surface',
                ].join(' ')}
              >
                {selected ? '✓' : ''}
              </span>
              <span>{pick(option, lang)}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={onCheckQuiz}
          disabled={quizSelected.size === 0 || quizResult === 'success'}
          className="button-accent-contrast rounded-md px-5 py-2.5 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-40"
        >
          {quizResult === 'error' ? copy.quizTryAgain : copy.quizCheck}
        </button>
        <span className="text-xs text-text-dim">
          {interpolateGuideCopy(copy.quizSelected, { count: quizSelected.size })}
        </span>
      </div>

      {quizResult === 'success' && (
        <div role="status" className="mt-4 rounded-lg border border-emerald-400/40 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-100">
          {copy.quizCorrect}
        </div>
      )}
      {quizResult === 'error' && (
        <div role="alert" className="mt-4 rounded-lg border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm text-red-100">
          {copy.quizWrong}
        </div>
      )}
    </div>
  );
}
