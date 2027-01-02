import { Board, Piece, PieceColor, PieceType, Position, Move, GameState, CountingState, MakrukRulesProfile, ResultReason, LastMove } from './types';
import {
  SPECIAL_BOARD_HONOR_CLOCK_MS,
  getCountingStateFromSummary,
  hasUnpromotedPawnMove,
  hasUnpromotedPawns,
  isBareKingsOnlyFromSummary,
  isPiecesHonorImmediateDrawFromSummary,
  summarizeBoard,
  type BoardSummary,
} from './makrukRules';
import {
  advanceFederationCounting,
  getFederationCountingState,
  getFederationPositionKey,
  getSpecialBoardHonorCountingState,
  isThreefoldRepetition,
} from './federationRules';

export function createEmptyBoard(): Board {
  return Array.from({ length: 8 }, () => Array(8).fill(null));
}

export function createInitialBoard(): Board {
  const board: Board = createEmptyBoard();

  // White pieces (rows 0-2)
  const whiteBackRank: PieceType[] = ['R', 'N', 'S', 'K', 'M', 'S', 'N', 'R'];
  for (let col = 0; col < 8; col++) {
    board[0][col] = { type: whiteBackRank[col], color: 'white' };
    board[2][col] = { type: 'P', color: 'white' };
  }

  // Black pieces (rows 5-7)
  const blackBackRank: PieceType[] = ['R', 'N', 'S', 'M', 'K', 'S', 'N', 'R'];
  for (let col = 0; col < 8; col++) {
    board[7][col] = { type: blackBackRank[col], color: 'black' };
    board[5][col] = { type: 'P', color: 'black' };
  }

  return board;
}

export function createInitialGameState(
  whiteTime: number,
  blackTime: number,
  rulesProfile: MakrukRulesProfile = 'legacy-playok',
): GameState {
  const board = createInitialBoard();
  const federation = rulesProfile === 'federation-2569';
  return {
    board,
    turn: 'white',
    moveHistory: [],
    lastMove: null,
    isCheck: false,
    isCheckmate: false,
    isStalemate: false,
    isDraw: false,
    gameOver: false,
    winner: null,
    resultReason: null,
    counting: federation ? getFederationCountingState(board, 'white') : null,
    rulesProfile,
    repetitionKeys: federation ? [getFederationPositionKey(board, 'white')] : undefined,
    whiteTime,
    blackTime,
    lastMoveTime: Date.now(),
    moveCount: 0,
  };
}

export function cloneBoard(board: Board): Board {
  const copy: Board = new Array(8);
  for (let row = 0; row < 8; row++) {
    const cells = board[row];
    const clonedRow: (Piece | null)[] = new Array(8);
    for (let col = 0; col < 8; col++) {
      const cell = cells[col];
      clonedRow[col] = cell ? { type: cell.type, color: cell.color } : null;
    }
    copy[row] = clonedRow;
  }
  return copy;
}

export function getPromotionRank(color: PieceColor): number {
  return color === 'white' ? 5 : 2;
}

export function isPromotionSquare(color: PieceColor, row: number): boolean {
  return row === getPromotionRank(color);
}

export function shouldPromotePawn(piece: Piece, to: Position): boolean {
  return piece.type === 'P' && isPromotionSquare(piece.color, to.row);
}

export function createPromotedPawn(color: PieceColor): Piece {
  return { type: 'PM', color };
}

export function findKing(board: Board, color: PieceColor): Position | null {
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = board[row][col];
      if (piece && piece.type === 'K' && piece.color === color) {
        return { row, col };
      }
    }
  }
  return null;
}

function getInitialCountingState(board: Board): CountingState | null {
  return getCountingStateFromSummary(summarizeBoard(board));
}

function cloneCountingState(counting: CountingState): CountingState {
  return { ...counting };
}

