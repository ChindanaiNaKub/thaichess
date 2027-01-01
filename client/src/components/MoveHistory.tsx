import { useRef, useEffect, type ReactNode } from 'react';
import type { Move, Board } from '@shared/types';
import { formatPlayedMove as formatMove } from '@shared/engine';
import { useTranslation } from '../lib/i18n';

interface MoveHistoryProps {
  moves: Move[];
  initialBoard: Board;
  currentMoveIndex?: number;
  onMoveClick?: (index: number) => void;
  /** Quiet helper line pinned under the move list (e.g. arrow-key hint). */
  hint?: ReactNode;
  /** Let the card take the rail's leftover height so the column bottom lines up with the board. */
  fill?: boolean;
}

/** Rail card shared by every side-panel block: one radius, one surface. */
const RAIL_CARD_CLASS =
  'flex flex-col overflow-hidden rounded-2xl border border-surface-hover/70 bg-surface-alt/85';

const NAV_BUTTON_CLASS =
  'flex h-8 items-center justify-center rounded-lg border border-surface-hover/70 bg-surface text-text-dim transition-colors hover:border-surface-hover hover:bg-surface-hover hover:text-text-bright';

const NAV_ICONS = {
  first: ['M8 3.5 3.5 8 8 12.5', 'M12.5 3.5 8 8l4.5 4.5'],
  previous: ['M9.5 3.5 5 8l4.5 4.5'],
  next: ['M6.5 3.5 11 8l-4.5 4.5'],
  last: ['M3.5 3.5 8 8l-4.5 4.5', 'M8 3.5 12.5 8 8 12.5'],
} as const;

function NavIcon({ paths }: { paths: readonly string[] }) {
  return (
    <svg
      viewBox="0 0 16 16"
      width="14"
      height="14"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

export default function MoveHistory({
  moves,
  currentMoveIndex,
  onMoveClick,
  hint = null,
  fill = false,
}: MoveHistoryProps) {
  const { t } = useTranslation();
  const scrollRef = useRef<HTMLDivElement>(null);
  const activeMoveRef = useRef<HTMLButtonElement>(null);

  const activeIndex = currentMoveIndex ?? moves.length - 1;

  const movePairs: { num: number; white: string; black?: string; whiteIdx: number; blackIdx: number }[] = [];

  for (let i = 0; i < moves.length; i += 2) {
    const whiteMove = moves[i];
    const blackMove = moves[i + 1];

    movePairs.push({
      num: Math.floor(i / 2) + 1,
      white: formatMove(whiteMove),
      black: blackMove ? formatMove(blackMove) : undefined,
      whiteIdx: i,
      blackIdx: i + 1,
    });
  }

  useEffect(() => {
    if (activeMoveRef.current && scrollRef.current) {
      const scrollContainer = scrollRef.current;
      const activeMove = activeMoveRef.current;
      const moveTop = activeMove.offsetTop;
      const moveBottom = moveTop + activeMove.offsetHeight;
      const visibleTop = scrollContainer.scrollTop;
      const visibleBottom = visibleTop + scrollContainer.clientHeight;

      if (moveTop < visibleTop) {
        scrollContainer.scrollTop = moveTop;
      } else if (moveBottom > visibleBottom) {
        scrollContainer.scrollTop = moveBottom - scrollContainer.clientHeight;
      }
    }
  }, [activeIndex]);

  return (
    <div
      className={`${RAIL_CARD_CLASS} ${fill ? 'min-h-[150px] grow' : 'shrink-0'}`}
      style={{ overflowAnchor: 'none' }}
    >
      <div className="flex items-center justify-between gap-2 border-b border-surface-hover/60 px-3.5 py-2.5">
        <h3 className="text-[0.8rem] font-semibold tracking-tight text-text-bright">{t('moves.title')}</h3>
        {movePairs.length > 0 ? (
          <span
            className="rounded-full border border-surface-hover/70 bg-surface px-2 py-0.5 text-[0.68rem] font-semibold tabular-nums text-text-dim"
            aria-hidden="true"
          >
            {moves.length}
          </span>
        ) : null}
      </div>
      <div
        ref={scrollRef}
        className={`overflow-y-auto px-1.5 py-1.5 ${
          fill ? 'min-h-0 flex-1' : 'max-h-[176px] min-h-[104px] lg:max-h-[168px]'
        }`}
        style={{ overflowAnchor: 'none' }}
      >
        {movePairs.length === 0 ? (
          <div className="flex min-h-[92px] items-center justify-center text-xs text-text-dim">
            {t('moves.empty')}
          </div>
        ) : (
          <div className="grid grid-cols-[24px_minmax(0,1fr)_minmax(0,1fr)] items-center gap-x-1 text-sm lg:text-[13px]">
            {movePairs.map(({ num, white, black, whiteIdx, blackIdx }) => (
              <div key={num} className="contents">
                <span className="px-1 text-right text-[0.7rem] font-semibold tabular-nums text-text-dim">
                  {num}.
                </span>
                <button
                  type="button"
                  ref={activeIndex === whiteIdx ? activeMoveRef : undefined}
                  className={`bg-transparent border-0 px-2 py-1 text-left font-mono text-text-bright truncate whitespace-nowrap transition-colors ${
                    activeIndex === whiteIdx ? 'move-active' : 'move-clickable'
                  }`}
                  onClick={() => onMoveClick?.(whiteIdx)}
                  title={white}
                >
                  {white}
                </button>
                <button
                  type="button"
                  ref={activeIndex === blackIdx ? activeMoveRef : undefined}
                  className={`bg-transparent border-0 px-2 py-1 text-left font-mono text-text-bright truncate whitespace-nowrap transition-colors ${
                    black
                      ? activeIndex === blackIdx ? 'move-active' : 'move-clickable'
                      : ''
                  }`}
                  onClick={() => black && onMoveClick?.(blackIdx)}
                  title={black}
                  disabled={!black}
                >
                  {black || ''}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {onMoveClick && (
        <div className="grid grid-cols-4 gap-1 border-t border-surface-hover/60 px-2.5 py-2">
          {moves.length > 0 ? (
            <>
              <button
                type="button"
                onClick={() => onMoveClick(-1)}
                className={NAV_BUTTON_CLASS}
                title={t('moves.first_position')}
                aria-label={t('moves.first_position')}
              >
                <NavIcon paths={NAV_ICONS.first} />
              </button>
              <button
                type="button"
                onClick={() => onMoveClick(Math.max(-1, activeIndex - 1))}
                className={NAV_BUTTON_CLASS}
                title={t('moves.previous_move')}
                aria-label={t('moves.previous_move')}
              >
                <NavIcon paths={NAV_ICONS.previous} />
              </button>
              <button
                type="button"
                onClick={() => onMoveClick(Math.min(moves.length - 1, activeIndex + 1))}
                className={NAV_BUTTON_CLASS}
                title={t('moves.next_move')}
                aria-label={t('moves.next_move')}
              >
                <NavIcon paths={NAV_ICONS.next} />
              </button>
              <button
                type="button"
                onClick={() => onMoveClick(moves.length - 1)}
                className={NAV_BUTTON_CLASS}
                title={t('moves.last_move')}
                aria-label={t('moves.last_move')}
              >
                <NavIcon paths={NAV_ICONS.last} />
              </button>
            </>
          ) : (
            <div aria-hidden="true" className="col-span-4 h-8" />
          )}
        </div>
      )}

      {hint ? (
        <div className="border-t border-surface-hover/60 px-3 py-1.5 text-center text-[0.7rem] leading-tight text-text-dim">
          {hint}
        </div>
      ) : null}
    </div>
  );
}
