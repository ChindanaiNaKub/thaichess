import { useMemo } from 'react';
import { getLastMoveForView } from '@shared/engine';
import { DAILY_PUZZLE_HEARTS } from '@shared/dailyPuzzle';
import type { DailyStreakSummary } from '@shared/dailyStreak';
import type { Puzzle } from '@shared/puzzlesRuntime';
import type { DailyPuzzleGame } from '../hooks/useDailyPuzzleGame';
import { useTranslation } from '../lib/i18n';
import Board from './Board';
import { BoardErrorBoundary } from './BoardErrorBoundary';
import CountingMovesLeftBadge from './CountingMovesLeftBadge';

function HeartsRow({ hearts }: { hearts: number }) {
  return (
    <span className="inline-flex items-center gap-0.5 text-base leading-none" aria-hidden="true">
      {Array.from({ length: DAILY_PUZZLE_HEARTS }, (_, index) => (
        <span key={index} className={index < hearts ? 'text-red-500' : 'text-surface-hover'}>
          ♥
        </span>
      ))}
    </span>
  );
}

export function DailyPuzzleBoardSection({ puzzle, game }: { puzzle: Puzzle | null; game: DailyPuzzleGame }) {
  const { t } = useTranslation();
  const { gameState, selectedSquare, legalMoves, status, checkSquare, handleSquareClick, handlePieceDrop } = game;

  if (!puzzle || !gameState) {
    return <p className="text-sm text-text-dim">{t('daily.unavailable')}</p>;
  }

  return (
    <div className="daily-puzzle-board-frame relative w-full max-w-[min(100%,40rem,calc(100dvh-10rem))]" data-testid="daily-puzzle-board-frame">
      <CountingMovesLeftBadge
        counting={gameState.counting}
        className="absolute right-2 top-2 z-10 shadow-sm"
      />
      <BoardErrorBoundary>
        <Board
          key={puzzle.id}
          board={gameState.board}
          className="mx-auto w-full"
          playerColor={puzzle.sideToMove}
          isMyTurn={status === 'playing' && gameState.turn === puzzle.sideToMove}
          legalMoves={legalMoves}
          selectedSquare={selectedSquare}
          lastMove={getLastMoveForView(gameState)}
          isCheck={gameState.isCheck}
          checkSquare={checkSquare}
          onSquareClick={handleSquareClick}
          onPieceDrop={handlePieceDrop}
          disabled={status !== 'playing' || gameState.turn !== puzzle.sideToMove}
        />
      </BoardErrorBoundary>
    </div>
  );
}

interface SolvedSideProps {
  puzzleNumber: number;
  copied: boolean;
  isGuest: boolean;
  onShare: () => void;
  onPlayStreak: () => void;
  onSignIn: (source: string) => void;
}

function DailyPuzzleSolvedSide({ puzzleNumber, copied, isGuest, onShare, onPlayStreak, onSignIn }: SolvedSideProps) {
  const { t } = useTranslation();
  return (
    <div className="space-y-3" data-testid="daily-puzzle-solved">
      <div>
        <h2 className="text-base font-semibold text-text-bright">{t('daily.solved_title')}</h2>
        <p className="mt-1 text-sm text-text-dim">{t('daily.solved_body', { number: puzzleNumber })}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onPlayStreak}
          className="button-accent-contrast min-h-11 px-3 py-2 text-sm font-semibold"
        >
          {t('daily.play_streak')}
        </button>
        <button
          type="button"
          onClick={onShare}
          className="ui-btn-secondary min-h-11 px-3 py-2 text-sm"
        >
          {copied ? t('daily.share_again') : t('daily.share')}
        </button>
      </div>
      {isGuest ? (
        <div className="rounded-xl border border-border bg-surface-alt p-4 text-left">
          <p className="text-sm leading-5 text-text-dim">{t('daily.signin_body')}</p>
          <button
            type="button"
            onClick={() => onSignIn('daily_puzzle_solved')}
            className="mt-3 block w-full ui-btn-secondary min-h-11 px-3 py-2 text-center text-sm font-semibold"
          >
            {t('daily.signin_cta')}
          </button>
        </div>
      ) : null}
    </div>
  );
}

interface PlayingSideProps {
  puzzleTitle: string;
  puzzleTask: string;
  sideToMoveLabel: string;
  wrongMoveNotice: string | null;
  alreadySolvedToday: boolean;
  isGuest: boolean;
  onSignIn: (source: string) => void;
}

function DailyPuzzlePlayingSide({
  puzzleTitle,
  puzzleTask,
  sideToMoveLabel,
  wrongMoveNotice,
  alreadySolvedToday,
  isGuest,
  onSignIn,
}: PlayingSideProps) {
  const { t } = useTranslation();
  return (
    <>
      <p className="text-sm font-semibold text-text-bright">{puzzleTitle}</p>
      <p className="mt-1 text-sm leading-relaxed text-text-dim">
        {t('daily.to_move', { color: sideToMoveLabel })}
        {' · '}
        {puzzleTask}
      </p>
      {wrongMoveNotice ? (
        <p className="mt-3 text-sm leading-relaxed text-red-400" data-testid="daily-puzzle-wrong">
          {wrongMoveNotice}
        </p>
      ) : null}
      {alreadySolvedToday ? (
        <p className="mt-3 text-xs text-text-dim">{t('daily.already_solved_today')}</p>
      ) : null}
      {isGuest ? (
        <p className="mt-3 text-xs leading-relaxed text-text-dim">
          {t('daily.guest_hint')}{' '}
          <button
            type="button"
            onClick={() => onSignIn('daily_puzzle_panel')}
            className="ui-tap font-semibold text-primary-light underline-offset-2 hover:underline"
          >
            {t('daily.signin_cta')}
          </button>
        </p>
      ) : null}
    </>
  );
}