function getNextCountingState(previous: CountingState | null, summary: BoardSummary): CountingState | null {
  const fresh = getCountingStateFromSummary(summary);
  if (!fresh) return null;

  if (
    previous &&
    previous.type === fresh.type &&
    previous.countingColor === fresh.countingColor &&
    previous.strongerColor === fresh.strongerColor
  ) {
    return {
      ...fresh,
      active: previous.active,
      startCount: previous.startCount ?? fresh.startCount ?? fresh.currentCount,
      currentCount: previous.currentCount,
      limit: previous.type === 'pieces_honor' ? previous.limit : fresh.limit,
      finalAttackPending: previous.finalAttackPending,
    };
  }

  return fresh;
}

/** The slice of game state needed to decide whether a counting request is legal. */
export interface CountingRequestState {
  board: Board;
  turn: PieceColor;
  whiteTime: number;
  blackTime: number;
  counting: CountingState | null;
  gameOver: boolean;
}

/** Counting rules also depend on which profile the game runs under. */
export interface CountingStateSlice extends CountingRequestState {
  rulesProfile?: MakrukRulesProfile;
}

/**
 * กติกา ๒๕๖๙ ข้อ ข ๔.๒: while Bia are still on the board, the side to move may ask for a
 * board-honor count when its clock is under five minutes and the Bia formation is frozen.
 */
export function canRequestSpecialBoardHonorCount(state: CountingRequestState): boolean {
  if (state.gameOver) return false;
  if (state.counting?.active) return false;
  if (!hasUnpromotedPawns(state.board)) return false;
  if (hasUnpromotedPawnMove(state.board)) return false;

  const sideTime = state.turn === 'white' ? state.whiteTime : state.blackTime;
  return sideTime < SPECIAL_BOARD_HONOR_CLOCK_MS;
}

export function canStartCounting(state: CountingStateSlice): boolean {
  if (state.rulesProfile === 'federation-2569') {
    return canRequestSpecialBoardHonorCount(state);
  }

  return Boolean(
    state.counting &&
    state.counting.type === 'board_honor' &&
    !state.gameOver &&
    !state.counting.active &&
    state.turn === state.counting.countingColor,
  );
}

export function canStopCounting(state: CountingStateSlice): boolean {
  return state.rulesProfile !== 'federation-2569' && Boolean(
    state.counting &&
    state.counting.type === 'board_honor' &&
    !state.gameOver &&
    state.counting.active &&
    state.turn === state.counting.countingColor,
  );
}

export function startCounting(state: GameState): GameState | null {
  if (!canStartCounting(state)) return null;

  if (state.rulesProfile === 'federation-2569') {
    return { ...state, counting: getSpecialBoardHonorCountingState(state.turn) };
  }

  if (!state.counting) return null;

  const fresh = getInitialCountingState(state.board);
  const startCount = state.counting.startCount ?? fresh?.startCount ?? fresh?.currentCount ?? state.counting.currentCount;

  return {
    ...state,
    counting: {
      ...state.counting,
      active: true,
      currentCount: startCount,
      startCount,
      finalAttackPending: false,
    },
  };
}

export function stopCounting(state: GameState): GameState | null {
  if (!canStopCounting(state) || !state.counting) return null;

  return {
    ...state,
    counting: {
      ...state.counting,
      active: false,
      finalAttackPending: false,
    },
  };
}

const PIECE_CODES: Record<PieceType, number> = {
  K: 1,
  M: 2,
  S: 3,
  R: 4,
  N: 5,
  P: 6,
  PM: 7,
};

const KING_OFFSETS: ReadonlyArray<readonly [number, number]> = [
  [-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1],
];
const DIAGONAL_OFFSETS: ReadonlyArray<readonly [number, number]> = [
  [-1, -1], [-1, 1], [1, -1], [1, 1],
];
const ROOK_OFFSETS: ReadonlyArray<readonly [number, number]> = [
  [-1, 0], [1, 0], [0, -1], [0, 1],
];
const KNIGHT_OFFSETS: ReadonlyArray<readonly [number, number]> = [
  [-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1],
];

const flatBoardCache = new WeakMap<Board, Int8Array>();

