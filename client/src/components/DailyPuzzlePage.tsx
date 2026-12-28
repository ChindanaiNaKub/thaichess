import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { GameState, Move, Position } from '@shared/types';
import { getLastMoveForView, getLegalMoves, makeMove } from '@shared/engine';
import { createGameStateFromPuzzle, getForcingMoves, getPliesRemaining, isThemeSatisfied } from '@shared/puzzleSolver';
import { DAILY_PUZZLE_HEARTS, getDailyPuzzleNumber } from '@shared/dailyPuzzle';
import { addDaysToDayKey, toLocalDayKey } from '@shared/dailyStreak';
import { captureProductEvent } from '../lib/analytics';
import { useAuth } from '../lib/auth';
import { applyDailyStreakSummary, useDailyStreak, useQualifyDailyActivity } from '../lib/dailyStreak';
import { completeDailyPuzzleForDay, fetchDailyPuzzleCompletions, getDailyPuzzleForDay } from '../lib/dailyPuzzle';
import { useTranslation } from '../lib/i18n';
import { usePuzzleProgress } from '../lib/puzzleProgress';
import { routes } from '../lib/routes';
import { playCaptureSound, playCheckSound, playGameOverSound, playMoveSound } from '../lib/sounds';
import { useToast } from '../lib/toast';
import Board from './Board';
import { BoardErrorBoundary } from './BoardErrorBoundary';
import Header from './Header';
import { getPublicPuzzleTitle, translatePuzzleContent } from './PuzzleShared';

type DailyStatus = 'playing' | 'solved';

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