export interface DailyPuzzleSummaryPanelProps {
  day: string;
  puzzleNumber: number;
  puzzleTitle: string;
  puzzleTask: string;
  sideToMoveLabel: string;
  status: DailyPuzzleGame['status'];
  hearts: number;
  solvedHearts: number | null;
  wrongMoveNotice: string | null;
  alreadySolvedToday: boolean;
  streak: DailyStreakSummary | null;
  copied: boolean;
  isGuest: boolean;
  onShare: () => void;
  onPlayStreak: () => void;
  onSignIn: (source: string) => void;
}

export function DailyPuzzleSummaryPanel(props: DailyPuzzleSummaryPanelProps) {
  const { t, lang } = useTranslation();
  const displayedHearts = props.status === 'solved' && props.solvedHearts !== null ? props.solvedHearts : props.hearts;
  const formattedDay = useMemo(() => {
    const date = new Date(`${props.day}T00:00:00`);
    if (Number.isNaN(date.getTime())) return props.day;
    return new Intl.DateTimeFormat(lang === 'th' ? 'th-TH' : 'en-US', { dateStyle: 'medium' }).format(date);
  }, [props.day, lang]);

  return (
    <section className="ui-card p-4" data-testid="daily-puzzle-panel">
      <div className="flex items-baseline justify-between gap-3">
        <h1 className="text-lg font-bold tracking-tight text-text-bright">{t('daily.title')}</h1>
        <span className="text-xs font-medium text-text-dim">#{props.puzzleNumber}</span>
      </div>
      <p className="mt-1 text-sm leading-relaxed text-text-dim">
        {t('daily.subtitle', { date: formattedDay })}
      </p>

      <div className="mt-4 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-wide text-text-dim">{t('daily.hearts_label')}</p>
          <div className="mt-1 flex items-center gap-2">
            <HeartsRow hearts={displayedHearts} />
            <span className="text-sm text-text-dim">
              {t('daily.hearts_count', { hearts: displayedHearts, total: DAILY_PUZZLE_HEARTS })}
            </span>
          </div>
          <p className="mt-1 text-xs text-text-dim">{t('daily.hearts_help')}</p>
        </div>
        {props.streak && props.streak.currentStreak > 0 ? (
          <div className="text-right">
            <p className="text-xs uppercase tracking-wide text-text-dim">{t('daily.streak_label')}</p>
            <p className="mt-1 text-sm font-semibold text-text-bright" data-testid="daily-puzzle-streak">
              {t('daily.streak_value', { count: props.streak.currentStreak })}
            </p>
          </div>
        ) : null}
      </div>

      {props.streak?.state === 'paused' ? (
        <p className="mt-3 text-sm text-text-dim">{t('daily.streak_paused', { count: props.streak.currentStreak })}</p>
      ) : null}

      <div className="mt-4 border-t border-border pt-3">
        {props.status === 'solved' ? (
          <DailyPuzzleSolvedSide
            puzzleNumber={props.puzzleNumber}
            copied={props.copied}
            isGuest={props.isGuest}
            onShare={props.onShare}
            onPlayStreak={props.onPlayStreak}
            onSignIn={props.onSignIn}
          />
        ) : (
          <DailyPuzzlePlayingSide
            puzzleTitle={props.puzzleTitle}
            puzzleTask={props.puzzleTask}
            sideToMoveLabel={props.sideToMoveLabel}
            wrongMoveNotice={props.wrongMoveNotice}
            alreadySolvedToday={props.alreadySolvedToday}
            isGuest={props.isGuest}
            onSignIn={props.onSignIn}
          />
        )}
      </div>
    </section>
  );
}

interface DailyPuzzleCalendarProps {
  days: string[];
  completedDays: string[];
  today: string;
  weekdayFormatter: Intl.DateTimeFormat;
  isGuest: boolean;
}

export function DailyPuzzleCalendarSection({ days, completedDays, today, weekdayFormatter, isGuest }: DailyPuzzleCalendarProps) {
  const { t } = useTranslation();
  const completedSet = useMemo(() => new Set(completedDays), [completedDays]);

  return (
    <section className="ui-card p-4" data-testid="daily-puzzle-calendar">
      <h2 className="text-sm font-semibold text-text-bright">{t('daily.week_title')}</h2>
      <p className="mt-1 text-xs text-text-dim">{t('daily.week_desc')}</p>
      <ol className="mt-3 grid grid-cols-7 gap-1.5">
        {days.map((calendarDay) => {
          const solved = completedSet.has(calendarDay);
          const isToday = calendarDay === today;
          const date = new Date(`${calendarDay}T00:00:00`);
          return (
            <li
              key={calendarDay}
              className={`
                flex flex-col items-center gap-1 rounded-lg border py-2 text-xs
                ${solved ? 'border-accent/40 bg-accent/10 text-text-bright' : 'border-border text-text-dim'}
                ${isToday ? 'ring-1 ring-primary/50' : ''}
              `}
              title={calendarDay}
            >
              <span className="text-[0.625rem] uppercase tracking-wide">{weekdayFormatter.format(date)}</span>
              <span className="font-semibold">{date.getDate()}</span>
              <span className={`h-1.5 w-1.5 rounded-full ${solved ? 'bg-accent' : 'bg-surface-hover'}`} />
            </li>
          );
        })}
      </ol>
      {isGuest ? (
        <p className="mt-3 text-xs text-text-dim">{t('daily.week_guest')}</p>
      ) : null}
    </section>
  );
}