function boardToFlat(board: Board): Int8Array {
  const cached = flatBoardCache.get(board);
  if (cached) return cached;
  const flat = new Int8Array(64);
  for (let row = 0; row < 8; row++) {
    const cells = board[row];
    for (let col = 0; col < 8; col++) {
      const piece = cells[col];
      if (!piece) continue;
      const code = PIECE_CODES[piece.type];
      flat[row * 8 + col] = piece.color === 'white' ? code : -code;
    }
  }
  flatBoardCache.set(board, flat);
  return flat;
}

function flatToPosition(index: number): Position {
  return { row: index >> 3, col: index & 7 };
}

function pieceKind(code: number): number {
  return code < 0 ? -code : code;
}

function canLandOn(flat: Int8Array, target: number, white: boolean): boolean {
  const occupant = flat[target];
  if (occupant === 0) return true;
  return (occupant > 0) !== white && pieceKind(occupant) !== 1;
}

function isSquareAttackedFlat(flat: Int8Array, target: number, byWhite: boolean): boolean {
  const targetRow = target >> 3;
  const targetCol = target & 7;
  const sign = byWhite ? 1 : -1;
  const forward = byWhite ? 1 : -1;

  const pawnRow = targetRow - forward;
  if (pawnRow >= 0 && pawnRow < 8) {
    const base = pawnRow * 8;
    if (targetCol > 0 && flat[base + targetCol - 1] === 6 * sign) return true;
    if (targetCol < 7 && flat[base + targetCol + 1] === 6 * sign) return true;
    if (flat[base + targetCol] === 3 * sign) return true;
  }

  for (let i = 0; i < KING_OFFSETS.length; i++) {
      const dr = KING_OFFSETS[i][0];
      const dc = KING_OFFSETS[i][1];
    const r = targetRow + dr;
    const c = targetCol + dc;
    if (r < 0 || r >= 8 || c < 0 || c >= 8) continue;
    if (flat[r * 8 + c] === sign) return true;
  }

  for (let i = 0; i < DIAGONAL_OFFSETS.length; i++) {
      const dr = DIAGONAL_OFFSETS[i][0];
      const dc = DIAGONAL_OFFSETS[i][1];
    const r = targetRow + dr;
    const c = targetCol + dc;
    if (r < 0 || r >= 8 || c < 0 || c >= 8) continue;
    const code = flat[r * 8 + c];
    if (code === 2 * sign || code === 3 * sign || code === 7 * sign) return true;
  }

  for (let i = 0; i < KNIGHT_OFFSETS.length; i++) {
      const dr = KNIGHT_OFFSETS[i][0];
      const dc = KNIGHT_OFFSETS[i][1];
    const r = targetRow + dr;
    const c = targetCol + dc;
    if (r < 0 || r >= 8 || c < 0 || c >= 8) continue;
    if (flat[r * 8 + c] === 5 * sign) return true;
  }

  const rookCode = 4 * sign;
  const rowBase = targetRow * 8;
  for (let c = targetCol - 1; c >= 0; c--) {
    const code = flat[rowBase + c];
    if (code !== 0) {
      if (code === rookCode) return true;
      break;
    }
  }
  for (let c = targetCol + 1; c < 8; c++) {
    const code = flat[rowBase + c];
    if (code !== 0) {
      if (code === rookCode) return true;
      break;
    }
  }
  for (let r = targetRow - 1; r >= 0; r--) {
    const code = flat[r * 8 + targetCol];
    if (code !== 0) {
      if (code === rookCode) return true;
      break;
    }
  }
  for (let r = targetRow + 1; r < 8; r++) {
    const code = flat[r * 8 + targetCol];
    if (code !== 0) {
      if (code === rookCode) return true;
      break;
    }
  }

  return false;
}

function findKingSquare(flat: Int8Array, white: boolean): number {
  const kingCode = white ? 1 : -1;
  for (let square = 0; square < 64; square++) {
    if (flat[square] === kingCode) return square;
  }
  return -1;
}

function isInCheckAt(flat: Int8Array, kingSquare: number, white: boolean): boolean {
  return kingSquare >= 0 && isSquareAttackedFlat(flat, kingSquare, !white);
}

