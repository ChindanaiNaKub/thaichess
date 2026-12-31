import type { PieceColor } from '@shared/types';
import PieceSVG from './PieceSVG';

interface MobileBottomSheetProps {
  sideChoice: PieceColor | 'random';
  onSideChange: (_side: PieceColor | 'random') => void;
  onPlay: () => void;
  t: (_key: string, _params?: Record<string, string | number>) => string;
}

function sideButtonClass(active: boolean) {
  return active ? 'ui-choice ui-choice-selected' : 'ui-choice bg-surface-alt/85';
}

export default function MobileBottomSheet({
  sideChoice,
  onSideChange,
  onPlay,
  t,
}: MobileBottomSheetProps) {
  return (
    <div className="fixed bottom-0 left-0 right-0 z-50">
      <div className="rounded-t-2xl border-x border-t border-border bg-surface/95 px-5 pb-4 pt-3 backdrop-blur-lg">
        <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-surface-hover" aria-hidden="true" />
        <fieldset className="mb-3 min-w-0 border-0 p-0">
          <legend className="mb-2 block text-xs font-medium text-text-dim">{t('bot.play_as')}</legend>
          <div className="grid grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => onSideChange('white')}
              aria-pressed={sideChoice === 'white'}
              className={`flex min-h-[64px] flex-col items-center justify-center gap-1.5 rounded-xl border px-2 py-2 font-medium transition-colors ${sideButtonClass(sideChoice === 'white')}`}
            >
              <PieceSVG type="K" color="white" size={28} />
              <span className="text-sm">{t('common.white')}</span>
            </button>
            <button
              type="button"
              onClick={() => onSideChange('random')}
              aria-pressed={sideChoice === 'random'}
              className={`flex min-h-[64px] flex-col items-center justify-center gap-1.5 rounded-xl border px-2 py-2 font-medium transition-colors ${sideButtonClass(sideChoice === 'random')}`}
            >
              <span className="text-2xl" aria-hidden="true">?</span>
              <span className="text-sm">{t('bot.random')}</span>
            </button>
            <button
              type="button"
              onClick={() => onSideChange('black')}
              aria-pressed={sideChoice === 'black'}
              className={`flex min-h-[64px] flex-col items-center justify-center gap-1.5 rounded-xl border px-2 py-2 font-medium transition-colors ${sideButtonClass(sideChoice === 'black')}`}
            >
              <PieceSVG type="K" color="black" size={28} />
              <span className="text-sm">{t('common.black')}</span>
            </button>
          </div>
        </fieldset>

        <button
          type="button"
          onClick={onPlay}
          data-testid="start-game-button"
          className="button-accent-contrast flex w-full items-center justify-center gap-2 px-6 py-4 text-lg font-bold"
        >
          <span aria-hidden="true">▶</span>
          <span>{t('bot.start')}</span>
        </button>
      </div>
    </div>
  );
}
