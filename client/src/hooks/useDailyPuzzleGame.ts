import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { GameState, Move, Position } from '@shared/types';
import { getLegalMoves, makeMove } from '@shared/engine';
import { createGameStateFromPuzzle, getForcingMoves, getPliesRemaining, isThemeSatisfied } from '@shared/puzzleSolver';
import { DAILY_PUZZLE_HEARTS } from '@shared/dailyPuzzle';
import type { Puzzle } from '@shared/puzzlesRuntime';
import { translatePuzzleContent } from '../components/PuzzleShared';
import { useTranslation } from '../lib/i18n';
import { playCaptureSound, playCheckSound, playGameOverSound, playMoveSound } from '../lib/sounds';

export type DailyPuzzleStatus = 'playing' | 'solved';

export interface DailyPuzzleGame {
  gameState: GameState | null;
  selectedSquare: Position | null;
  legalMoves: Position[];
  hearts: number;
  status: DailyPuzzleStatus;
  solvedHearts: number | null;
  wrongMoveNotice: string | null;
  checkSquare: Position | null;
  handleSquareClick: (pos: Position) => void;
  handlePieceDrop: (from: Position, to: Position) => void;
}

interface UseDailyPuzzleGameParams {
  puzzle: Puzzle | null;
  onSolved: (heartsLeft: number) => void;
}

function isSameMove(move: Move, from: Position, to: Position): boolean {
  return move.from.row === from.row
    && move.from.col === from.col
    && move.to.row === to.row
    && move.to.col === to.col;
}

function pickOpponentReplyMove(puzzle: Puzzle, state: GameState): Move | null {
  const replies = getForcingMoves(state, puzzle);
  if (!replies.length) return null;
  const canonical = puzzle.solution[state.moveHistory.length];
  if (!canonical) return replies[0];
  return replies.find(move => isSameMove(move, canonical.from, canonical.to)) ?? replies[0];
}

function findCheckSquare(state: GameState | null): Position | null {
  if (!state?.isCheck) return null;
  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      const piece = state.board[row][col];
      if (piece && piece.type === 'K' && piece.color === state.turn) {
        return { row, col };
      }
    }
  }
  return null;
}

/**
 * Owns the daily puzzle's board state: legal moves, the five-heart counter,
 * opponent auto-replies, and the one-shot solved transition.
 */
export function useDailyPuzzleGame({ puzzle, onSolved }: UseDailyPuzzleGameParams): DailyPuzzleGame {
  const { t } = useTranslation();
  const [gameState, setGameState] = useState<GameState | null>(() => (
    puzzle ? createGameStateFromPuzzle(puzzle) : null
  ));
  const [selectedSquare, setSelectedSquare] = useState<Position | null>(null);
  const [legalMoves, setLegalMoves] = useState<Position[]>([]);
  const [hearts, setHearts] = useState(DAILY_PUZZLE_HEARTS);
  const [status, setStatus] = useState<DailyPuzzleStatus>('playing');
  const [solvedHearts, setSolvedHearts] = useState<number | null>(null);
  const [wrongMoveNotice, setWrongMoveNotice] = useState<string | null>(null);
  const autoReplyTimerRef = useRef<number | null>(null);
  const heartsRef = useRef(hearts);

  useEffect(() => {
    heartsRef.current = hearts;
  }, [hearts]);

  const stopAutoReplyTimer = useCallback(() => {
    if (autoReplyTimerRef.current !== null) {
      window.clearTimeout(autoReplyTimerRef.current);
      autoReplyTimerRef.current = null;
    }
  }, []);

  useEffect(() => stopAutoReplyTimer, [stopAutoReplyTimer]);

  const finishPuzzle = useCallback((heartsLeft: number) => {
    stopAutoReplyTimer();
    setStatus('solved');
    setSolvedHearts(heartsLeft);
    setSelectedSquare(null);
    setLegalMoves([]);
    setWrongMoveNotice(null);
    playGameOverSound();
    onSolved(heartsLeft);
  }, [onSolved, stopAutoReplyTimer]);

  const queueOpponentReply = useCallback((stateAfterPlayerMove: GameState) => {
    if (!puzzle) return;
    const replyMove = pickOpponentReplyMove(puzzle, stateAfterPlayerMove);
    if (isThemeSatisfied(puzzle, stateAfterPlayerMove) || !replyMove) {
      finishPuzzle(heartsRef.current);
      return;
    }

    stopAutoReplyTimer();
    autoReplyTimerRef.current = window.setTimeout(() => {
      autoReplyTimerRef.current = null;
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

      const satisfied = isThemeSatisfied(puzzle, replyState);
      const stuck = !satisfied && !getForcingMoves(replyState, puzzle).length && getPliesRemaining(puzzle, replyState) > 0;
      if (satisfied || stuck) {
        finishPuzzle(heartsRef.current);
      }
    }, 260);
  }, [finishPuzzle, puzzle, stopAutoReplyTimer]);

  const registerWrongMove = useCallback(() => {
    if (!puzzle) return;
    const nextHearts = Math.max(0, heartsRef.current - 1);
    setHearts(nextHearts);
    setSelectedSquare(null);
    setLegalMoves([]);
    const hintSource = puzzle.commonWrongMove ? (puzzle.wrongMoveExplanation || puzzle.hint1) : puzzle.hint1;
    const hint = translatePuzzleContent(hintSource, t);
    setWrongMoveNotice(
      nextHearts > 0
        ? t('daily.wrong_move', { remaining: nextHearts, hint })
        : t('daily.wrong_move_out_of_hearts', { hint }),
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

  const isCorrectMove = useCallback((from: Position, to: Position) => (
    gameState && puzzle ? getForcingMoves(gameState, puzzle).some(move => isSameMove(move, from, to)) : false
  ), [gameState, puzzle]);

  const handleSquareClick = useCallback((pos: Position) => {
    if (!gameState || !puzzle || status !== 'playing' || gameState.turn !== puzzle.sideToMove) return;

    if (selectedSquare && legalMoves.some(move => move.row === pos.row && move.col === pos.col)) {
      if (isCorrectMove(selectedSquare, pos)) {
        applyCorrectMove(selectedSquare, pos);
      } else {
        registerWrongMove();
      }
      return;
    }

    const piece = gameState.board[pos.row][pos.col];
    if (piece && piece.color === puzzle.sideToMove) {
      setSelectedSquare(pos);
      setLegalMoves(getLegalMoves(gameState.board, pos));
    } else {
      setSelectedSquare(null);
      setLegalMoves([]);
    }
  }, [applyCorrectMove, gameState, isCorrectMove, legalMoves, puzzle, registerWrongMove, selectedSquare, status]);

  const handlePieceDrop = useCallback((from: Position, to: Position) => {
    if (!gameState || !puzzle || status !== 'playing' || gameState.turn !== puzzle.sideToMove) return;
    const piece = gameState.board[from.row][from.col];
    if (!piece || piece.color !== puzzle.sideToMove) return;
    if (!getLegalMoves(gameState.board, from).some(move => move.row === to.row && move.col === to.col)) return;

    if (isCorrectMove(from, to)) {
      applyCorrectMove(from, to);
    } else {
      registerWrongMove();
    }
  }, [applyCorrectMove, gameState, isCorrectMove, puzzle, registerWrongMove, status]);

  const checkSquare = useMemo(() => findCheckSquare(gameState), [gameState]);

  return {
    gameState,
    selectedSquare,
    legalMoves,
    hearts,
    status,
    solvedHearts,
    wrongMoveNotice,
    checkSquare,
    handleSquareClick,
    handlePieceDrop,
  };
}