function isInCheckFlat(flat: Int8Array, white: boolean): boolean {
  return isInCheckAt(flat, findKingSquare(flat, white), white);
}

function applyFlatMove(flat: Int8Array, from: number, to: number): void {
  const piece = flat[from];
  flat[to] = piece;
  flat[from] = 0;
  const rank = to >> 3;
  if (piece === 6 && rank === 5) flat[to] = 7;
  else if (piece === -6 && rank === 2) flat[to] = -7;
}

function isLegalFlatMove(
  flat: Int8Array,
  from: number,
  to: number,
  white: boolean,
  kingSquare: number,
): boolean {
  const piece = flat[from];
  const captured = flat[to];
  flat[from] = 0;
  flat[to] = piece;
  const rank = to >> 3;
  if (piece === 6 && rank === 5) flat[to] = 7;
  else if (piece === -6 && rank === 2) flat[to] = -7;
  const inCheck = isInCheckAt(flat, from === kingSquare ? to : kingSquare, white);
  flat[from] = piece;
  flat[to] = captured;
  return !inCheck;
}

function getRawTargets(flat: Int8Array, from: number): number[] {
  const piece = flat[from];
  if (piece === 0) return [];
  const kind = pieceKind(piece);
  const white = piece > 0;
  const row = from >> 3;
  const col = from & 7;
  const forward = white ? 1 : -1;
  const targets: number[] = [];

  if (kind === 1) {
    for (let i = 0; i < KING_OFFSETS.length; i++) {
      const dr = KING_OFFSETS[i][0];
      const dc = KING_OFFSETS[i][1];
      const r = row + dr;
      const c = col + dc;
      if (r < 0 || r >= 8 || c < 0 || c >= 8) continue;
      const target = r * 8 + c;
      if (canLandOn(flat, target, white)) targets.push(target);
    }
  } else if (kind === 2 || kind === 7) {
    for (let i = 0; i < DIAGONAL_OFFSETS.length; i++) {
      const dr = DIAGONAL_OFFSETS[i][0];
      const dc = DIAGONAL_OFFSETS[i][1];
      const r = row + dr;
      const c = col + dc;
      if (r < 0 || r >= 8 || c < 0 || c >= 8) continue;
      const target = r * 8 + c;
      if (canLandOn(flat, target, white)) targets.push(target);
    }
  } else if (kind === 3) {
    for (let i = 0; i < DIAGONAL_OFFSETS.length; i++) {
      const dr = DIAGONAL_OFFSETS[i][0];
      const dc = DIAGONAL_OFFSETS[i][1];
      const r = row + dr;
      const c = col + dc;
      if (r < 0 || r >= 8 || c < 0 || c >= 8) continue;
      const target = r * 8 + c;
      if (canLandOn(flat, target, white)) targets.push(target);
    }
    const r = row + forward;
    if (r >= 0 && r < 8) {
      const target = r * 8 + col;
      if (canLandOn(flat, target, white)) targets.push(target);
    }
  } else if (kind === 4) {
    for (let i = 0; i < ROOK_OFFSETS.length; i++) {
      const dr = ROOK_OFFSETS[i][0];
      const dc = ROOK_OFFSETS[i][1];
      for (let dist = 1; dist < 8; dist++) {
        const r = row + dr * dist;
        const c = col + dc * dist;
        if (r < 0 || r >= 8 || c < 0 || c >= 8) break;
        const target = r * 8 + c;
        if (canLandOn(flat, target, white)) targets.push(target);
        if (flat[target] !== 0) break;
      }
    }
  } else if (kind === 5) {
    for (let i = 0; i < KNIGHT_OFFSETS.length; i++) {
      const dr = KNIGHT_OFFSETS[i][0];
      const dc = KNIGHT_OFFSETS[i][1];
      const r = row + dr;
      const c = col + dc;
      if (r < 0 || r >= 8 || c < 0 || c >= 8) continue;
      const target = r * 8 + c;
      if (canLandOn(flat, target, white)) targets.push(target);
    }
  } else if (kind === 6) {
    const r = row + forward;
    if (r >= 0 && r < 8) {
      const straight = r * 8 + col;
      if (flat[straight] === 0) targets.push(straight);
      for (const dc of [-1, 1]) {
        const c = col + dc;
        if (c < 0 || c >= 8) continue;
        const target = r * 8 + c;
        const occupant = flat[target];
        if (occupant !== 0 && (occupant > 0) !== white && pieceKind(occupant) !== 1) {
          targets.push(target);
        }
      }
    }
  }

  return targets;
}

