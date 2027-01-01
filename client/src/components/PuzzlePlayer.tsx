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
import { pickRandomPuzzleId, rememberRandomPuzzleVisit } from '../lib/randomPuzzles';
import { getPuzzleStrategyId } from '../lib/puzzleStrategies';
import { getGameCountingLabel } from './gamePageHelpers';
import { puzzleRoute, routes } from '../lib/routes';
import { BoardErrorBoundary } from './BoardErrorBoundary';
import BoardActionCaption, { type BoardActionCaptionData } from './BoardActionCaption';
import CountingMovesLeftBadge from './CountingMovesLeftBadge';
import Header from './Header';
import FriendlyErrorScreen from './FriendlyErrorScreen';
import Board from './Board';
import MoveHistory from './MoveHistory';
import { PuzzleCoachSection as CoachSection } from './PuzzleCoachSection';
import {
  MAX_RANDOM_RESULT_HISTORY,
  buildReplayState,
  formatActivityDate,
  getCheckSquare,
  getDifficultyTextClasses,
  getLastMove,
  getPuzzleFailureDetail,
  getPuzzleGoalSummary,
  getPuzzleIdentityBadges,
  getPublicPuzzleTitle,
  getPuzzleOriginLabel,
  getPuzzleSourceLabel,
  getVerificationLabel,
  readRandomResultHistory,
  translatePuzzleContent,
  translatePuzzleDetail,
  writeRandomResultHistory,
  type PuzzleStatus,
  type RandomResultEntry,
} from './PuzzleShared';

export function PuzzlePlayer() {
  return usePuzzlePlayerScreen();
}