export default function DailyPuzzlePage() {
  const { t, lang } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { markPuzzleCompleted } = usePuzzleProgress();
  const qualifyDailyActivity = useQualifyDailyActivity();
  const streak = useDailyStreak();

  const [day] = useState(() => toLocalDayKey());
  const puzzle = useMemo(() => getDailyPuzzleForDay(day), [day]);

  const [gameState, setGameState] = useState<GameState | null>(() => (
    puzzle ? createGameStateFromPuzzle(puzzle) : null
  ));
  const [selectedSquare, setSelectedSquare] = useState<Position | null>(null);
  const [legalMoves, setLegalMoves] = useState<Position[]>([]);
  const [hearts, setHearts] = useState(DAILY_PUZZLE_HEARTS);
  const [status, setStatus] = useState<DailyStatus>('playing');
  const [solvedHearts, setSolvedHearts] = useState<number | null>(null);
  const [wrongMoveNotice, setWrongMoveNotice] = useState<string | null>(null);
  const [completedDays, setCompletedDays] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);
  const autoReplyTimeoutRef = useRef<number | null>(null);
  const heartsRef = useRef(hearts);
  heartsRef.current = hearts;

  const puzzleNumber = getDailyPuzzleNumber(day);
  const alreadySolvedToday = completedDays.includes(day);

  useEffect(() => {
    if (!user) {
      setCompletedDays([]);
      return;
    }
    let cancelled = false;
    void fetchDailyPuzzleCompletions(addDaysToDayKey(day, -6), day).then((days) => {
      if (!cancelled) setCompletedDays(days);
    });
    return () => {
      cancelled = true;
    };
  }, [user, day]);

  useEffect(() => () => {
    if (autoReplyTimeoutRef.current !== null) {
      window.clearTimeout(autoReplyTimeoutRef.current);
    }
  }, []);

  const finishPuzzle = useCallback((heartsLeft: number) => {
    if (!puzzle) return;
    if (autoReplyTimeoutRef.current !== null) {
      window.clearTimeout(autoReplyTimeoutRef.current);
      autoReplyTimeoutRef.current = null;
    }
    setStatus('solved');
    setSolvedHearts(heartsLeft);
    setSelectedSquare(null);
    setLegalMoves([]);
    setWrongMoveNotice(null);
    setCompletedDays(prev => (prev.includes(day) ? prev : [...prev, day]));
    playGameOverSound();
    void markPuzzleCompleted(puzzle.id);
    void captureProductEvent('daily_puzzle_complete', { puzzle_id: puzzle.id, hearts_left: heartsLeft });
    if (user) {
      void completeDailyPuzzleForDay(day, puzzle.id).then((result) => {
        if (result?.streak) applyDailyStreakSummary(result.streak);
      });
    } else {
      void qualifyDailyActivity('daily_puzzle');
    }
  }, [day, markPuzzleCompleted, puzzle, qualifyDailyActivity, user]);

  const queueOpponentReply = useCallback((stateAfterPlayerMove: GameState) => {
    if (!puzzle) return;

    if (isThemeSatisfied(puzzle, stateAfterPlayerMove)) {
      finishPuzzle(heartsRef.current);
      return;
    }

    const replyMoves = getForcingMoves(stateAfterPlayerMove, puzzle);
    if (!replyMoves.length) {
      finishPuzzle(heartsRef.current);
      return;
    }

    const canonicalReply = puzzle.solution[stateAfterPlayerMove.moveHistory.length];
    const replyMove = canonicalReply
      ? replyMoves.find(move =>
        move.from.row === canonicalReply.from.row &&
        move.from.col === canonicalReply.from.col &&
        move.to.row === canonicalReply.to.row &&
        move.to.col === canonicalReply.to.col,
      ) ?? replyMoves[0]
      : replyMoves[0];

    if (autoReplyTimeoutRef.current !== null) {
      window.clearTimeout(autoReplyTimeoutRef.current);
    }
    autoReplyTimeoutRef.current = window.setTimeout(() => {
      autoReplyTimeoutRef.current = null;
      const replyState = makeMove(stateAfterPlayerMove, replyMove.from, replyMove.to);
      if (!replyState) {
        finishPuzzle(heartsRef.current);
        return;
      }

      setGameState(replyState);
      const lastMove = replyState.moveHistory[replyState.moveHistory.length - 1];
      if (replyState.isCheck) playCheckSound();
      else if (lastMove.captured) playCaptureSound();
      else playMoveSound();

      if (isThemeSatisfied(puzzle, replyState)) {
        finishPuzzle(heartsRef.current);
      } else if (!getForcingMoves(replyState, puzzle).length && getPliesRemaining(puzzle, replyState) > 0) {
        finishPuzzle(heartsRef.current);
      }
    }, 260);
  }, [finishPuzzle, puzzle]);

  const registerWrongMove = useCallback((_attemptedMove: Pick<Move, 'from' | 'to'> | null) => {
    if (!puzzle) return;
    const nextHearts = Math.max(0, heartsRef.current - 1);
    setHearts(nextHearts);
    setSelectedSquare(null);
    setLegalMoves([]);
    const explain = puzzle.commonWrongMove
      ? translatePuzzleContent(puzzle.wrongMoveExplanation || puzzle.hint1, t)
      : translatePuzzleContent(puzzle.hint1, t);
    setWrongMoveNotice(
      nextHearts > 0
        ? t('daily.wrong_move', { remaining: nextHearts, hint: explain })
        : t('daily.wrong_move_out_of_hearts', { hint: explain }),
    );
  }, [puzzle, t]);

  const applyCorrectMove = useCallback((from: Position, to: Position) => {
    if (!gameState) return;
    const newState = makeMove(gameState, from, to);
    if (!newState) return;
    setGameState(newState);
    setSelectedSquare(null);
    setLegalMoves([]);
    setWrongMoveNotice(null);

    const lastMove = newState.moveHistory[newState.moveHistory.length - 1];
    if (newState.isCheck) playCheckSound();
    else if (lastMove.captured) playCaptureSound();
    else playMoveSound();

    queueOpponentReply(newState);
  }, [gameState, queueOpponentReply]);

  const handleSquareClick = useCallback((pos: Position) => {
    if (!gameState || !puzzle || status !== 'playing') return;
    if (gameState.turn !== puzzle.sideToMove) return;

    const piece = gameState.board[pos.row][pos.col];
    const playerColor = puzzle.sideToMove;

    if (selectedSquare) {
      const isLegal = legalMoves.some(m => m.row === pos.row && m.col === pos.col);
      if (isLegal) {
        const forcingMoves = getForcingMoves(gameState, puzzle);
        const isCorrect = forcingMoves.some(move =>
          move.from.row === selectedSquare.row &&
          move.from.col === selectedSquare.col &&
          move.to.row === pos.row &&
          move.to.col === pos.col,
        );
        if (isCorrect) {
          applyCorrectMove(selectedSquare, pos);
        } else {
          registerWrongMove({ from: selectedSquare, to: pos });
        }
        return;
      }
    }

    if (piece && piece.color === playerColor) {
      setSelectedSquare(pos);
      setLegalMoves(getLegalMoves(gameState.board, pos));
    } else {
      setSelectedSquare(null);
      setLegalMoves([]);
    }
  }, [applyCorrectMove, gameState, legalMoves, puzzle, registerWrongMove, selectedSquare, status]);

  const handlePieceDrop = useCallback((from: Position, to: Position) => {
    if (!gameState || !puzzle || status !== 'playing') return;
    if (gameState.turn !== puzzle.sideToMove) return;
    const piece = gameState.board[from.row][from.col];
    if (!piece || piece.color !== puzzle.sideToMove) return;

    const legal = getLegalMoves(gameState.board, from);
    if (!legal.some(m => m.row === to.row && m.col === to.col)) return;

    const forcingMoves = getForcingMoves(gameState, puzzle);
    const isCorrect = forcingMoves.some(move =>
      move.from.row === from.row &&
      move.from.col === from.col &&
      move.to.row === to.row &&
      move.to.col === to.col,
    );
    if (isCorrect) {
      applyCorrectMove(from, to);
    } else {
      registerWrongMove({ from, to });
    }
  }, [applyCorrectMove, gameState, puzzle, registerWrongMove, status]);

  const calendarDays = useMemo(() => {
    const days: string[] = [];
    for (let offset = 6; offset >= 0; offset -= 1) {
      days.push(addDaysToDayKey(day, -offset));
    }
    return days;
  }, [day]);

  const weekdayFormatter = useMemo(
    () => new Intl.DateTimeFormat(lang === 'th' ? 'th-TH' : 'en-US', { weekday: 'short' }),
    [lang],
  );

  const buildShareText = useCallback(() => {
    const lines = [`${t('daily.title')} #${puzzleNumber} — ${day}`];
    if (solvedHearts !== null) {
      lines.push('♥'.repeat(solvedHearts) + '♡'.repeat(DAILY_PUZZLE_HEARTS - solvedHearts));
    }
    if (streak && streak.currentStreak > 0) {
      lines.push(t('daily.share_streak_line', { count: streak.currentStreak }));
    }
    lines.push(`${window.location.origin}${routes.dailyPuzzle}`);
    return lines.join('\n');
  }, [day, puzzleNumber, solvedHearts, streak, t]);

  const handleShare = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(buildShareText());
      setCopied(true);
      showToast(t('daily.share_copied'), 'success');
    } catch {
      showToast(t('daily.share_failed'), 'error');
    }
  }, [buildShareText, showToast, t]);

  const sideToMoveLabel = (puzzle?.sideToMove ?? 'white') === 'white' ? t('common.white') : t('common.black');
  const puzzleTitle = puzzle
    ? translatePuzzleContent(
      getPublicPuzzleTitle(puzzle.title).replace(/\s*\([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\)$/i, ''),
      t,
    )
    : '';
  const puzzleTask = puzzle?.objective
    ? translatePuzzleContent(puzzle.objective, t)
    : t('puzzle.find_best', { color: sideToMoveLabel });

  let checkSquare: Position | null = null;
  if (gameState?.isCheck) {
    for (let row = 0; row < 8 && !checkSquare; row += 1) {
      for (let col = 0; col < 8; col += 1) {
        const piece = gameState.board[row][col];
        if (piece && piece.type === 'K' && piece.color === gameState.turn) {
          checkSquare = { row, col };
          break;
        }
      }
    }
  }

  return (
    <div className="bg-surface flex min-h-screen flex-col">
      <Header active="puzzles" subtitle={t('daily.nav')} />

      <main id="main-content" className="flex-1 px-4 py-4 sm:py-6">
        <div className="mx-auto grid w-full max-w-[1200px] gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
          <section className="flex min-h-0 flex-col items-center">
            {puzzle && gameState ? (
              <div className="w-full max-w-[640px]" data-testid="daily-puzzle-board-frame">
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
            ) : (
              <p className="text-sm text-text-dim">{t('daily.unavailable')}</p>
            )}
          </section>

          <aside className="flex w-full flex-col gap-4">
            <section className="ui-card p-4" data-testid="daily-puzzle-panel">
              <div className="flex items-baseline justify-between gap-3">
                <h1 className="text-lg font-bold tracking-tight text-text-bright">{t('daily.title')}</h1>
                <span className="text-xs font-medium text-text-dim">#{puzzleNumber}</span>
              </div>
              <p className="mt-1 text-sm leading-relaxed text-text-dim">
                {t('daily.subtitle', { date: day })}
              </p>

              <div className="mt-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs uppercase tracking-wide text-text-dim">{t('daily.hearts_label')}</p>
                  <div className="mt-1 flex items-center gap-2">
                    <HeartsRow hearts={status === 'solved' && solvedHearts !== null ? solvedHearts : hearts} />
                    <span className="text-sm text-text-dim">
                      {t('daily.hearts_count', {
                        hearts: status === 'solved' && solvedHearts !== null ? solvedHearts : hearts,
                        total: DAILY_PUZZLE_HEARTS,
                      })}
                    </span>
                  </div>
                </div>
                {streak && streak.currentStreak > 0 ? (
                  <div className="text-right">
                    <p className="text-xs uppercase tracking-wide text-text-dim">{t('daily.streak_label')}</p>
                    <p className="mt-1 text-sm font-semibold text-text-bright" data-testid="daily-puzzle-streak">
                      {t('daily.streak_value', { count: streak.currentStreak })}
                    </p>
                  </div>
                ) : null}
              </div>

              {streak?.state === 'paused' ? (
                <p className="mt-3 text-sm text-text-dim">{t('daily.streak_paused', { count: streak.currentStreak })}</p>
              ) : null}

              <div className="mt-4 border-t border-surface-hover/70 pt-3">
                {status === 'solved' ? (
                  <div className="space-y-3" data-testid="daily-puzzle-solved">
                    <div>
                      <h2 className="text-base font-semibold text-text-bright">{t('daily.solved_title')}</h2>
                      <p className="mt-1 text-sm text-text-dim">
                        {t('daily.solved_body', { number: puzzleNumber })}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => { void handleShare(); }}
                        className="button-accent-contrast rounded-lg px-3 py-2 text-sm font-semibold"
                      >
                        {copied ? t('daily.share_again') : t('daily.share')}
                      </button>
                      <button
                        type="button"
                        onClick={() => void navigate(routes.puzzleStreak)}
                        className="ui-btn-secondary rounded-lg px-3 py-2 text-sm"
                      >
                        {t('daily.play_streak')}
                      </button>
                    </div>
                    {!user ? (
                      <div className="rounded-xl border border-gold/25 bg-gold/10 p-4 text-left">
                        <p className="text-sm leading-5 text-text-dim">{t('daily.signin_body')}</p>
                        <button
                          type="button"
                          onClick={() => {
                            void captureProductEvent('streak_cta_click', { source: 'daily_puzzle_solved' });
                            void navigate(routes.login);
                          }}
                          className="mt-3 block w-full rounded-lg button-accent-contrast px-3 py-2 text-center text-sm font-semibold"
                        >
                          {t('daily.signin_cta')}
                        </button>
                      </div>
                    ) : null}
                  </div>
                ) : (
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
                    {!user ? (
                      <p className="mt-3 text-xs leading-relaxed text-text-dim">
                        {t('daily.guest_hint')}{' '}
                        <button
                          type="button"
                          onClick={() => {
                            void captureProductEvent('streak_cta_click', { source: 'daily_puzzle_panel' });
                            void navigate(routes.login);
                          }}
                          className="font-semibold text-primary-light underline-offset-2 hover:underline"
                        >
                          {t('daily.signin_cta')}
                        </button>
                      </p>
                    ) : null}
                  </>
                )}
              </div>
            </section>

            <section className="ui-card p-4" data-testid="daily-puzzle-calendar">
              <h2 className="text-sm font-semibold text-text-bright">{t('daily.week_title')}</h2>
              <p className="mt-1 text-xs text-text-dim">{t('daily.week_desc')}</p>
              <ol className="mt-3 grid grid-cols-7 gap-1.5">
                {calendarDays.map((calendarDay) => {
                  const solved = completedDays.includes(calendarDay);
                  const isToday = calendarDay === day;
                  const date = new Date(`${calendarDay}T00:00:00`);
                  return (
                    <li
                      key={calendarDay}
                      className={`
                        flex flex-col items-center gap-1 rounded-lg border py-2 text-xs
                        ${solved ? 'border-accent/40 bg-accent/10 text-text-bright' : 'border-surface-hover/70 text-text-dim'}
                        ${isToday ? 'ring-1 ring-primary/50' : ''}
                      `}
                      title={calendarDay}
                    >
                      <span className="text-[10px] uppercase tracking-wide">{weekdayFormatter.format(date)}</span>
                      <span className="font-semibold">{date.getDate()}</span>
                      <span className={`h-1.5 w-1.5 rounded-full ${solved ? 'bg-accent' : 'bg-surface-hover'}`} />
                    </li>
                  );
                })}
              </ol>
              {!user ? (
                <p className="mt-3 text-xs text-text-dim">{t('daily.week_guest')}</p>
              ) : null}
            </section>
          </aside>
        </div>
      </main>
    </div>
  );
}