function collectLegalTargets(
  flat: Int8Array,
  from: number,
  white: boolean,
  kingSquare: number,
  out: number[],
): void {
  const raw = getRawTargets(flat, from);
  for (const to of raw) {
    if (isLegalFlatMove(flat, from, to, white, kingSquare)) out.push(to);
  }
}

function hasAnyLegalMoveFlat(flat: Int8Array, white: boolean): boolean {
  const kingSquare = findKingSquare(flat, white);
  for (let square = 0; square < 64; square++) {
    const piece = flat[square];
    if (piece === 0 || (piece > 0) !== white) continue;
    for (const to of getRawTargets(flat, square)) {
      if (isLegalFlatMove(flat, square, to, white, kingSquare)) return true;
    }
  }
  return false;
}

export function isInCheck(board: Board, color: PieceColor): boolean {
  return isInCheckFlat(boardToFlat(board), color === 'white');
}

export function getCheckStatus(board: Board): { white: boolean; black: boolean } {
  const flat = boardToFlat(board);
  return {
    white: isInCheckFlat(flat, true),
    black: isInCheckFlat(flat, false),
  };
}

export function getLegalMoves(board: Board, pos: Position): Position[] {
  const flat = boardToFlat(board);
  const from = pos.row * 8 + pos.col;
  const piece = flat[from];
  if (piece === 0) return [];
  const targets: number[] = [];
  const white = piece > 0;
  collectLegalTargets(flat, from, white, findKingSquare(flat, white), targets);
  return targets.map(flatToPosition);
}

export function hasAnyLegalMoves(board: Board, color: PieceColor): boolean {
  return hasAnyLegalMoveFlat(boardToFlat(board), color === 'white');
}

export function hasLegalMoveTo(board: Board, color: PieceColor, target: Position): boolean {
  if (target.row < 0 || target.row > 7 || target.col < 0 || target.col > 7) return false;
  const flat = boardToFlat(board);
  const targetIndex = target.row * 8 + target.col;
  const white = color === 'white';
  const kingSquare = findKingSquare(flat, white);
  for (let square = 0; square < 64; square++) {
    const piece = flat[square];
    if (piece === 0 || (piece > 0) !== white) continue;
    if (!getRawTargets(flat, square).includes(targetIndex)) continue;
    if (isLegalFlatMove(flat, square, targetIndex, white, kingSquare)) return true;
  }
  return false;
}

export function moveGivesCheck(board: Board, from: Position, to: Position): boolean {
  const flat = boardToFlat(board).slice();
  const fromIndex = from.row * 8 + from.col;
  const toIndex = to.row * 8 + to.col;
  const piece = flat[fromIndex];
  if (piece === 0) return false;
  applyFlatMove(flat, fromIndex, toIndex);
  return isInCheckFlat(flat, piece < 0);
}

