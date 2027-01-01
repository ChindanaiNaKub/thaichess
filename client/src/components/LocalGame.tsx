import { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Position, PieceColor, Move, GameState } from '@shared/types';
import {
  getLegalMoves, makeMove, createInitialGameState, createInitialBoard, getLastMoveForView,
  startCounting, stopCounting,
} from '@shared/engine';
import { resolveMakrukTimeoutOutcome } from '@shared/makrukRules';
import { playMoveSound, playCaptureSound, playCheckSound, playGameOverSound } from '../lib/sounds';
import { useTranslation } from '../lib/i18n';
import { useReviewCopy } from '../lib/reviewCopy';
import { buildInlineAnalysisRoute } from '../lib/analysis';
import {
  emptyBoardSelection,
  getCheckSquareForView,
  getDisplayBoardForView,
  getVisibleMovesForView,
  includesPosition,
  isViewingHistoryIndex,
  scrubViewMoveIndex,
  selectBoardSquare,
  viewMoveIndexFromHistoryClick,
} from '../lib/boardSession';
import { getCapturedSummary } from '../lib/capturedSummary';
import { getCountingLabel } from '../lib/countingLabel';
import { useBoardNavKeyboard } from '../hooks/useBoardNavKeyboard';
import { useLgUp } from '../hooks/useLgUp';
import { usePostGameReview } from '../hooks/usePostGameReview';
import { useReviewEngineAnalysis } from '../hooks/useReviewEngineAnalysis';
import { useSaveLocalGameMutation } from '../queries/localGames';
import AppearanceSettingsButton from './AppearanceSettingsButton';
import { BoardErrorBoundary } from './BoardErrorBoundary';
import Board from './Board';
import BoardActionCaption from './BoardActionCaption';
import { useBoardActionCaption } from '../hooks/useBoardActionCaption';
import { formatTimeControl } from '../lib/gamePresentation';
import type { Arrow } from './Board';
import CountingHelpDisclosure from './CountingHelpDisclosure';
import CountingLeaveDisclosure from './CountingLeaveDisclosure';
import CountingStartConsequence from './CountingStartConsequence';
import CountingBoardStrip from './CountingBoardStrip';
import CountingMovesLeftBadge from './CountingMovesLeftBadge';
import GameMobileActions from './GameMobileActions';
import {
  countingLabelClass,
  countingPanelClass,
  countingStartButtonClass,
  countingStopButtonClass,
  countingTitleClass,
} from './countingChrome';
import MoveHistory from './MoveHistory';
import GameOverModal from './GameOverModal';
import GameOverPanel from './GameOverPanel';
import Clock from './Clock';
import InGameShell from './InGameShell';
import PostGameReviewPanel from './PostGameReviewPanel';
import PostGameSharePanel from './PostGameSharePanel';
import PieceGuide from './PieceGuide';
import ResignConfirmControls from './ResignConfirmControls';
import { gameMetaChipInteractiveClass, gameMetaChipSelectedClass, CLOCK_CRITICAL_MS, shouldOfferPieceGuideStatusHelp, shouldShowMoveNavHint, sidePanelHelpActionClass, sidePanelLeaveActionClass } from './gamePageHelpers';
import PieceGuideStatusHelp from './PieceGuideStatusHelp';
import { TIME_PRESETS } from './quickPlayTimePresets';

const DEFAULT_PLAY_TIME_MS = 10 * 60 * 1000;
const LOCAL_CLOCK_TICK_MS = 500;
const LOCAL_GAME_TIME_CONTROL = {
  initial: DEFAULT_PLAY_TIME_MS / 1000,
  increment: 0,
};

