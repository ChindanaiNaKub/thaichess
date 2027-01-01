import { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import type { Position, Move, GameState } from '@shared/types';
import { getLegalMoves, makeMove } from '@shared/engine';
import { ALL_PUZZLES, PUZZLES } from '@shared/puzzlesRuntime';
import { createGameStateFromPuzzle, getForcingMoves, getPliesRemaining, isThemeSatisfied } from '@shared/puzzleSolver';
import { playMoveSound, playCaptureSound, playCheckSound, playGameOverSound } from '../lib/sounds';
import { useTranslation } from '../lib/i18n';
import { useCelebration } from '../lib/celebration';
import { usePuzzleProgress } from '../lib/puzzleProgress';
import { useAuth } from '../lib/auth';
import { captureProductEvent } from '../lib/analytics';
import { readLocalStorage, writeLocalStorage } from '../lib/safeStorage';
import { pickRandomPuzzleId, rememberRandomPuzzleVisit } from '../lib/randomPuzzles';
import { getGameCountingLabel } from './gamePageHelpers';
import { puzzleRoute, routes } from '../lib/routes';
import { BoardErrorBoundary } from './BoardErrorBoundary';
import BoardActionCaption, { type BoardActionCaptionData } from './BoardActionCaption';
import CountingMovesLeftBadge from './CountingMovesLeftBadge';
import Header from './Header';
import FriendlyErrorScreen from './FriendlyErrorScreen';
import Board from './Board';
import {
  MAX_RANDOM_RESULT_HISTORY,
  buildReplayState,
  getCheckSquare,
  getLastMove,
  getPuzzleFailureDetail,
  getPuzzleGoalSummary,
  getPublicPuzzleTitle,
  readRandomResultHistory,
  translatePuzzleContent,
  writeRandomResultHistory,
  type PuzzleStatus,
  type RandomResultEntry,
} from './PuzzleShared';

export function PuzzlePlayer() {
  return usePuzzlePlayerScreen();
}

function usePuzzlePlayerScreen() {
  const { t } = useTranslation();
  const { celebrate } = useCelebration();
  const location = useLocation();
  const navigate = useNavigate();
  const { recordPuzzleVisited, recordPuzzleFailed, markPuzzleCompleted, completedPuzzleIds } = usePuzzleProgress();
  const { user } = useAuth();
  const [inviteDismissed, setInviteDismissed] = useState(() => readLocalStorage('puzzle-account-invite-dismissed') === '1');
  const [shareCopied, setShareCopied] = useState(false);
  const { id } = useParams<{ id: string }>();
  const parsedPuzzleId = Number.parseInt(id ?? '', 10);
  const puzzleId = Number.isFinite(parsedPuzzleId) ? parsedPuzzleId : -1;
  const puzzle = PUZZLES.find(p => p.id === puzzleId) ?? ALL_PUZZLES.find(p => p.id === puzzleId);
  const navigationPool = puzzle?.reviewStatus === 'ship' ? PUZZLES : (puzzle ? [puzzle] : PUZZLES);
  const isRandomMode = new URLSearchParams(location.search).get('mode') === 'random';
  const autoReplyTimeoutRef = useRef<number | null>(null);
  const [randomResultHistory, setRandomResultHistory] = useState<RandomResultEntry[]>([]);
  const recordedOutcomeRef = useRef<string | null>(null);
  const resolvedPuzzleIdRef = useRef<number | null>(null);

  const [gameState, setGameState] = useState<GameState | null>(null);
  const [selectedSquare, setSelectedSquare] = useState<Position | null>(null);
  const [legalMoves, setLegalMoves] = useState<Position[]>([]);
  const [status, setStatus] = useState<PuzzleStatus>('playing');
  const [boardCaption, setBoardCaption] = useState<BoardActionCaptionData | null>(null);
  const captionCounterRef = useRef(0);
  const previousStatusRef = useRef<PuzzleStatus>('playing');
  const [hintUsed, setHintUsed] = useState(false);
  const [hintStage, setHintStage] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [failureDetail, setFailureDetail] = useState<string | null>(null);
  const [wrongAttemptDetail, setWrongAttemptDetail] = useState<string | null>(null);
  const [reviewMoveIndex, setReviewMoveIndex] = useState<number | null>(null);
  const [randomNextPuzzleId, setRandomNextPuzzleId] = useState<number | null>(null);

  useEffect(() => {
    if (autoReplyTimeoutRef.current !== null) {
      window.clearTimeout(autoReplyTimeoutRef.current);
      autoReplyTimeoutRef.current = null;
    }
    if (puzzle) {
      setGameState(createGameStateFromPuzzle(puzzle));
      setSelectedSquare(null);
      setLegalMoves([]);
      setStatus('playing');
      setHintUsed(false);
      setHintStage(0);
      setShowHint(false);
      setFailureDetail(null);
      setWrongAttemptDetail(null);
      setReviewMoveIndex(null);
    }
    if (isRandomMode) {
      if (puzzle) {
        rememberRandomPuzzleVisit(puzzle.id, PUZZLES.length);
        setRandomNextPuzzleId(pickRandomPuzzleId(PUZZLES, puzzle.id));
      } else {
        setRandomNextPuzzleId(null);
      }
      setRandomResultHistory(readRandomResultHistory());
      recordedOutcomeRef.current = null;
    } else {
      setRandomNextPuzzleId(null);
    }
    resolvedPuzzleIdRef.current = null;

    return () => {
      if (autoReplyTimeoutRef.current !== null) {
        window.clearTimeout(autoReplyTimeoutRef.current);
        autoReplyTimeoutRef.current = null;
      }
    };
  }, [isRandomMode, puzzle, puzzleId]);

  useEffect(() => {
    if (!puzzle) return;
    void recordPuzzleVisited(puzzleId);
  }, [puzzle, puzzleId, recordPuzzleVisited]);

  const markCompleted = useCallback(() => {
    void markPuzzleCompleted(puzzleId);
  }, [markPuzzleCompleted, puzzleId]);

  const finishPuzzle = useCallback(() => {
    resolvedPuzzleIdRef.current = puzzleId;
    setStatus('success');
    setFailureDetail(null);
    markCompleted();
    playGameOverSound();
  }, [markCompleted, puzzleId]);

  useEffect(() => {
    const previous = previousStatusRef.current;
    previousStatusRef.current = status;
    if (status === previous) return;
    if (status === 'success') {
      celebrate('puzzle');
      captionCounterRef.current += 1;
      setBoardCaption({
        id: captionCounterRef.current,
        title: t('puzzle.caption_solved'),
        detail: hintUsed ? t('puzzle.solved_hint') : t('puzzle.solved_clean'),
        tone: 'state',
      });
    } else if (status === 'failed') {
      captionCounterRef.current += 1;
      setBoardCaption({
        id: captionCounterRef.current,
        title: t('puzzle.caption_failed'),
        detail: failureDetail ? translatePuzzleContent(failureDetail, t) : null,
        tone: 'neutral',
      });
    }
  }, [celebrate, status, t, hintUsed, failureDetail]);

  const failPuzzle = useCallback((attemptedMove: Pick<Move, 'from' | 'to'> | null = null) => {
    if (!puzzle) return;

    resolvedPuzzleIdRef.current = puzzleId;
    void recordPuzzleFailed(puzzleId);
    setFailureDetail(getPuzzleFailureDetail(puzzle, attemptedMove));
    setStatus('failed');
  }, [puzzle, puzzleId, recordPuzzleFailed]);

  const registerWrongAttempt = useCallback((attemptedMove: Pick<Move, 'from' | 'to'> | null = null) => {
    if (!puzzle) return;

    void recordPuzzleFailed(puzzleId);
    setWrongAttemptDetail(getPuzzleFailureDetail(puzzle, attemptedMove));
  }, [puzzle, puzzleId, recordPuzzleFailed]);

  const queueOpponentReply = useCallback((stateAfterPlayerMove: GameState) => {
    if (!puzzle) return;

    if (isThemeSatisfied(puzzle, stateAfterPlayerMove)) {
      finishPuzzle();
      return;
    }

    const replyMoves = getForcingMoves(stateAfterPlayerMove, puzzle);
    if (!replyMoves.length) {
      failPuzzle();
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

    autoReplyTimeoutRef.current = window.setTimeout(() => {
      const replyState = makeMove(stateAfterPlayerMove, replyMove.from, replyMove.to);
      autoReplyTimeoutRef.current = null;

      if (!replyState) {
        failPuzzle();
        return;
      }

      setGameState(replyState);
      setReviewMoveIndex(null);

      const lastMove = replyState.moveHistory[replyState.moveHistory.length - 1];
      if (replyState.isCheck) playCheckSound();
      else if (lastMove.captured) playCaptureSound();
      else playMoveSound();

      if (isThemeSatisfied(puzzle, replyState)) {
        finishPuzzle();
      } else {
        const nextSolverMoves = getForcingMoves(replyState, puzzle);
        if (!nextSolverMoves.length && getPliesRemaining(puzzle, replyState) > 0) {
          failPuzzle();
        }
      }
    }, 450);
  }, [failPuzzle, finishPuzzle, puzzle]);

  const handleSquareClick = useCallback((pos: Position) => {
    if (!gameState || !puzzle || status !== 'playing' || reviewMoveIndex !== null) return;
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
          const newState = makeMove(gameState, selectedSquare, pos);
          if (newState) {
            setGameState(newState);
            setReviewMoveIndex(null);
            setSelectedSquare(null);
            setLegalMoves([]);
            setWrongAttemptDetail(null);
            setShowHint(false);

            const lastMove = newState.moveHistory[newState.moveHistory.length - 1];
            if (newState.isCheck) playCheckSound();
            else if (lastMove.captured) playCaptureSound();
            else playMoveSound();

            queueOpponentReply(newState);
          }
        } else {
          registerWrongAttempt({ from: selectedSquare, to: pos });
          setSelectedSquare(null);
          setLegalMoves([]);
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
  }, [gameState, legalMoves, puzzle, queueOpponentReply, registerWrongAttempt, reviewMoveIndex, selectedSquare, status]);

  const handlePieceDrop = useCallback((from: Position, to: Position) => {
    if (!gameState || !puzzle || status !== 'playing' || reviewMoveIndex !== null) return;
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
      const newState = makeMove(gameState, from, to);
      if (newState) {
        setGameState(newState);
        setReviewMoveIndex(null);
        setSelectedSquare(null);
        setLegalMoves([]);
        setWrongAttemptDetail(null);
        setShowHint(false);

        const lastMove = newState.moveHistory[newState.moveHistory.length - 1];
        if (newState.isCheck) playCheckSound();
        else if (lastMove.captured) playCaptureSound();
        else playMoveSound();

        queueOpponentReply(newState);
      }
    } else {
      registerWrongAttempt({ from, to });
      setSelectedSquare(null);
      setLegalMoves([]);
    }
  }, [gameState, puzzle, queueOpponentReply, registerWrongAttempt, reviewMoveIndex, status]);

  const handleRetry = useCallback(() => {
    if (autoReplyTimeoutRef.current !== null) {
      window.clearTimeout(autoReplyTimeoutRef.current);
      autoReplyTimeoutRef.current = null;
    }
    if (puzzle) {
      setGameState(createGameStateFromPuzzle(puzzle));
      setSelectedSquare(null);
      setLegalMoves([]);
      setStatus('playing');
      setHintStage(0);
      setShowHint(false);
      setFailureDetail(null);
      setWrongAttemptDetail(null);
      setReviewMoveIndex(null);
    }
  }, [puzzle]);

  const handleHint = useCallback(() => {
    if (!puzzle || status !== 'playing') return;
    const nextHintStage = Math.min(2, hintStage + 1);
    setHintUsed(true);
    setHintStage(nextHintStage);
    setShowHint(true);
  }, [hintStage, puzzle, status]);

  const jumpToMove = useCallback((index: number) => {
    if (!gameState) return;
    const lastIndex = gameState.moveHistory.length - 1;

    if (index < 0) {
      setReviewMoveIndex(-1);
      return;
    }

    if (index >= lastIndex) {
      setReviewMoveIndex(null);
      return;
    }

    setReviewMoveIndex(index);
  }, [gameState]);

  const stepReviewBy = useCallback((delta: number) => {
    if (!gameState || gameState.moveHistory.length === 0) return;
    const liveIndex = gameState.moveHistory.length - 1;
    const baseIndex = reviewMoveIndex ?? liveIndex;
    jumpToMove(baseIndex + delta);
  }, [gameState, jumpToMove, reviewMoveIndex]);

  const getPuzzleUrl = useCallback((targetPuzzleId: number): string => {
    const basePath = puzzleRoute(String(targetPuzzleId));
    return isRandomMode ? `${basePath}?mode=random` : basePath;
  }, [isRandomMode]);

  const openRandomResultPuzzle = useCallback((targetPuzzleId: number) => {
    if (!isRandomMode || targetPuzzleId === puzzleId) return;
    void navigate(getPuzzleUrl(targetPuzzleId));
  }, [getPuzzleUrl, isRandomMode, navigate, puzzleId]);

  const getNextPuzzle = (): number | null => {
    if (isRandomMode) {
      return randomNextPuzzleId;
    }
    const idx = navigationPool.findIndex(p => p.id === puzzleId);
    if (idx >= 0 && idx < navigationPool.length - 1) return navigationPool[idx + 1].id;
    return null;
  };

  const getPrevPuzzle = (): number | null => {
    if (isRandomMode) return null;
    const idx = navigationPool.findIndex(p => p.id === puzzleId);
    if (idx > 0) return navigationPool[idx - 1].id;
    return null;
  };

  const nextPuzzle = getNextPuzzle();
  const activeGameState = useMemo(
    () => (gameState && puzzle ? buildReplayState(puzzle, gameState, reviewMoveIndex) : null),
    [gameState, puzzle, reviewMoveIndex],
  );

  useEffect(() => {
    if (!isRandomMode || status === 'playing' || !puzzle) return;
    if (resolvedPuzzleIdRef.current !== puzzle.id) return;
    const outcomeKey = `${puzzle.id}:${status}`;
    if (recordedOutcomeRef.current === outcomeKey) return;

    const entry: RandomResultEntry = {
      id: crypto.randomUUID(),
      puzzleId: puzzle.id,
      outcome: status === 'success' ? 'success' : 'failed',
    };
    const currentHistory = readRandomResultHistory();
    const nextHistory = [...currentHistory, entry].slice(-MAX_RANDOM_RESULT_HISTORY);
    writeRandomResultHistory(nextHistory);
    setRandomResultHistory(nextHistory);
    recordedOutcomeRef.current = outcomeKey;
  }, [isRandomMode, puzzle, status]);

  useEffect(() => {
    if (!puzzle) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }

      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        stepReviewBy(-1);
        return;
      }

      if (event.key === 'ArrowRight') {
        event.preventDefault();
        stepReviewBy(1);
        return;
      }

      if (event.key === 'h' || event.key === 'H') {
        event.preventDefault();
        handleHint();
        return;
      }

      if (event.key === 'r' || event.key === 'R') {
        event.preventDefault();
        handleRetry();
        return;
      }

      if ((event.key === 'n' || event.key === 'N') && nextPuzzle) {
        event.preventDefault();
        void navigate(getPuzzleUrl(nextPuzzle));
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [getPuzzleUrl, handleHint, handleRetry, navigate, nextPuzzle, puzzle, stepReviewBy]);

  if (!puzzle) {
    return (
      <FriendlyErrorScreen
        chrome
        code="404"
        title={t('puzzle.not_found')}
        description={t('error_page.not_found_desc')}
        actions={(
          <>
            <button
              type="button"
              onClick={() => navigate(routes.puzzles)}
              className="ui-btn-primary w-full px-6 py-3 font-semibold"
            >
              {t('puzzle.back_to_puzzles')}
            </button>
            <button
              type="button"
              onClick={() => navigate(routes.home)}
              className="ui-btn-secondary w-full px-6 py-2.5 font-medium"
            >
              {t('common.back_home')}
            </button>
          </>
        )}
      />
    );
  }

  const hintMove = gameState && gameState.turn === puzzle.sideToMove
    ? getForcingMoves(gameState, puzzle)[0]
    : undefined;
  const hintSquare = showHint && hintMove ? hintMove.from : null;
  const prevPuzzle = getPrevPuzzle();
  const currentTurnLabel = puzzle.sideToMove === 'white' ? t('common.white') : t('common.black');
  const isReviewingPosition = reviewMoveIndex !== null;
  const revealedHints = [
    hintStage >= 1 ? { label: t('puzzle.hint_label_1'), text: translatePuzzleContent(puzzle.hint1, t) } : null,
    hintStage >= 2 ? { label: t('puzzle.hint_label_2'), text: translatePuzzleContent(puzzle.hint2, t) } : null,
  ].filter((entry): entry is { label: string; text: string } => Boolean(entry && (entry.text ?? '').trim().length > 0));
  const goalSummary = getPuzzleGoalSummary(puzzle, t);
  const showWrongAttempt = status === 'playing' && wrongAttemptDetail !== null;
  const countingLabel = !isReviewingPosition && gameState?.counting
    ? getGameCountingLabel(t, gameState.counting)
    : null;

  return (
    <div className="bg-surface flex min-h-screen flex-col lg:h-dvh lg:overflow-hidden">
      <Header
        active="puzzles"
        subtitle={t('puzzle.lessons_title')}
      />

      <main id="main-content" className="flex-1 min-h-0 px-4 py-4 lg:overflow-hidden">
        <div className="puzzle-player-grid mx-auto flex h-full min-h-0 w-full max-w-[1280px] flex-col gap-4 md:grid md:grid-cols-[minmax(0,1fr)_20rem] md:items-start lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-stretch">
          <div className="flex min-h-0 min-w-0 flex-col items-center justify-center gap-3 lg:overflow-hidden">
            {countingLabel && (
              <div
                data-testid="puzzle-counting-badge"
                className="rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-xs font-semibold text-accent-text"
              >
                {countingLabel}
              </div>
            )}
            {activeGameState && (
              <div
                data-testid="puzzle-board-frame"
                className="puzzle-player-board-frame relative w-full max-w-[min(100%,calc(100dvh-9.5rem))]"
              >
                <BoardErrorBoundary onRetry={handleRetry}>
                  <Board
                    board={activeGameState.board}
                    className="mx-auto w-full"
                    playerColor={puzzle.sideToMove}
                    isMyTurn={status === 'playing' && !isReviewingPosition && activeGameState.turn === puzzle.sideToMove}
                    legalMoves={legalMoves}
                    selectedSquare={selectedSquare || hintSquare}
                    lastMove={getLastMove(activeGameState)}
                    isCheck={activeGameState.isCheck}
                    checkSquare={getCheckSquare(activeGameState)}
                    onSquareClick={handleSquareClick}
                    onPieceDrop={handlePieceDrop}
                    disabled={status !== 'playing' || isReviewingPosition || activeGameState.turn !== puzzle.sideToMove}
                  />
                </BoardErrorBoundary>
                <CountingMovesLeftBadge
                  counting={activeGameState.counting}
                  className="absolute right-2 top-2 z-10 shadow-sm"
                />
                <BoardActionCaption caption={boardCaption} />
              </div>
            )}
            <div className="flex w-full max-w-[520px] flex-wrap gap-2 px-1 lg:hidden">
              <button
                type="button"
                onClick={handleHint}
                disabled={status !== 'playing' || isReviewingPosition}
                className="min-h-11 rounded-lg border border-accent/30 bg-accent/10 px-3 py-2 text-sm font-semibold text-accent"
              >
                {t('puzzle.hint')}
              </button>
              <button
                type="button"
                onClick={handleRetry}
                className="min-h-11 rounded-lg border border-border bg-surface-alt px-3 py-2 text-sm font-semibold text-text"
              >
                ↺ {t('common.retry')}
              </button>
            </div>
            {isRandomMode && (
              <div className="flex w-full max-w-[520px] flex-wrap items-center gap-2 px-1 pt-1">
                {randomResultHistory.map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => openRandomResultPuzzle(entry.puzzleId)}
                    disabled={entry.puzzleId === puzzle.id}
                    title={`#${entry.puzzleId}`}
                    className={`rounded-lg px-2.5 py-1 text-sm font-semibold ${
                      entry.outcome === 'success'
                        ? 'bg-green-600 text-white'
                        : 'bg-red-600 text-white'
                    } ${entry.puzzleId === puzzle.id ? 'cursor-default ring-2 ring-amber-300/80' : 'cursor-pointer hover:brightness-110'}`}
                  >
                    {entry.outcome === 'success' ? '✓' : '✕'}
                  </button>
                ))}
                <span className="h-7 min-w-[30px] rounded-lg bg-amber-600/90 px-2.5 py-1 text-sm font-semibold text-transparent">
                  0
                </span>
              </div>
            )}
          </div>

          <aside
            className="puzzle-player-aside flex min-h-0 min-w-0 flex-col gap-3 md:sticky md:top-4 md:max-h-[calc(100dvh-6rem)] md:overflow-y-auto md:pr-1"
            style={{ overflowAnchor: 'none' }}
          >
            <div className="ui-card p-4 sm:p-5">
              <h3 className="text-xl font-bold tracking-tight text-text-bright">
                {translatePuzzleContent(getPublicPuzzleTitle(puzzle.title), t)}
              </h3>
              <p className="mt-1.5 text-xs text-text-dim">
                {t('puzzle.to_move', { color: currentTurnLabel })}
                {' · '}
                {goalSummary.label}
                {' · '}
                {t(goalSummary.moves === 1 ? 'puzzle.goal_move' : 'puzzle.goal_moves', { moves: goalSummary.moves })}
              </p>

              <div className="mt-5 space-y-4">
                <section>
                  <h4 className="text-xs font-bold text-accent-text">{t('puzzle.objective_label')}</h4>
                  <p className="mt-1 text-sm leading-relaxed text-text-bright">
                    {translatePuzzleContent(puzzle.objective, t)}
                  </p>
                </section>

                <section className="border-t border-border pt-4">
                  <div className="flex items-center justify-between gap-3">
                    <h4 className="text-xs font-bold text-accent-text">{t('puzzle.hint_label')}</h4>
                    {status === 'playing' && (
                      <button
                        type="button"
                        onClick={handleHint}
                        disabled={isReviewingPosition}
                        className="min-h-11 rounded-lg border border-accent/30 bg-accent/10 px-3 py-1.5 text-xs font-semibold text-accent transition-colors hover:border-accent/50 hover:bg-accent/15 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {hintStage === 0 ? t('puzzle.hint_show') : t('puzzle.hint_next')}
                      </button>
                    )}
                  </div>
                  {revealedHints.length > 0 ? (
                    <ul className="mt-2 space-y-1.5">
                      {revealedHints.map((entry) => (
                        <li key={entry.label} className="text-sm leading-relaxed text-text">
                          <span className="text-text-dim">{entry.label}: </span>
                          {entry.text}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-1 text-sm leading-relaxed text-text-dim">{t('puzzle.hint_nudge')}</p>
                  )}
                </section>

                {status !== 'playing' && (
                  <>
                    <section className="border-t border-border pt-4">
                      <h4 className="text-xs font-bold text-accent-text">{t('puzzle.advice_label')}</h4>
                      <p className="mt-1 text-sm leading-relaxed text-text-dim">
                        {translatePuzzleContent(puzzle.keyIdea, t)}
                      </p>
                    </section>

                    <section className="border-t border-border pt-4">
                      <h4 className="text-xs font-bold text-accent-text">{t('puzzle.teaching_label')}</h4>
                      <p className="mt-1 text-sm leading-relaxed text-text-dim">
                        {translatePuzzleContent(puzzle.takeaway, t)}
                      </p>
                    </section>
                  </>
                )}
                {(status !== 'playing' || showWrongAttempt) && (
                  <section className="border-t border-border pt-4">
                    <h4 className="text-xs font-bold text-accent-text">{t('puzzle.reason_label')}</h4>
                    <p className="mt-1 text-sm leading-relaxed text-text-dim">
                      {translatePuzzleContent(puzzle.wrongMoveExplanation, t)}
                    </p>
                  </section>
                )}
              </div>
            </div>

            {(status !== 'playing' || showWrongAttempt) && (
              <div
                role="status"
                className={`flex items-start gap-3 rounded-card border px-4 py-3 ${
                  status === 'success'
                    ? 'border-gold/40 bg-gold/10'
                    : 'border-danger/40 bg-danger/10'
                }`}
              >
                <span
                  className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-lg font-bold ${
                    status === 'success' ? 'text-gold' : 'text-red-400'
                  }`}
                >
                  {status === 'success' ? '✓' : '✕'}
                </span>
                <div className="min-w-0">
                  <p className={`text-sm font-bold ${status === 'success' ? 'text-gold' : 'text-red-400'}`}>
                    {status === 'success' ? t('puzzle.correct') : t('puzzle.wrong')}
                  </p>
                  <p className="mt-0.5 text-sm leading-relaxed text-text">
                    {status === 'success'
                      ? (hintUsed ? t('puzzle.solved_hint') : t('puzzle.solved_clean'))
                      : status === 'failed'
                        ? t('puzzle.failed_badge')
                        : t('puzzle.wrong_desc')}
                  </p>
                </div>
              </div>
            )}

            {status === 'success' && !user && completedPuzzleIds.length >= 3 && !inviteDismissed && (
              <section className="rounded-card border border-accent/30 bg-accent/10 p-4">
                <h3 className="text-sm font-bold text-text-bright">{t('puzzle.account_invite_title')}</h3>
                <p className="mt-1 text-sm leading-relaxed text-text">{t('puzzle.account_invite_body')}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => navigate(routes.login)}
                    className="button-accent-contrast min-h-11 px-3 py-2 text-sm font-bold"
                  >
                    {t('puzzle.account_invite_cta')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      writeLocalStorage('puzzle-account-invite-dismissed', '1');
                      setInviteDismissed(true);
                    }}
                    className="ui-btn-secondary min-h-11 px-3 py-2 text-sm"
                  >
                    {t('puzzle.account_invite_dismiss')}
                  </button>
                </div>
              </section>
            )}

            <section className="sticky top-2 z-10 rounded-card border border-border bg-surface/95 p-3 backdrop-blur">
              <div className="flex flex-wrap gap-2">
                {status === 'success' && (
                  <button
                    type="button"
                    onClick={() => {
                      const text = t('puzzle.share_result_text', { number: puzzle.id });
                      const url = `${window.location.origin}${puzzleRoute(String(puzzle.id))}`;
                      void captureProductEvent('puzzle_result_shared');
                      if (navigator.share) {
                        void navigator.share({ title: t('puzzle.share_result'), text, url }).catch(() => undefined);
                        return;
                      }
                      void navigator.clipboard?.writeText(`${text} ${url}`).then(() => {
                        setShareCopied(true);
                        window.setTimeout(() => setShareCopied(false), 2000);
                      }).catch(() => undefined);
                    }}
                    className="ui-btn-secondary min-h-11 px-3 py-2 text-sm font-semibold"
                  >
                    {shareCopied ? t('puzzle.share_copied') : t('puzzle.share_result')}
                  </button>
                )}
                <button type="button"
                  onClick={handleRetry}
                  className="min-h-11 rounded-lg border border-border bg-surface-alt px-3 py-2 text-sm font-semibold text-text transition-colors hover:bg-surface-hover"
                >
                  ↺ {t('common.retry')}
                </button>
                {nextPuzzle && (
                  <button type="button"
                    onClick={() => navigate(getPuzzleUrl(nextPuzzle))}
                    className="button-accent-contrast min-h-11 px-3 py-2 text-sm font-bold"
                  >
                    {t('puzzle.next')} →
                  </button>
                )}
              </div>
            </section>

            {status !== 'playing' && (
              <div className="flex gap-2 flex-wrap sm:flex-nowrap">
              {prevPuzzle && (
                <button type="button"
                  onClick={() => navigate(puzzleRoute(String(prevPuzzle)))}
                  className="flex min-h-11 flex-1 min-w-0 items-center justify-center py-2 px-3 bg-surface-alt hover:bg-surface-hover text-text text-sm rounded-lg border border-border transition-colors"
                >
                  ← {t('puzzle.previous')}
                </button>
              )}
              <button type="button"
                onClick={() => navigate(routes.lessons)}
                className="flex min-h-11 flex-1 min-w-0 items-center justify-center py-2 px-3 bg-surface-alt hover:bg-surface-hover text-text text-sm rounded-lg border border-border transition-colors"
              >
                {t('puzzle.all_lessons')}
              </button>
              {nextPuzzle && (
                <button type="button"
                  onClick={() => navigate(getPuzzleUrl(nextPuzzle))}
                  className="flex min-h-11 flex-1 min-w-0 items-center justify-center py-2 px-3 bg-surface-alt hover:bg-surface-hover text-text text-sm rounded-lg border border-border transition-colors"
                >
                  {t('puzzle.next')} →
                </button>
              )}
              </div>
            )}
          </aside>
        </div>
      </main>
    </div>
  );
}