export function makeMove(state: GameState, from: Position, to: Position): GameState | null {
  if (state.gameOver) return null;
  const piece = state.board[from.row][from.col];
  if (!piece) return null;
  if (piece.color !== state.turn) return null;

  const flat = boardToFlat(state.board);
  const fromIndex = from.row * 8 + from.col;
  const toIndex = to.row * 8 + to.col;
  if (!getRawTargets(flat, fromIndex).includes(toIndex)) return null;
  const white = piece.color === 'white';
  if (!isLegalFlatMove(flat, fromIndex, toIndex, white, findKingSquare(flat, white))) return null;

  const newBoard = cloneBoard(state.board);
  const captured = newBoard[to.row][to.col];
  newBoard[to.row][to.col] = newBoard[from.row][from.col];
  newBoard[from.row][from.col] = null;

  const movedPiece = { ...piece };
  const capturedPiece = captured ? { ...captured } : null;
  let promoted = false;
  let promotion: PieceType | null = null;
  const movedBoardPiece = newBoard[to.row][to.col]!;
  if (shouldPromotePawn(movedBoardPiece, to)) {
    newBoard[to.row][to.col] = createPromotedPawn(movedBoardPiece.color);
    promoted = true;
    promotion = 'PM';
  }

  const move: Move = {
    from,
    to,
    movedPiece,
    captured: capturedPiece,
    capturedPiece,
    promoted,
    promotion,
  };
  const lastMove: LastMove = {
    from,
    to,
    movedPiece,
    capturedPiece,
    promotion,
  };
  const nextTurn: PieceColor = state.turn === 'white' ? 'black' : 'white';
  const nextFlat = flat.slice();
  applyFlatMove(nextFlat, fromIndex, toIndex);
  const nextWhite = nextTurn === 'white';
  const check = isInCheckFlat(nextFlat, nextWhite);
  const hasLegal = hasAnyLegalMoveFlat(nextFlat, nextWhite);

  const isCheckmate = check && !hasLegal;
  const isStalemate = !check && !hasLegal;
  const summary = summarizeBoard(newBoard);
  const federation = state.rulesProfile === 'federation-2569';
  let counting: CountingState | null = null;
  let repetitionKeys = state.repetitionKeys;
  let winner: PieceColor | null = null;
  let resultReason: ResultReason = null;
  let isDraw = false;
  let gameOver = false;

  if (federation) {
    if (isCheckmate) {
      gameOver = true;
      winner = state.turn;
      resultReason = 'checkmate';
    } else if (isStalemate) {
      isDraw = true;
      gameOver = true;
      resultReason = 'stalemate';
    } else if (isBareKingsOnlyFromSummary(summary)) {
      isDraw = true;
      gameOver = true;
      resultReason = 'insufficient_material';
    } else {
      const step = advanceFederationCounting(state.counting, newBoard, state.turn);
      counting = step.counting;
      const nextKey = getFederationPositionKey(newBoard, nextTurn);
      repetitionKeys = [...(state.repetitionKeys ?? []), nextKey];
      if (step.draw) {
        isDraw = true;
        gameOver = true;
        counting = null;
        resultReason = 'counting_rule';
      } else if (isThreefoldRepetition(repetitionKeys, nextKey)) {
        isDraw = true;
        gameOver = true;
        counting = null;
        resultReason = 'repetition';
      }
    }
  } else {
    counting = getNextCountingState(state.counting, summary);
    winner = isCheckmate ? state.turn : null;
    resultReason = isCheckmate ? 'checkmate' : null;

    if (!gameOver && counting?.type === 'pieces_honor' && isPiecesHonorImmediateDrawFromSummary(summary, counting.strongerColor)) {
      isDraw = true;
      gameOver = true;
      winner = null;
      resultReason = 'counting_rule';
    }

    if (!gameOver && counting?.active && state.turn === counting.countingColor) {
      counting = cloneCountingState(counting);
      counting.currentCount += 1;

      if (counting.type === 'board_honor') {
        // Board honor draws only after the counting side completes the 65th move.
        if (counting.currentCount > counting.limit) {
          isDraw = true;
          gameOver = true;
          winner = null;
          resultReason = 'counting_rule';
        }
      } else if (counting.currentCount > counting.limit) {
        isDraw = true;
        gameOver = true;
        winner = null;
        resultReason = 'counting_rule';
      } else if (counting.currentCount === counting.limit) {
        counting.finalAttackPending = true;
      }
    } else if (!gameOver && counting?.type === 'pieces_honor' && counting.finalAttackPending && state.turn === counting.strongerColor) {
      counting = cloneCountingState(counting);
      counting.finalAttackPending = false;

      if (!isCheckmate) {
        isDraw = true;
        gameOver = true;
        winner = null;
        resultReason = 'counting_rule';
      }
    }

    if (!gameOver && isCheckmate) {
      gameOver = true;
    }

    if (!gameOver && isStalemate) {
      isDraw = true;
      gameOver = true;
      winner = null;
      resultReason = 'stalemate';
    }

    if (!gameOver && isBareKingsOnlyFromSummary(summary)) {
      isDraw = true;
      gameOver = true;
      winner = null;
      resultReason = 'insufficient_material';
    }
  }

  return {
    ...state,
    board: newBoard,
    turn: nextTurn,
    moveHistory: [...state.moveHistory, move],
    lastMove,
    isCheck: check,
    isCheckmate,
    isStalemate,
    isDraw,
    gameOver,
    winner,
    resultReason,
    counting: gameOver ? null : counting,
    rulesProfile: state.rulesProfile ?? 'legacy-playok',
    repetitionKeys,
    moveCount: state.moveCount + 1,
  };
}