function usePuzzlePlayerScreen() {
  const { t, lang } = useTranslation();
  const { celebrate } = useCelebration();
  const location = useLocation();
  const navigate = useNavigate();
  const { progressRecords, completedPuzzleSet, recordPuzzleVisited, recordPuzzleFailed, markPuzzleCompleted } = usePuzzleProgress();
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
    const nextHintStage = Math.min(3, hintStage + 1);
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
  const solverColorLabel = puzzle.sideToMove === 'white' ? t('common.white') : t('common.black');
  const currentTurnLabel = puzzle.sideToMove === 'white' ? t('common.white') : t('common.black');
  const isSolverTurn = status === 'playing' && gameState?.turn === puzzle.sideToMove;
  const currentStep = gameState ? Math.min(gameState.moveHistory.length + 1, puzzle.solution.length) : 1;
  const isReviewingPosition = reviewMoveIndex !== null;
  const activeMoveIndex = gameState
    ? (reviewMoveIndex ?? gameState.moveHistory.length - 1)
    : -1;
  const progressRecord = progressRecords.find(record => record.puzzleId === puzzleId) ?? null;
  const completedTimestamp = progressRecord?.completedAt ?? (status === 'success' ? Math.floor(Date.now() / 1000) : null);

  let activityStatusLabel = t('puzzle.activity_status_new');
  if (completedTimestamp !== null) {
    activityStatusLabel = t('puzzle.activity_status_solved');
  } else if (progressRecord) {
    activityStatusLabel = t('puzzle.activity_status_in_progress');
  }

  const relatedThemePuzzles = PUZZLES
    .filter(candidate => candidate.id !== puzzle.id && candidate.theme === puzzle.theme)
    .sort((a, b) => {
      const aCompleted = completedPuzzleSet.has(a.id);
      const bCompleted = completedPuzzleSet.has(b.id);
      if (aCompleted !== bCompleted) return aCompleted ? 1 : -1;
      return a.id - b.id;
    })
    .slice(0, 3);
  const revealedHints = [
    hintStage >= 1 ? { label: t('puzzle.hint_label_1'), text: translatePuzzleContent(puzzle.hint1, t) } : null,
    hintStage >= 2 ? { label: t('puzzle.hint_label_2'), text: translatePuzzleContent(puzzle.hint2, t) } : null,
    hintStage >= 3 ? { label: t('puzzle.key_idea_label'), text: translatePuzzleContent(puzzle.keyIdea, t) } : null,
  ].filter((entry): entry is { label: string; text: string } => Boolean(entry && (entry.text ?? '').trim().length > 0));
  const lessonIdentityBadges = getPuzzleIdentityBadges(puzzle, t);
  const verificationLabel = getVerificationLabel(puzzle, t);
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
            <div className="ui-card p-5">
              <h3 className="text-xl font-bold tracking-tight text-text-bright">
                {translatePuzzleContent(getPublicPuzzleTitle(puzzle.title), t)}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-text-dim">
                {translatePuzzleContent(puzzle.description, t)}
              </p>
              <p className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-full border border-accent/30 bg-accent/10 px-2.5 py-1 font-semibold text-accent">
                  {t(`strategy.${getPuzzleStrategyId(puzzle.theme)}`)}
                </span>
                <span className="text-text-dim">{t(`theme.${puzzle.theme}`)}</span>
              </p>
              <p className="mt-3 text-sm font-medium text-text-bright">
                {t('puzzle.strategy_goal_label')}
                {': '}
                {goalSummary.label}
                {' · '}
                {t('puzzle.goal_moves', { moves: goalSummary.moves })}
              </p>
              <p className="mt-3 text-sm text-text-dim">
                {t('puzzle.lesson')} #{puzzle.id}
                {' · '}
                {t(`puzzle.${puzzle.difficulty}`)}
                {' · '}
                {t('puzzle.rating_short', { score: puzzle.difficultyScore })}
                {' · '}
                {getPuzzleOriginLabel(puzzle, t)}
                {' · '}
                {t('puzzle.to_move', { color: currentTurnLabel })}
                {lessonIdentityBadges.length > 0 && (
                  <>
                    {' · '}
                    {lessonIdentityBadges.join(' · ')}
                  </>
                )}
              </p>
            </div>

            <CoachSection
              label={showWrongAttempt
                ? t('puzzle.try_again_label')
                : status === 'playing' ? t('puzzle.move_now_label') : status === 'success' ? t('puzzle.solved_label') : t('puzzle.try_again_label')}
              title={showWrongAttempt
                ? t('puzzle.wrong')
                : status === 'success' ? t('puzzle.correct') : status === 'failed' ? t('puzzle.wrong') : null}
              body={status === 'failed'
                ? (failureDetail ? (translatePuzzleDetail(failureDetail, t, lang) || t('puzzle.wrong_desc')) : t('puzzle.wrong_desc'))
                : showWrongAttempt
                  ? (translatePuzzleDetail(wrongAttemptDetail ?? '', t, lang) || t('puzzle.wrong_desc'))
                  : status === 'success'
                    ? (hintUsed ? t('puzzle.solved_hint') : t('puzzle.solved_clean'))
                    : (isSolverTurn
                      ? t('puzzle.find_best', { color: solverColorLabel })
                      : t('puzzle.to_move', { color: currentTurnLabel }))}
              tone={showWrongAttempt || status === 'failed' ? 'danger' : status === 'success' ? 'gold' : 'primary'}
            >
              {status !== 'playing' && (
                <div className="flex items-center gap-3 mt-3">
                  <span className={`inline-flex items-center justify-center w-10 h-10 rounded-full text-xl font-bold ${
                    status === 'success'
                      ? 'bg-gold/15 text-gold border border-gold/40'
                      : 'bg-red-500/20 text-red-400 border border-red-500/40'
                  }`}>
                    {status === 'success' ? '✓' : '✕'}
                  </span>
                  <span className={`text-sm font-medium ${
                    status === 'success' ? 'text-gold' : 'text-red-400'
                  }`}>
                    {status === 'success' ? t('puzzle.solved_badge') : t('puzzle.failed_badge')}
                  </span>
                </div>
              )}
              {status === 'playing' ? (
                <p className="text-xs text-text-dim">{t('puzzle.step', { current: currentStep, total: puzzle.solution.length })}</p>
              ) : (
                <p className="text-sm leading-6 text-text">{translatePuzzleContent(puzzle.takeaway, t)}</p>
              )}
            </CoachSection>

            <section className="sticky top-2 z-10 rounded-card border border-border bg-surface/95 p-3 backdrop-blur">
              <div className="flex flex-wrap gap-2">
                <button type="button"
                  onClick={handleHint}
                  disabled={status !== 'playing' || isReviewingPosition}
                  className="min-h-11 rounded-lg border border-accent/30 bg-accent/10 px-3 py-2 text-sm font-semibold text-accent transition-colors hover:border-accent/50 hover:bg-accent/15 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {t('puzzle.hint')}
                </button>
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
              <p className="mt-2 text-xs text-text-dim">
                {isReviewingPosition
                  ? t('puzzle.review_mode_on')
                  : t('puzzle.review_mode_off')}
              </p>
            </section>

            <MoveHistory
              moves={gameState?.moveHistory ?? []}
              initialBoard={puzzle.board}
              currentMoveIndex={activeMoveIndex}
              onMoveClick={jumpToMove}
            />

            <div className="ui-card-soft p-3">
              <p className="text-sm text-text-dim">
                {getPuzzleOriginLabel(puzzle, t)}
                {' · '}
                {getPuzzleSourceLabel(puzzle.source, t)}
                {puzzle.sourceLicense && (
                  <>
                    {' · '}
                    {translatePuzzleContent(puzzle.sourceLicense, t)}
                  </>
                )}
                {verificationLabel && (
                  <>
                    {' · '}
                    {verificationLabel}
                  </>
                )}
                {puzzle.sourceGameUrl && (
                  <>
                    {' · '}
                    <a
                      href={puzzle.sourceGameUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-text underline underline-offset-2 hover:text-text-bright"
                    >
                      {t('puzzle.source_game_link')}
                    </a>
                  </>
                )}
              </p>
            </div>

            {status !== 'playing' && (
            <details className="ui-card-soft p-4">
                <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-text-bright">{t('puzzle.more_details')}</summary>
                <div className="mt-3 space-y-3">
                  <p className="text-sm font-semibold text-text">{t('puzzle.scene_label')}</p>
                  <p className="text-sm text-text-dim">{translatePuzzleContent(puzzle.whyPositionMatters, t)}</p>
                  <p className="text-sm font-semibold text-text">{t('puzzle.task_label')}</p>
                  <p className="text-sm text-text-dim">{translatePuzzleContent(puzzle.objective, t)}</p>
                  <p className="text-sm font-semibold text-text">{t('puzzle.coach_eye_label')}</p>
                  <p className="text-sm text-text-dim">{translatePuzzleContent(puzzle.keyIdea, t)}</p>
                  {revealedHints.length > 0 && (
                    <div className="space-y-1">
                      {revealedHints.map((entry) => (
                        <p key={entry.label} className="text-sm text-text-dim">
                          <span className="font-semibold text-text">{entry.label}</span>: {entry.text}
                        </p>
                      ))}
                    </div>
                  )}
                  <p className="text-sm font-semibold text-text">{t('puzzle.tempting_mistake_label')}</p>
                  <p className="text-sm text-text-dim">{translatePuzzleContent(puzzle.wrongMoveExplanation, t)}</p>
                  <p className="text-sm font-semibold text-text">{t('puzzle.takeaway_label')}</p>
                  <p className="text-sm text-text-dim">{translatePuzzleContent(puzzle.takeaway, t)}</p>
                  <p className="text-sm font-semibold text-text">{t('puzzle.source_evidence_label')}</p>
                  <p className="text-sm text-text-dim">{puzzle.ruleImpact}</p>
                  <p className="text-sm text-text-dim">
                    {t('puzzle.activity_status_label')}: {activityStatusLabel}
                    {progressRecord && (
                      <>
                        {' · '}
                        {t('puzzle.attempts_label')}: {progressRecord.attempts}
                      </>
                    )}
                    {progressRecord && progressRecord.attempts > 0 && (
                      <>
                        {' · '}
                        {t('puzzle.success_rate')}: {Math.round((progressRecord.successes / progressRecord.attempts) * 100)}%
                      </>
                    )}
                    {progressRecord?.lastPlayedAt && (
                      <>
                        {' · '}
                        {t('puzzle.activity_last_played', { date: formatActivityDate(progressRecord.lastPlayedAt, lang) })}
                      </>
                    )}
                    {completedTimestamp !== null && (
                      <>
                        {' · '}
                        {t('puzzle.activity_completed_on', { date: formatActivityDate(completedTimestamp, lang) })}
                      </>
                    )}
                  </p>
                  {relatedThemePuzzles.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-sm font-semibold text-text-bright">{t('puzzle.related_theme_title')}</p>
                      <p className="text-xs text-text-dim">{t('puzzle.related_theme_desc', { theme: t(`theme.${puzzle.theme}`) })}</p>
                      {relatedThemePuzzles.map((relatedPuzzle) => (
                        <button type="button"
                          key={relatedPuzzle.id}
                          onClick={() => navigate(puzzleRoute(String(relatedPuzzle.id)))}
                          className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-left transition-colors hover:bg-surface-hover"
                        >
                          <div className="text-sm font-medium text-text-bright">
                            #{relatedPuzzle.id} · {getPublicPuzzleTitle(relatedPuzzle.title)}
                          </div>
                          <div className="mt-1 flex items-center gap-2 text-xs text-text-dim">
                            <span className={getDifficultyTextClasses(relatedPuzzle.difficulty)}>{t(`puzzle.${relatedPuzzle.difficulty}`)}</span>
                            <span>
                              {completedPuzzleSet.has(relatedPuzzle.id) ? t('puzzle.solved_badge') : t('puzzle.new_badge')}
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
            </details>
            )}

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
