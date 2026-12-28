import type { GameState, LastMove, Move, Position } from '@shared/types';
import type { PositionAnalysisResult } from '@shared/engineAdapter';

export type ReviewMode = 'mainLine' | 'analysis';

export interface ReviewControls {
  mode: ReviewMode;
  currentState: GameState;
  currentMoveHistory: Move[];
  currentLastMove: Move | LastMove | null;
  currentCheckSquare: Position | null;
  selectedMainLineMoveIndex: number;
  analysisRootMoveIndex: number | null;
  analysisLine: Move[];
  legalMoves: Position[];
  selectedSquare: Position | null;
  canEnterAnalysis: boolean;
  canResetAnalysis: boolean;
  canStepBackward: boolean;
  canStepForward: boolean;
  enterAnalysis: () => void;
  returnToMainLine: () => void;
  resetAnalysis: () => void;
  stepBackward: () => void;
  stepForward: () => void;
  jumpToStart: () => void;
  jumpToEnd: () => void;
  jumpToMainLine: (moveIndex: number) => void;
  handleSquareClick: (pos: Position) => void;
  handlePieceDrop: (from: Position, to: Position) => void;
}

export interface ReviewEngineControls {
  analysis: PositionAnalysisResult | null;
  analyzing: boolean;
  error: string | null;
}