function inferReplayMovedPiece(move: Move, state: GameState): Piece {
  const boardPiece = state.board[move.from.row][move.from.col];
  if (boardPiece) return { ...boardPiece };
  if (move.movedPiece) return { ...move.movedPiece };
  return {
    type: move.promoted || move.promotion === 'PM' ? 'PM' : 'P',
    color: state.turn,
  };
}

function applyRecordedMoveForReplay(state: GameState, move: Move): GameState {
  const strictReplay = makeMove(state, move.from, move.to);
  if (strictReplay) {
    return strictReplay;
  }

  const board = cloneBoard(state.board);
  const movedPiece = inferReplayMovedPiece(move, state);
  board[move.from.row][move.from.col] = null;
  board[move.to.row][move.to.col] = move.promoted || move.promotion === 'PM'
    ? createPromotedPawn(movedPiece.color)
    : { ...movedPiece };

  const nextTurn: PieceColor = state.turn === 'white' ? 'black' : 'white';
  const check = isInCheck(board, nextTurn);
  const hasLegal = hasAnyLegalMoves(board, nextTurn);
  const isCheckmate = check && !hasLegal;
  const isStalemate = !check && !hasLegal;
  const winner: PieceColor | null = isCheckmate ? state.turn : null;
  const resultReason: ResultReason = isCheckmate ? 'checkmate' : isStalemate ? 'stalemate' : null;

  return {
    ...state,
    board,
    turn: nextTurn,
    moveHistory: [...state.moveHistory, move],
    lastMove: {
      from: move.from,
      to: move.to,
      movedPiece,
      capturedPiece: move.capturedPiece ?? move.captured ?? null,
      promotion: move.promotion ?? (move.promoted ? 'PM' : null),
    },
    isCheck: check,
    isCheckmate,
    isStalemate,
    isDraw: isStalemate,
    gameOver: isCheckmate || isStalemate,
    winner,
    resultReason,
    counting: null,
    moveCount: state.moveCount + 1,
  };
}

export function posToAlgebraic(pos: Position): string {
  const file = String.fromCharCode(97 + pos.col); // a-h
  const rank = (pos.row + 1).toString(); // 1-8
  return file + rank;
}

export function moveToNotation(move: Move, piece: Piece): string {
  const pieceNames: Record<PieceType, string> = {
    K: 'K', M: 'M', S: 'S', R: 'R', N: 'N', P: '', PM: 'M'
  };
  const prefix = pieceNames[piece.type];
  const capture = move.captured ? 'x' : '';
  const dest = posToAlgebraic(move.to);
  const promo = move.promoted ? '=M' : '';
  return `${prefix}${capture}${dest}${promo}`;
}

export function getBoardAtMove(initialBoard: Board, moves: Move[], moveIndex: number): Board {
  let board = cloneBoard(initialBoard);
  const count = Math.min(moveIndex + 1, moves.length);
  for (let i = 0; i < count; i++) {
    const move = moves[i];
    board[move.to.row][move.to.col] = board[move.from.row][move.from.col];
    board[move.from.row][move.from.col] = null;
    if (move.promoted) {
      const piece = board[move.to.row][move.to.col]!;
      board[move.to.row][move.to.col] = createPromotedPawn(piece.color);
    }
  }
  return board;
}