function createLocalGameId() {
  return globalThis.crypto?.randomUUID?.()
    ?? `local_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export default function LocalGame() {
  return useLocalGameScreen();
}

function useLocalGameScreen() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const lgUp = useLgUp();
  const reviewT = useReviewCopy();
  const [timeControl, setTimeControl] = useState(LOCAL_GAME_TIME_CONTROL);
  const [gameState, setGameState] = useState<GameState>(() => createInitialGameState(DEFAULT_PLAY_TIME_MS, DEFAULT_PLAY_TIME_MS, 'federation-2569'));
  const historyRef = useRef<GameState[]>([]);
  const countingLeaveUrgent = (
    gameState.turn === 'white' ? gameState.whiteTime : gameState.blackTime
  ) < CLOCK_CRITICAL_MS;
  const [selectedSquare, setSelectedSquare] = useState<Position | null>(null);
  const [legalMoves, setLegalMoves] = useState<Position[]>([]);
  const [viewAs, setViewAs] = useState<PieceColor>('white');
  const [gameOverInfo, setGameOverInfo] = useState<{ reason: string; winner: PieceColor | null } | null>(null);
  const [showGameOverModal, setShowGameOverModal] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const isPersonalWin = Boolean(gameOverInfo && gameOverInfo.winner === viewAs);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [arrows, setArrows] = useState<Arrow[]>([]);
  const [viewMoveIndex, setViewMoveIndex] = useState<number | null>(null);
  const [currentGameId, setCurrentGameId] = useState(createLocalGameId);
  const moveCountRef = useRef(gameState.moveHistory.length);
  const review = usePostGameReview({
    enabled: gameState.gameOver,
    mainLine: gameState.moveHistory,
    finalState: gameState,
  });
  const reviewEngine = useReviewEngineAnalysis({
    enabled: gameState.gameOver,
    snapshot: gameState.gameOver
      ? {
          board: review.currentState.board,
          turn: review.currentState.turn,
          counting: review.currentState.counting,
        }
      : null,
  });

  const saveLocalGameMutation = useSaveLocalGameMutation();

  // Helper to save local game and navigate to analysis
  const handleAnalyzeGame = useCallback(() => {
    if (gameState.moveHistory.length === 0) {
      void navigate('/analysis');
      return;
    }

    const gameResult: import('../queries/localGames').LocalGameResult = {
      id: currentGameId,
      whiteName: 'White',
      blackName: 'Black',
      result: gameState.winner || 'draw',
      resultReason: gameOverInfo?.reason || 'unknown',
      rulesProfile: gameState.rulesProfile,
      timeControl,
      moves: gameState.moveHistory,
      finalBoard: gameState.board,
      moveCount: gameState.moveHistory.length,
    };

    // Save to database first, then navigate to analysis with real game ID
    saveLocalGameMutation.mutate(gameResult, {
      onSuccess: () => {
        void navigate(`/analysis/${currentGameId}`);
      },
      onError: () => {
        // Fallback: navigate to inline analysis if save fails
        void navigate(buildInlineAnalysisRoute({
          source: 'local',
          moves: gameState.moveHistory,
          result: gameState.winner || 'draw',
          reason: gameOverInfo?.reason || 'unknown',
          rulesProfile: gameState.rulesProfile,
        }));
      },
    });
  }, [currentGameId, gameState, gameOverInfo, navigate, saveLocalGameMutation, timeControl]);

  const boardNavHandlers = useMemo(() => ({
    onBack: () => {
      if (gameState.gameOver) {
        review.stepBackward();
        return;
      }
      setViewMoveIndex(scrubViewMoveIndex(viewMoveIndex, gameState.moveHistory.length, 'back'));
    },
    onForward: () => {
      if (gameState.gameOver) {
        review.stepForward();
        return;
      }
      setViewMoveIndex(scrubViewMoveIndex(viewMoveIndex, gameState.moveHistory.length, 'forward'));
    },
    onStart: () => {
      if (gameState.gameOver) {
        review.jumpToStart();
        return;
      }
      setViewMoveIndex(scrubViewMoveIndex(viewMoveIndex, gameState.moveHistory.length, 'start'));
    },
    onEnd: () => {
      if (gameState.gameOver) {
        review.jumpToEnd();
        return;
      }
      setViewMoveIndex(scrubViewMoveIndex(viewMoveIndex, gameState.moveHistory.length, 'end'));
    },
  }), [gameState.gameOver, gameState.moveHistory.length, review, viewMoveIndex]);

  useBoardNavKeyboard({
    enabled: gameState.moveHistory.length > 0,
    handlers: boardNavHandlers,
  });

  useEffect(() => {
    if (gameOverInfo) setShowGameOverModal(true);
  }, [gameOverInfo]);

  useEffect(() => {
    if (!gameState.gameOver || gameState.resultReason !== 'timeout') return;
    if (gameOverInfo?.reason === 'timeout') return;
    setGameOverInfo({ reason: 'timeout', winner: gameState.winner });
    playGameOverSound();
  }, [gameOverInfo, gameState.gameOver, gameState.resultReason, gameState.winner]);

  useEffect(() => {
    const previousMoveCount = moveCountRef.current;
    const currentMoveCount = gameState.moveHistory.length;

    if (!gameState.gameOver && currentMoveCount !== previousMoveCount && viewMoveIndex !== null) {
      setViewMoveIndex(null);
    }

    moveCountRef.current = currentMoveCount;
  }, [gameState.gameOver, gameState.moveHistory.length, viewMoveIndex]);

  useEffect(() => {
    if (gameState.gameOver || gameState.moveHistory.length === 0) return;

    const interval = setInterval(() => {
      setGameState((prev) => {
        if (prev.gameOver) return prev;

        const now = Date.now();
        const elapsed = now - prev.lastMoveTime;
        if (elapsed <= 0) return prev;

        if (prev.turn === 'white') {
          const whiteTime = Math.max(0, prev.whiteTime - elapsed);
          if (whiteTime === 0) {
            const timeoutOutcome = resolveMakrukTimeoutOutcome(prev.board, 'white');
            return {
              ...prev,
              whiteTime: 0,
              lastMoveTime: now,
              gameOver: true,
              isDraw: timeoutOutcome.isDraw,
              winner: timeoutOutcome.winner,
              resultReason: 'timeout',
              counting: null,
            };
          }
          return { ...prev, whiteTime, lastMoveTime: now };
        }

        const blackTime = Math.max(0, prev.blackTime - elapsed);
        if (blackTime === 0) {
          const timeoutOutcome = resolveMakrukTimeoutOutcome(prev.board, 'black');
          return {
            ...prev,
            blackTime: 0,
            lastMoveTime: now,
            gameOver: true,
            isDraw: timeoutOutcome.isDraw,
            winner: timeoutOutcome.winner,
            resultReason: 'timeout',
            counting: null,
          };
        }
        return { ...prev, blackTime, lastMoveTime: now };
      });
    }, LOCAL_CLOCK_TICK_MS);

    return () => clearInterval(interval);
  }, [gameState.gameOver, gameState.moveHistory.length]);

  const handleSquareClick = useCallback((pos: Position) => {
    if (gameState.gameOver) return;
    const piece = gameState.board[pos.row][pos.col];

    if (selectedSquare) {
      if (includesPosition(legalMoves, pos)) {
        const made = makeMove(gameState, selectedSquare, pos);
        if (made) {
          const newState = timeControl.increment > 0 && !made.gameOver
            ? {
                ...made,
                whiteTime: made.turn === 'black' ? made.whiteTime + timeControl.increment * 1000 : made.whiteTime,
                blackTime: made.turn === 'white' ? made.blackTime + timeControl.increment * 1000 : made.blackTime,
              }
            : made;
          historyRef.current = [...historyRef.current.slice(-199), gameState];
          setGameState(newState);
          const cleared = emptyBoardSelection();
          setSelectedSquare(cleared.selectedSquare);
          setLegalMoves(cleared.legalMoves);
          setArrows([]);
          const lastMove = newState.moveHistory[newState.moveHistory.length - 1];
          if (newState.isCheck) playCheckSound();
          else if (lastMove.captured) playCaptureSound();
          else playMoveSound();
          if (newState.gameOver) {
            const reason = newState.resultReason ?? 'draw';
            setGameOverInfo({ reason, winner: newState.winner });
            playGameOverSound();
          }
        }
        return;
      }
    }

    if (piece && piece.color === gameState.turn) {
      const next = selectBoardSquare(gameState.board, pos);
      setSelectedSquare(next.selectedSquare);
      setLegalMoves(next.legalMoves);
    } else {
      const cleared = emptyBoardSelection();
      setSelectedSquare(cleared.selectedSquare);
      setLegalMoves(cleared.legalMoves);
    }
  }, [gameState, selectedSquare, legalMoves, timeControl.increment]);

  const handlePieceDrop = useCallback((from: Position, to: Position) => {
    if (gameState.gameOver) return;
    const piece = gameState.board[from.row][from.col];
    if (!piece || piece.color !== gameState.turn) return;
    const legal = getLegalMoves(gameState.board, from);
    if (includesPosition(legal, to)) {
      const made = makeMove(gameState, from, to);
      if (made) {
        const newState = timeControl.increment > 0 && !made.gameOver
          ? {
              ...made,
              whiteTime: made.turn === 'black' ? made.whiteTime + timeControl.increment * 1000 : made.whiteTime,
              blackTime: made.turn === 'white' ? made.blackTime + timeControl.increment * 1000 : made.blackTime,
            }
          : made;
        historyRef.current = [...historyRef.current.slice(-199), gameState];
        setGameState(newState);
        const cleared = emptyBoardSelection();
        setSelectedSquare(cleared.selectedSquare);
        setLegalMoves(cleared.legalMoves);
        setArrows([]);
        const lastMove = newState.moveHistory[newState.moveHistory.length - 1];
        if (newState.isCheck) playCheckSound();
        else if (lastMove.captured) playCaptureSound();
        else playMoveSound();
        if (newState.gameOver) {
          const reason = newState.resultReason ?? 'draw';
          setGameOverInfo({ reason, winner: newState.winner });
          playGameOverSound();
        }
      }
    }
  }, [gameState, timeControl.increment]);

  const handleReset = () => {
    setGameState(createInitialGameState(timeControl.initial * 1000, timeControl.initial * 1000, 'federation-2569'));
    historyRef.current = [];
    const cleared = emptyBoardSelection();
    setSelectedSquare(cleared.selectedSquare);
    setLegalMoves(cleared.legalMoves);
    setGameOverInfo(null);
    setShowGameOverModal(false);
    setArrows([]);
    setViewMoveIndex(null);
    setCurrentGameId(createLocalGameId());
  };

  const handleTimeControlChange = (initial: number, increment: number) => {
    setTimeControl({ initial, increment });
    setGameState(createInitialGameState(initial * 1000, initial * 1000, 'federation-2569'));
    historyRef.current = [];
    const cleared = emptyBoardSelection();
    setSelectedSquare(cleared.selectedSquare);
    setLegalMoves(cleared.legalMoves);
    setGameOverInfo(null);
    setShowGameOverModal(false);
    setArrows([]);
    setViewMoveIndex(null);
    setCurrentGameId(createLocalGameId());
  };

  const handleUndo = () => {
    const previous = historyRef.current[historyRef.current.length - 1];
    if (!previous) return;
    historyRef.current = historyRef.current.slice(0, -1);
    setGameState({ ...previous, lastMoveTime: Date.now() });
    const cleared = emptyBoardSelection();
    setSelectedSquare(cleared.selectedSquare);
    setLegalMoves(cleared.legalMoves);
    setArrows([]);
    setViewMoveIndex(null);
    setGameOverInfo(null);
    setShowGameOverModal(false);
  };

  const handleResign = () => {
    if (gameState.gameOver) return;
    const resigning = gameState.turn;
    const winner: PieceColor = resigning === 'white' ? 'black' : 'white';
    setGameState((prev) => ({
      ...prev,
      gameOver: true,
      winner,
      isDraw: false,
      resultReason: 'resignation',
      counting: null,
    }));
    setGameOverInfo({ reason: 'resignation', winner });
    setSelectedSquare(null);
    setLegalMoves([]);
    playGameOverSound();
  };

  const getLastMove = (): Move | null => {
    return getLastMoveForView(gameState, viewMoveIndex);
  };

  const getCheckSquare = (): Position | null => getCheckSquareForView(gameState, viewMoveIndex);

  const getDisplayBoard = () => getDisplayBoardForView(gameState, viewMoveIndex);

  const getVisibleMoves = () => getVisibleMovesForView(gameState.moveHistory, viewMoveIndex);

  const handleMoveClick = useCallback((index: number) => {
    setViewMoveIndex(viewMoveIndexFromHistoryClick(index, gameState.moveHistory.length));
  }, [gameState.moveHistory.length]);

  const colorName = (c: PieceColor) => t(c === 'white' ? 'common.white' : 'common.black');

  const reviewActive = gameState.gameOver;
  const reviewMoveHistory = review.currentMoveHistory;
  const reviewMode = review.mode;
  const reviewSelectedMainLineMoveIndex = review.selectedMainLineMoveIndex;
  const reviewIsViewingHistory = reviewMode === 'analysis'
    || reviewSelectedMainLineMoveIndex !== gameState.moveHistory.length - 1;
  const isViewingHistory = reviewActive
    ? reviewIsViewingHistory
    : isViewingHistoryIndex(viewMoveIndex, gameState.moveHistory.length);
  const topColor: PieceColor = viewAs === 'white' ? 'black' : 'white';
  const countingLabel = gameState.counting ? getCountingLabel(t, gameState.counting) : null;
  const canStartLocalCounting = Boolean(gameState.counting && !gameState.gameOver && !gameState.counting.active && gameState.turn === gameState.counting.countingColor);
  const canStopLocalCounting = Boolean(gameState.counting && !gameState.gameOver && gameState.counting.active && gameState.turn === gameState.counting.countingColor);
  const moveCount = reviewActive ? reviewMoveHistory.length : gameState.moveHistory.length;
  const visibleMoves = reviewActive ? reviewMoveHistory : getVisibleMoves();
  const captureBoard = reviewActive ? review.currentState.board : getDisplayBoard();
  const topCaptureSummary = getCapturedSummary(visibleMoves, topColor, captureBoard);
  const bottomCaptureSummary = getCapturedSummary(visibleMoves, viewAs, captureBoard);
  const statusText = reviewActive
    ? reviewMode === 'analysis'
      ? reviewT('review.analysis_status')
      : reviewT('review.main_status')
    : t('local.turn', { color: colorName(gameState.turn) });
  const showCheck = reviewActive ? review.currentState.isCheck : isViewingHistory ? false : gameState.isCheck;
  const actionCaption = useBoardActionCaption({
    t,
    isCheck: showCheck,
    counting: reviewActive ? null : gameState.counting,
  });

  const handleStartCounting = () => {
    const newState = startCounting(gameState);
    if (newState) setGameState(newState);
  };

  const handleStopCounting = () => {
    const newState = stopCounting(gameState);
    if (newState) setGameState(newState);
  };

  return (
    <>
      <InGameShell
      onHome={() => navigate('/')}
      headerMeta={
        <>
          <span className="rounded-full px-2 py-1 text-eyebrow font-semibold uppercase tracking-eyebrow bg-surface text-text-dim border border-border">
            {t('local.title')}
          </span>
          <AppearanceSettingsButton compact mode="popover" />
        </>
      }
        topPanel={
          <Clock
            time={topColor === 'white' ? gameState.whiteTime : gameState.blackTime}
            isActive={gameState.turn === topColor && !gameState.gameOver}
            color={topColor}
            playerName={topColor === 'white' ? t('common.white') : t('common.black')}
            subtitle={topColor === 'white' ? t('common.white') : t('common.black')}
            capturedPieces={topCaptureSummary.pieces}
            advantage={topCaptureSummary.advantage}
          />
        }
        board={
          <BoardErrorBoundary onRetry={() => window.location.reload()}>
            <Board
              board={reviewActive ? review.currentState.board : getDisplayBoard()}
              playerColor={viewAs}
              draggableColor={reviewActive && reviewMode === 'analysis' ? review.currentState.turn : gameState.turn}
              isMyTurn={reviewActive ? reviewMode === 'analysis' : !isViewingHistory}
              legalMoves={reviewActive ? review.legalMoves : isViewingHistory ? [] : legalMoves}
              selectedSquare={reviewActive ? review.selectedSquare : isViewingHistory ? null : selectedSquare}
              lastMove={reviewActive ? review.currentLastMove : getLastMove()}
              isCheck={reviewActive ? review.currentState.isCheck : isViewingHistory ? false : gameState.isCheck}
              checkSquare={reviewActive ? review.currentCheckSquare : getCheckSquare()}
              onSquareClick={reviewActive ? review.handleSquareClick : handleSquareClick}
              onPieceDrop={reviewActive ? review.handlePieceDrop : handlePieceDrop}
              disabled={reviewActive ? reviewMode !== 'analysis' : gameState.gameOver || isViewingHistory}
              arrows={arrows}
              onArrowsChange={setArrows}
            />
          </BoardErrorBoundary>
        }
        bottomPanel={
          <Clock
            time={viewAs === 'white' ? gameState.whiteTime : gameState.blackTime}
            isActive={gameState.turn === viewAs && !gameState.gameOver}
            color={viewAs}
            playerName={viewAs === 'white' ? t('common.white') : t('common.black')}
            subtitle={viewAs === 'white' ? t('common.white') : t('common.black')}
            capturedPieces={bottomCaptureSummary.pieces}
            advantage={bottomCaptureSummary.advantage}
          />
        }
        statusText={statusText}
        moveCount={moveCount}
        isViewingHistory={isViewingHistory}
        showCheckBadge={showCheck}
        tableMeta={`${formatTimeControl(timeControl.initial, timeControl.increment)} · ${t('local.title')}`}
        boardCaption={<BoardActionCaption caption={actionCaption} />}
        statusHelp={
          shouldOfferPieceGuideStatusHelp(moveCount, gameState.isCheck, gameState.gameOver)
            ? <PieceGuideStatusHelp t={t} onShowGuide={() => setShowGuide(true)} />
            : null
        }
        boardNotice={
          !gameState.gameOver && countingLabel && !lgUp ? (
            <CountingBoardStrip
              t={t}
              label={countingLabel}
              canStart={canStartLocalCounting}
              canStop={canStopLocalCounting}
              onStart={handleStartCounting}
              onStop={handleStopCounting}
              onResign={handleResign}
              leaveUrgent={countingLeaveUrgent}
            />
          ) : null
        }
        boardActions={
          /* Shared Operate contract: counting strip owns exits; otherwise thumb-zone resign. */
          !lgUp && !gameState.gameOver && !countingLabel ? (
            <GameMobileActions t={t} onResign={handleResign} />
          ) : null
        }
        toolbar={
          reviewActive
            ? null
            : (isViewingHistory || (!gameState.gameOver && gameState.counting?.active)) ? (
              <>
                <CountingMovesLeftBadge counting={gameState.gameOver ? null : gameState.counting} />
                {isViewingHistory ? (
                  <button type="button"
                    onClick={() => setViewMoveIndex(null)}
                    className={gameMetaChipInteractiveClass}
                  >
                    {t('game.return_to_live')}
                  </button>
                ) : null}
              </>
            ) : null
        }
        sidePanel={
          <>
            <div
              data-testid="local-side-meta"
              className="rounded-card border border-border bg-surface-alt/90 px-3 py-2.5"
            >              <div className="flex items-center justify-between gap-3 text-micro font-semibold uppercase tracking-eyebrow text-text-dim">
                <span>{t('local.title')}</span>
                <span className="rounded-full px-2 py-1 bg-surface text-text-dim border border-border normal-case tracking-normal">
                  {viewAs === 'white' ? t('common.white') : t('common.black')}
                </span>
              </div>
              <div className="mt-3 flex items-center justify-between gap-2 border-t border-border pt-3">
                <span className="text-micro font-semibold uppercase tracking-eyebrow text-text-dim">
                  {t('local.view_as')}
                </span>
                <div className="flex items-center gap-1.5">
                  <button type="button"
                    onClick={() => setViewAs('white')}
                    className={viewAs === 'white' ? gameMetaChipSelectedClass : gameMetaChipInteractiveClass}
                  >
                    {t('common.white')}
                  </button>
                  <button type="button"
                    onClick={() => setViewAs('black')}
                    className={viewAs === 'black' ? gameMetaChipSelectedClass : gameMetaChipInteractiveClass}
                  >
                    {t('common.black')}
                  </button>
                </div>
              </div>
              <div className="mt-3 flex flex-col gap-2 border-t border-border pt-3">
                <label className="flex items-center justify-between gap-2 text-micro font-semibold uppercase tracking-eyebrow text-text-dim">
                  <span>{t('home.time_control')}</span>
                  <select
                    value={`${timeControl.initial}+${timeControl.increment}`}
                    onChange={(event) => {
                      const [initial, increment] = event.target.value.split('+').map(Number);
                      handleTimeControlChange(initial, increment);
                    }}
                    className="ui-input min-h-9 w-auto py-1 text-xs font-semibold normal-case tracking-normal"
                  >
                    {!TIME_PRESETS.some((preset) => preset.initial === timeControl.initial && preset.increment === timeControl.increment) && (
                      <option value={`${timeControl.initial}+${timeControl.increment}`}>
                        {formatTimeControl(timeControl.initial, timeControl.increment)}
                      </option>
                    )}
                    {TIME_PRESETS.map((preset) => (
                      <option key={preset.label} value={`${preset.initial}+${preset.increment}`}>
                        {preset.label}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={handleUndo}
                    disabled={gameState.moveHistory.length === 0}
                    className={`${gameMetaChipInteractiveClass} flex-1 disabled:opacity-40`}
                  >
                    {t('local.undo')}
                  </button>
                  <button
                    type="button"
                    onClick={handleReset}
                    className={`${gameMetaChipInteractiveClass} flex-1`}
                  >
                    {t('common.new_game')}
                  </button>
                </div>
              </div>
            </div>

            {!gameState.gameOver && countingLabel && lgUp && (
              <div className={`${countingPanelClass} px-4 py-3`}>
                <div className={`mb-1 ${countingTitleClass}`}>
                  {t('game.counting_title')}
                </div>
                <div className={countingLabelClass}>{countingLabel}</div>
                {canStartLocalCounting ? <CountingStartConsequence t={t} /> : null}
                {canStartLocalCounting && (
                  <button type="button"
                    onClick={handleStartCounting}
                    className={`mt-3 w-full ${countingStartButtonClass}`}
                  >
                    {t('game.counting_start')}
                  </button>
                )}
                {canStopLocalCounting && (
                  <button type="button"
                    onClick={handleStopCounting}
                    className={`mt-3 w-full ${countingStopButtonClass}`}
                  >
                    {t('game.counting_stop')}
                  </button>
                )}
                {!canStartLocalCounting ? <CountingHelpDisclosure t={t} /> : null}
              </div>
            )}

            {/* Inline Game Over Panel — suppressed while peak-end modal owns Rematch/New.
                Hot-seat Local has no single "you": keep color-victorious copy (not viewAs). */}
            {gameOverInfo && !showGameOverModal && (
              <GameOverPanel
                winner={gameOverInfo.winner}
                reason={gameOverInfo.reason}
                playerColor={null}
                onRematch={handleReset}
                onNewGame={() => navigate('/')}
                onAnalyze={gameState.moveHistory.length > 0
                  ? handleAnalyzeGame
                  : undefined
                }
                moreExtrasOnly={shareOpen || reviewOpen}
                moreExtras={
                  <>
                    {shareOpen ? (
                      <div className="space-y-2" data-testid="post-game-share-path">
                        <button
                          type="button"
                          onClick={() => setShareOpen(false)}
                          className="w-full px-3 py-2 text-left text-xs font-semibold text-text-dim underline-offset-4 transition-colors hover:text-text-bright hover:underline"
                        >
                          {t('game.hide_share')}
                        </button>
                        <PostGameSharePanel
                          analysisId={`local-${gameState.moveHistory.length}`}
                          rulesProfile={gameState.rulesProfile}
                          board={gameState.board}
                          lastMove={gameState.moveHistory[gameState.moveHistory.length - 1] ?? null}
                          moves={gameState.moveHistory}
                          moveCount={gameState.moveCount}
                          playerColor={viewAs}
                          whitePlayerName={t('common.white')}
                          blackPlayerName={t('common.black')}
                          winner={gameOverInfo.winner}
                          resultReason={gameOverInfo.reason}
                          gameMode="local"
                          timeControl={timeControl}
                        />
                      </div>
                    ) : null}
                    {reviewOpen ? (
                      <div className="space-y-2" data-testid="post-game-review-path">
                        <button
                          type="button"
                          onClick={() => setReviewOpen(false)}
                          className="w-full px-3 py-2 text-left text-xs font-semibold text-text-dim underline-offset-4 transition-colors hover:text-text-bright hover:underline"
                        >
                          {t('game.hide_review')}
                        </button>
                        <PostGameReviewPanel
                          mode={review.mode}
                          selectedMainLineMoveIndex={review.selectedMainLineMoveIndex}
                          analysisRootMoveIndex={review.analysisRootMoveIndex}
                          analysisLine={review.analysisLine}
                          controls={{
                            enterAnalysis: review.canEnterAnalysis,
                            resetAnalysis: review.canResetAnalysis,
                            stepBackward: review.canStepBackward,
                            stepForward: review.canStepForward,
                          }}
                          onEnterAnalysis={review.enterAnalysis}
                          onReturnToMainLine={review.returnToMainLine}
                          onResetAnalysis={review.resetAnalysis}
                          onStepBackward={review.stepBackward}
                          onStepForward={review.stepForward}
                          onJumpToStart={review.jumpToStart}
                          onJumpToEnd={review.jumpToEnd}
                          engineAnalysis={reviewEngine.analysis}
                          engineAnalyzing={reviewEngine.analyzing}
                          engineError={reviewEngine.error}
                          moves={gameState.moveHistory}
                          analysisId={`local-${gameState.moveHistory.length}`}
                          rulesProfile={gameState.rulesProfile}
                          playerColor={viewAs}
                          whitePlayerName={t('common.white')}
                          blackPlayerName={t('common.black')}
                          result={gameOverInfo ? (gameOverInfo.winner ?? 'draw') : null}
                          onJumpToMainLine={review.jumpToMainLine}
                        />
                      </div>
                    ) : null}
                    {!shareOpen && !reviewOpen ? (
                      <>
                        <button
                          type="button"
                          data-testid="post-game-share-expand"
                          onClick={() => {
                            setReviewOpen(false);
                            setShareOpen(true);
                          }}
                          className="ui-btn-secondary w-full px-3 py-2 text-xs font-semibold"
                        >
                          {t('game.show_share')}
                        </button>
                        {reviewActive ? (
                          <button
                            type="button"
                            data-testid="post-game-review-expand"
                            onClick={() => {
                              setShareOpen(false);
                              setReviewOpen(true);
                            }}
                            className="ui-btn-secondary w-full px-3 py-2 text-xs font-semibold"
                          >
                            {t('game.show_review')}
                          </button>
                        ) : null}
                      </>
                    ) : null}
                  </>
                }
              />
            )}

            {/* Pin resign above history — same desktop high-stakes lane as live/bot.
                During counting, demote behind leave (same contract as the board strip). */}
            {!gameState.gameOver && lgUp ? (
              <div data-testid="side-panel-high-stakes">
                {countingLabel ? (
                  <CountingLeaveDisclosure
                    t={t}
                    leaveUrgent={countingLeaveUrgent}
                    className=""
                    exitsClassName="mt-2 space-y-2"
                    toggleTestId="side-panel-counting-leave-toggle"
                    exitsTestId="side-panel-counting-leave-exits"
                  >
                    <ResignConfirmControls
                      onConfirm={handleResign}
                      resignLabelKey="game.resign"
                      confirmMessageKey="game.resign_confirm"
                      fullWidth
                      className="w-full py-2.5 px-3 bg-surface-alt hover:bg-danger/20 text-text hover:text-danger text-sm rounded-xl border border-border transition-colors"
                    />
                  </CountingLeaveDisclosure>
                ) : (
                  <ResignConfirmControls
                    onConfirm={handleResign}
                    resignLabelKey="game.resign"
                    confirmMessageKey="game.resign_confirm"
                    fullWidth
                    className="w-full py-2.5 px-3 bg-surface-alt hover:bg-danger/20 text-text hover:text-danger text-sm rounded-xl border border-border transition-colors"
                  />
                )}
              </div>
            ) : null}

            <button
              type="button"
              data-testid="piece-guide-side"
              onClick={() => setShowGuide(true)}
              className={sidePanelHelpActionClass}
            >
              {t('game.piece_guide')}
            </button>

            <MoveHistory
              moves={gameState.moveHistory}
              initialBoard={createInitialBoard()}
              currentMoveIndex={reviewActive ? review.selectedMainLineMoveIndex : viewMoveIndex ?? undefined}
              onMoveClick={reviewActive ? review.jumpToMainLine : handleMoveClick}
            />

            {shouldShowMoveNavHint(
              gameState.moveHistory.length,
              gameState.gameOver,
              viewMoveIndex != null,
            ) && (
              <div className="text-center text-micro text-text-dim">
                {t('game.nav_hint')}
              </div>
            )}

            {/* Mid-play leave: text link under history — not a twin of Piece Guide help. */}
            {!gameState.gameOver ? (
              <button
                type="button"
                data-testid="local-play-online"
                onClick={() => navigate('/')}
                className={sidePanelLeaveActionClass}
              >
                {t('local.play_online')}
              </button>
            ) : null}
          </>
        }
      />

      {gameOverInfo && showGameOverModal && (
        <GameOverModal
          winner={gameOverInfo.winner}
          reason={gameOverInfo.reason}
          playerColor={null}
          onRematch={handleReset}
          onNewGame={() => navigate('/')}
          onAnalyze={gameState.moveHistory.length > 0
            ? handleAnalyzeGame
            : undefined
          }
          onClose={() => {
            setShareOpen(false);
            setShowGameOverModal(false);
          }}
          moreExtrasOnly={shareOpen}
          moreExtras={
            shareOpen ? (
              <div className="space-y-2 text-left" data-testid="post-game-share-path">
                <button
                  type="button"
                  onClick={() => setShareOpen(false)}
                  className="w-full text-left text-sm font-semibold text-text-dim underline-offset-4 transition-colors hover:text-text-bright hover:underline"
                >
                  {t('game.hide_share')}
                </button>
                <PostGameSharePanel
                  analysisId={`local-${gameState.moveHistory.length}`}
                  rulesProfile={gameState.rulesProfile}
                  board={gameState.board}
                  lastMove={gameState.moveHistory[gameState.moveHistory.length - 1] ?? null}
                  moves={gameState.moveHistory}
                  moveCount={gameState.moveCount}
                  playerColor={viewAs}
                  whitePlayerName={t('common.white')}
                  blackPlayerName={t('common.black')}
                  winner={gameOverInfo.winner}
                  resultReason={gameOverInfo.reason}
                  gameMode="local"
                  timeControl={timeControl}
                  promoteShare={Boolean(gameOverInfo.winner && gameOverInfo.winner === viewAs)}
                />
              </div>
            ) : (
              <button
                type="button"
                data-testid="post-game-share-expand"
                onClick={() => setShareOpen(true)}
                className={
                  isPersonalWin
                    ? 'button-accent-contrast w-full px-3 py-2 text-sm font-semibold'
                    : 'ui-btn-secondary w-full px-3 py-2 text-sm font-semibold'
                }
              >
                {isPersonalWin ? t('gameover.share_win') : t('game.show_share')}
              </button>
            )
          }
        />
      )}

      <PieceGuide show={showGuide} onClose={() => setShowGuide(false)} />
    </>
  );
}
