import { cloneBoard, createEmptyBoard } from './engine';
import type { Board, CountingState, GameState, Move, Piece, PieceColor, PieceType, Position } from './types';

export { cloneBoard };

export type AnalysisSource = 'game' | 'local' | 'bot' | 'editor';

export type AnalysisPositionSnapshot = Pick<GameState, 'board' | 'turn' | 'counting'>;

export interface SerializedAnalysisPosition {
  position: string;
  counting: string | null;
}

export interface EngineStats {
  depth?: number;
  selDepth?: number;
  nodes?: number;
  nps?: number;
  source: 'service' | 'binary' | 'local';
}

export interface PositionAnalysisResult {
  evaluation: number;
  mate?: number | null;
  bestMove: { from: Position; to: Position } | null;
  principalVariation: string[];
  stats: EngineStats;
}

export interface BotMoveResult extends PositionAnalysisResult {
  move: { from: Position; to: Position } | null;
}

export interface EngineServiceAnalyzeRequest {
  variant: 'makruk';
  position: string;
  counting?: string | null;
  search: {
    movetimeMs?: number;
    depth?: number;
    nodes?: number;
  };
  multipv?: number;
}

export interface EngineServiceAnalyzeResponse {
  bestMoveUci: string | null;
  pvUci: string[];
  evalCp: number;
  mate?: number | null;
  depth?: number;
  selDepth?: number;
  nodes?: number;
  nps?: number;
}

const PIECE_TO_CHAR: Record<PieceType, string> = {
  K: 'K',
  M: 'M',
  S: 'S',
  R: 'R',
  N: 'N',
  P: 'P',
  PM: 'F',
};

const CHAR_TO_PIECE: Record<string, PieceType> = {
  K: 'K',
  M: 'M',
  S: 'S',
  R: 'R',
  N: 'N',
  P: 'P',
  F: 'PM',
};

export function serializeBoardPosition(board: Board): string {
  const ranks: string[] = [];

  for (let row = 7; row >= 0; row -= 1) {
    let rank = '';
    let emptyRun = 0;

    for (let col = 0; col < 8; col += 1) {
      const piece = board[row][col];

      if (!piece) {
        emptyRun += 1;
        continue;
      }

      if (emptyRun > 0) {
        rank += String(emptyRun);
        emptyRun = 0;
      }

      const base = PIECE_TO_CHAR[piece.type];
      rank += piece.color === 'white' ? base : base.toLowerCase();
    }

    if (emptyRun > 0) {
      rank += String(emptyRun);
    }

    ranks.push(rank);
  }

  return ranks.join('/');
}

export function deserializeBoardPosition(serialized: string): Board | null {
  const ranks = serialized.trim().split('/');
  if (ranks.length !== 8) return null;

  const board = createEmptyBoard();

  for (let rankIndex = 0; rankIndex < 8; rankIndex += 1) {
    const rank = ranks[rankIndex];
    let col = 0;

    for (const char of rank) {
      if (/\d/.test(char)) {
        col += Number(char);
        continue;
      }

      const upper = char.toUpperCase();
      const type = CHAR_TO_PIECE[upper];
      if (!type || col > 7) return null;

      board[7 - rankIndex][col] = {
        type,
        color: char === upper ? 'white' : 'black',
      };
      col += 1;
    }

    if (col !== 8) return null;
  }

  return board;
}

export function serializeAnalysisPosition(snapshot: AnalysisPositionSnapshot): SerializedAnalysisPosition {
  return {
    position: `${serializeBoardPosition(snapshot.board)} ${snapshot.turn === 'white' ? 'w' : 'b'}`,
    counting: snapshot.counting ? JSON.stringify(snapshot.counting) : null,
  };
}

/**
 * Canonical key for Opening Explorer / game_positions.
 * Includes Makruk counting state when present so identical boards with
 * different counting clocks do not collide.
 */
export function analysisPositionHash(snapshot: AnalysisPositionSnapshot): string {
  const serialized = serializeAnalysisPosition(snapshot);
  return serialized.counting
    ? `${serialized.position}#${serialized.counting}`
    : serialized.position;
}