export function getPositionAtPly(moves: Move[], plyIndex: number, initialState?: GameState): GameState {
  const targetIndex = Math.max(-1, Math.min(moves.length - 1, plyIndex));
  let state = initialState
    ? {
        ...initialState,
        board: cloneBoard(initialState.board),
        moveHistory: [],
        lastMove: initialState.lastMove
          ? {
              ...initialState.lastMove,
              movedPiece: { ...initialState.lastMove.movedPiece },
              capturedPiece: initialState.lastMove.capturedPiece ? { ...initialState.lastMove.capturedPiece } : null,
            }
          : null,
        counting: initialState.counting ? { ...initialState.counting } : null,
        repetitionKeys: initialState.repetitionKeys ? [...initialState.repetitionKeys] : undefined,
      }
    : createInitialGameState(0, 0);

  for (let i = 0; i <= targetIndex; i += 1) {
    state = applyRecordedMoveForReplay(state, moves[i]);
  }

  return state;
}

export function getMoveAtIndex(moves: Move[], moveIndex: number): Move | null {
  if (moveIndex < 0 || moveIndex >= moves.length) {
    return null;
  }

  return moves[moveIndex] ?? null;
}

export function getLastMoveForView(
  state: { moveHistory: Move[]; lastMove?: Move | LastMove | null } | null,
  viewMoveIndex: number | null | undefined = null,
): Move | LastMove | null {
  if (!state || state.moveHistory.length === 0) {
    return null;
  }

  const latestMoveIndex = state.moveHistory.length - 1;
  if (viewMoveIndex === null || viewMoveIndex === undefined || viewMoveIndex === latestMoveIndex) {
    return state.lastMove ?? getMoveAtIndex(state.moveHistory, latestMoveIndex);
  }

  return getMoveAtIndex(state.moveHistory, viewMoveIndex);
}

export function getAllLegalMoves(board: Board, color: PieceColor): Array<{ from: Position; to: Position }> {
  const moves: Array<{ from: Position; to: Position }> = [];
  const flat = boardToFlat(board);
  const white = color === 'white';
  const kingSquare = findKingSquare(flat, white);
  for (let square = 0; square < 64; square++) {
    const piece = flat[square];
    if (piece === 0 || (piece > 0) !== white) continue;
    const targets: number[] = [];
    collectLegalTargets(flat, square, white, kingSquare, targets);
    if (targets.length === 0) continue;
    const from = flatToPosition(square);
    for (const to of targets) {
      moves.push({ from, to: flatToPosition(to) });
    }
  }
  return moves;
}

export function createPositionState(
  board: Board,
  turn: PieceColor,
  counting: CountingState | null = null,
): GameState {
  return {
    board: cloneBoard(board),
    turn,
    moveHistory: [],
    lastMove: null,
    isCheck: isInCheck(board, turn),
    isCheckmate: false,
    isStalemate: false,
    isDraw: false,
    gameOver: false,
    winner: null,
    resultReason: null,
    counting: counting ? { ...counting } : null,
    whiteTime: 0,
    blackTime: 0,
    lastMoveTime: 0,
    moveCount: 0,
  };
}

export function formatPlayedMove(move: Pick<Move, 'from' | 'to' | 'captured' | 'promoted'>): string {
  const from = posToAlgebraic(move.from);
  const dest = posToAlgebraic(move.to);
  const promo = move.promoted ? '=M' : '';
  return `${from}${move.captured ? 'x' : '-'}${dest}${promo}`;
}

export function isBoardShapeValid(board: Board): boolean {
  return board.length === 8 && board.every(row => row.length === 8);
}

export function getAllPieces(board: Board, color: PieceColor): { piece: Piece; pos: Position }[] {
  const pieces: { piece: Piece; pos: Position }[] = [];
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = board[row][col];
      if (piece && piece.color === color) {
        pieces.push({ piece, pos: { row, col } });
      }
    }
  }
  return pieces;
}
