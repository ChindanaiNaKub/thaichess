import type { ReactNode } from 'react';
import type { PieceColor } from '@shared/types';
import PieceSVG from './PieceSVG';

interface MobileBottomSheetProps {
  sideChoice: PieceColor | 'random';
  onSideChange: (_side: PieceColor | 'random') => void;
  onPlay: () => void;
  timeControlPicker?: ReactNode;
  t: (_key: string, _params?: Record<string, string | number>) => string;
}

function sideButtonClass(active: boolean) {
  return active ? 'ui-choice ui-choice-selected' : 'ui-choice bg-surface-alt/85';
}

const compactSideButtonClass = '[@media(max-height:520px)]:min-h-11 [@media(max-height:520px)]:flex-row [@media(max-height:520px)]:gap-1 [@media(max-height:520px)]:px-1 [@media(max-height:520px)]:py-1';
const compactLabelClass = '[@media(max-height:520px)]:text-xs';
const compactIconClass = '[@media(max-height:520px)]:hidden';

export default function MobileBottomSheet({
  sideChoice,
  onSideChange,
  onPlay,
  timeControlPicker,
  t,
}: MobileBottomSheetProps) {
  return (
    <div data-testid="bot-bottom-sheet" className="fixed bottom-0 left-0 right-0 z-50">
      <div className="max-h-[70dvh] overflow-y-auto overscroll-contain rounded-t-2xl border-x border-t border-border bg-surface/95 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-lg [@media(max-height:520px)]:px-4 [@media(max-height:520px)]:pt-2">
        <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-surface-hover [@media(max-height:520px)]:hidden" aria-hidden="true" />
        <div className="[@media(max-height:520px)]:flex [@media(max-height:520px)]:flex-wrap [@media(max-height:520px)]:items-center [@media(max-height:520px)]:gap-3">
          <fieldset className="mb-3 min-w-0 border-0 p-0 [@media(max-height:520px)]:mb-0 [@media(max-height:520px)]:flex-1">
            <legend className="mb-2 block text-xs font-medium text-text-dim [@media(max-height:520px)]:sr-only">{t('bot.play_as')}</legend>
            <div className="grid grid-cols-3 gap-2.5 [@media(max-height:520px)]:gap-1.5">
              <button
                type="button"
                onClick={() => onSideChange('white')}
                aria-pressed={sideChoice === 'white'}
                className={`flex min-h-[64px] flex-col items-center justify-center gap-1.5 rounded-xl border px-2 py-2 font-medium transition-colors ${compactSideButtonClass} ${sideButtonClass(sideChoice === 'white')}`}
              >
                <span className={compactIconClass}>
                  <PieceSVG type="K" color="white" size={28} />
                </span>
                <span className={`text-sm ${compactLabelClass}`}>{t('common.white')}</span>
              </button>
              <button
                type="button"
                onClick={() => onSideChange('random')}
                aria-pressed={sideChoice === 'random'}
                className={`flex min-h-[64px] flex-col items-center justify-center gap-1.5 rounded-xl border px-2 py-2 font-medium transition-colors ${compactSideButtonClass} ${sideButtonClass(sideChoice === 'random')}`}
              >
                <span className={`text-2xl ${compactIconClass}`} aria-hidden="true">?</span>
                <span className={`text-sm ${compactLabelClass}`}>{t('bot.random')}</span>
              </button>
              <button
                type="button"
                onClick={() => onSideChange('black')}
                aria-pressed={sideChoice === 'black'}
                className={`flex min-h-[64px] flex-col items-center justify-center gap-1.5 rounded-xl border px-2 py-2 font-medium transition-colors ${compactSideButtonClass} ${sideButtonClass(sideChoice === 'black')}`}
              >
                <span className={compactIconClass}>
                  <PieceSVG type="K" color="black" size={28} />
                </span>
                <span className={`text-sm ${compactLabelClass}`}>{t('common.black')}</span>
              </button>
            </div>
          </fieldset>

          {timeControlPicker && (
            <div className="mb-3 [@media(max-height:520px)]:mb-0 [@media(max-height:520px)]:w-28">
              {timeControlPicker}
            </div>
          )}

          <button
            type="button"
            onClick={onPlay}
            data-testid="start-game-button"
            className="button-accent-contrast flex w-full items-center justify-center gap-2 px-6 py-4 text-lg font-bold [@media(max-height:520px)]:w-auto [@media(max-height:520px)]:shrink-0 [@media(max-height:520px)]:px-4 [@media(max-height:520px)]:py-2.5 [@media(max-height:520px)]:text-base"
          >
            <span aria-hidden="true">▶</span>
            <span>{t('bot.start')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