export function deserializeAnalysisPosition(position: string, counting?: string | null): AnalysisPositionSnapshot | null {
  const [boardPart, turnPart] = position.trim().split(/\s+/);
  if (!boardPart || !turnPart) return null;

  const board = deserializeBoardPosition(boardPart);
  if (!board) return null;

  let turn: PieceColor;
  if (turnPart === 'w') {
    turn = 'white';
  } else if (turnPart === 'b') {
    turn = 'black';
  } else {
    return null;
  }

  let parsedCounting: CountingState | null = null;
  if (counting) {
    try {
      parsedCounting = JSON.parse(counting) as CountingState;
    } catch {
      parsedCounting = null;
    }
  }

  return { board, turn, counting: parsedCounting };
}

function coordToIndex(file: string, rank: string): Position | null {
  const col = file.charCodeAt(0) - 97;
  const row = Number(rank) - 1;
  if (Number.isNaN(row) || row < 0 || row > 7 || col < 0 || col > 7) return null;
  return { row, col };
}

export function positionToUciSquare(pos: Position): string {
  return `${String.fromCharCode(97 + pos.col)}${pos.row + 1}`;
}

export function moveToUci(move: { from: Position; to: Position } | Move): string {
  return `${positionToUciSquare(move.from)}${positionToUciSquare(move.to)}`;
}

export function uciToMove(uci: string): { from: Position; to: Position } | null {
  const normalized = uci.trim().toLowerCase();
  if (!/^[a-h][1-8][a-h][1-8][a-z]?$/.test(normalized)) return null;

  const from = coordToIndex(normalized[0], normalized[1]);
  const to = coordToIndex(normalized[2], normalized[3]);
  if (!from || !to) return null;

  return { from, to };
}

export function normalizeEngineFen(position: string): string {
  const parts = position.trim().split(/\s+/);
  if (!parts[0]) return position.trim();

  const board = parts[0].replaceAll('F', 'M').replaceAll('f', 'm');
  if (parts.length >= 4) return [board, ...parts.slice(1)].join(' ');
  if (parts.length === 2) return `${board} ${parts[1]} - - 0 1`;
  return [board, ...parts.slice(1)].join(' ');
}

/**
 * Build a Fairy-Stockfish FEN including Makruk counting fields.
 * Counting limit is set to the plies until the rules engine would draw, with
 * rule50=1 so the engine's counting clock starts at that same ply.
 */
export function serializeEngineFen(position: string, counting?: string | null): string {
  const parts = position.trim().split(/\s+/);
  if (!parts[0]) return position.trim();

  const board = parts[0].replaceAll('F', 'M').replaceAll('f', 'm');
  const side = parts[1] ?? 'w';

  let parsed: Partial<CountingState> | null = null;
  if (counting) {
    try {
      parsed = JSON.parse(counting) as Partial<CountingState>;
    } catch {
      parsed = null;
    }
  }

  if (!parsed || !(parsed.type === 'pieces_honor' || parsed.active === true)) {
    return `${board} ${side} - - 0 1`;
  }

  const countingSide = parsed.countingColor === 'white' ? 'w' : 'b';
  const strongerSide = parsed.strongerColor === 'black' ? 'b' : 'w';
  let pliesBeforeDraw: number;
  if (parsed.type === 'pieces_honor' && parsed.finalAttackPending && side === strongerSide) {
    pliesBeforeDraw = 1;
  } else {
    const limit = typeof parsed.limit === 'number' ? parsed.limit : 0;
    const currentCount = typeof parsed.currentCount === 'number' ? parsed.currentCount : 0;
    const remainingCountedMoves = Math.max(1, limit - currentCount + 1);
    pliesBeforeDraw = side === countingSide
      ? 2 * remainingCountedMoves - 1
      : 2 * remainingCountedMoves;
  }

  const clampedPlies = Math.max(1, Math.min(512, Math.round(pliesBeforeDraw)));
  return `${board} ${side} - ${clampedPlies} 1 1`;
}

export function pieceLabel(piece: Piece): string {
  const colorPrefix = piece.color === 'white' ? 'w' : 'b';
  return `${colorPrefix}${piece.type}`;
}
