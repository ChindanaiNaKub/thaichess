import { Board, Piece, PieceColor, PieceType, Position, Move, GameState, CountingState, ResultReason, LastMove } from './types';
import {
  SPECIAL_BOARD_HONOR_CLOCK_MS,
  getMakrukCountingState,
  hasBareKingsOnly,
  hasPawnMoveAvailable,
  hasUnpromotedPawns,
  isMakrukPiecesHonorImmediateDraw,
} from './makrukRules';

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

export function createInitialGameState(whiteTime: number, blackTime: number): GameState {
  const board = createInitialBoard();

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
    counting: null,
    whiteTime,
    blackTime,
    lastMoveTime: Date.now(),
    moveCount: 0,
    positionKeys: [buildPositionKey(board, 'white')],
  };
}

function isInBounds(row: number, col: number): boolean {
  return row >= 0 && row < 8 && col >= 0 && col < 8;
}

export function cloneBoard(board: Board): Board {
  return board.map(row => row.map(cell => cell ? { ...cell } : null));
}

function getForwardDirection(color: PieceColor): number {
  return color === 'white' ? 1 : -1;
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
  return getMakrukCountingState(board);
}

function cloneCountingState(counting: CountingState): CountingState {
  return { ...counting };
}

const BOARD_HONOR_LIMIT = 64;
const REPETITION_DRAW_COUNT = 3;

export function buildPositionKey(board: Board, turn: PieceColor): string {
  let key = turn === 'white' ? 'w' : 'b';

  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      const piece = board[row][col];
      if (!piece) {
        key += '.';
      } else {
        key += piece.color === 'white' ? piece.type.toLowerCase() : piece.type;
      }
    }
  }

  return key;
}

function getNextPositionKeys(state: GameState, board: Board, turn: PieceColor): string[] {
  const previousKeys = state.positionKeys ?? [buildPositionKey(state.board, state.turn)];
  return [...previousKeys, buildPositionKey(board, turn)];
}

function withoutSpecial(counting: CountingState): CountingState {
  const next = { ...counting };
  delete next.special;
  return next;
}

/**
 * กติกา ๒๕๖๙ ข้อ ก ๕.๑–๕.๓: counting starts by itself and never restarts after captures.
 * The only transition is board honor -> pieces honor when one side is reduced to a bare Khun.
 */
function getNextCountingState(previous: CountingState | null, board: Board): CountingState | null {
  const fresh = getInitialCountingState(board);

  if (!previous?.active) {
    return fresh;
  }

  if (!fresh && hasBareKingsOnly(board)) {
    return null;
  }

  if (fresh?.type === 'pieces_honor') {
    if (previous.type === 'pieces_honor') {
      return {
        ...withoutSpecial(previous),
        countingColor: fresh.countingColor,
        strongerColor: fresh.strongerColor,
      };
    }

    return { ...fresh, active: true };
  }

  const continuing: CountingState = {
    ...previous,
    type: 'board_honor',
    limit: BOARD_HONOR_LIMIT,
  };

  if (hasUnpromotedPawns(board)) {
    continuing.special = previous.special;
  } else {
    delete continuing.special;
  }

  return continuing;
}

function getAutomaticDrawReason(board: Board): ResultReason | null {
  return hasBareKingsOnly(board) ? 'insufficient_material' : null;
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

/**
 * กติกา ๒๕๖๙ ข้อ ข ๔.๒: with Bia still on the board a player under five minutes may ask
 * for a board-honor count, provided the Bia formation can no longer change.
 */
export function canRequestSpecialBoardHonorCount(state: CountingRequestState): boolean {
  if (state.gameOver) return false;
  if (state.counting?.active) return false;
  if (!hasUnpromotedPawns(state.board)) return false;
  if (hasPawnMoveAvailable(state.board)) return false;

  const sideTime = state.turn === 'white' ? state.whiteTime : state.blackTime;
  return sideTime < SPECIAL_BOARD_HONOR_CLOCK_MS;
}

export function canStartCounting(state: CountingRequestState): boolean {
  return canRequestSpecialBoardHonorCount(state);
}

export function startCounting(state: GameState): GameState | null {
  if (!canStartCounting(state)) return null;

  return {
    ...state,
    counting: {
      active: true,
      type: 'board_honor',
      countingColor: state.turn,
      strongerColor: state.turn === 'white' ? 'black' : 'white',
      currentCount: 0,
      startCount: 0,
      limit: BOARD_HONOR_LIMIT,
      finalAttackPending: false,
      special: true,
    },
  };
}

function getRawMoves(board: Board, pos: Position): Position[] {
  const piece = board[pos.row][pos.col];
  if (!piece) return [];

  const moves: Position[] = [];
  const { row, col } = pos;
  const forward = getForwardDirection(piece.color);

  switch (piece.type) {
    case 'K': {
      // King: 1 square in any direction
      const kingDirs = [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
      for (const [dr, dc] of kingDirs) {
        const nr = row + dr, nc = col + dc;
        if (isInBounds(nr, nc)) {
          const target = board[nr][nc];
          if (!target || (target.color !== piece.color && target.type !== 'K')) {
            moves.push({ row: nr, col: nc });
          }
        }
      }
      break;
    }

    case 'M':
    case 'PM': {
      // Met / Promoted Pawn: 1 square diagonally
      const metDirs = [[-1,-1],[-1,1],[1,-1],[1,1]];
      for (const [dr, dc] of metDirs) {
        const nr = row + dr, nc = col + dc;
        if (isInBounds(nr, nc)) {
          const target = board[nr][nc];
          if (!target || (target.color !== piece.color && target.type !== 'K')) {
            moves.push({ row: nr, col: nc });
          }
        }
      }
      break;
    }

    case 'S': {
      // Khon (Silver/Bishop): 1 square diagonally OR 1 square forward
      const khonDirs = [[-1,-1],[-1,1],[1,-1],[1,1],[forward, 0]];
      for (const [dr, dc] of khonDirs) {
        const nr = row + dr, nc = col + dc;
        if (isInBounds(nr, nc)) {
          const target = board[nr][nc];
          if (!target || (target.color !== piece.color && target.type !== 'K')) {
            moves.push({ row: nr, col: nc });
          }
        }
      }
      break;
    }

    case 'R': {
      // Rua (Rook): slides horizontally/vertically
      const rookDirs = [[-1,0],[1,0],[0,-1],[0,1]];
      for (const [dr, dc] of rookDirs) {
        for (let dist = 1; dist < 8; dist++) {
          const nr = row + dr * dist, nc = col + dc * dist;
          if (!isInBounds(nr, nc)) break;
          const target = board[nr][nc];
          if (!target) {
            moves.push({ row: nr, col: nc });
          } else {
            if (target.color !== piece.color && target.type !== 'K') {
              moves.push({ row: nr, col: nc });
            }
            break;
          }
        }
      }
      break;
    }

    case 'N': {
      // Ma (Knight): L-shape
      const knightMoves = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
      for (const [dr, dc] of knightMoves) {
        const nr = row + dr, nc = col + dc;
        if (isInBounds(nr, nc)) {
          const target = board[nr][nc];
          if (!target || (target.color !== piece.color && target.type !== 'K')) {
            moves.push({ row: nr, col: nc });
          }
        }
      }
      break;
    }

    case 'P': {
      // Bia (Pawn): 1 forward, captures 1 diagonally forward. No double step.
      const nr = row + forward;
      if (isInBounds(nr, col) && !board[nr][col]) {
        moves.push({ row: nr, col });
      }
      for (const dc of [-1, 1]) {
        const nc = col + dc;
        if (isInBounds(nr, nc)) {
          const target = board[nr][nc];
          if (target && target.color !== piece.color && target.type !== 'K') {
            moves.push({ row: nr, col: nc });
          }
        }
      }
      break;
    }
  }

  return moves;
}

function getAttackSquares(board: Board, pos: Position): Position[] {
  const piece = board[pos.row][pos.col];
  if (!piece) return [];

  const attacks: Position[] = [];
  const { row, col } = pos;
  const forward = getForwardDirection(piece.color);

  switch (piece.type) {
    case 'K': {
      const kingDirs = [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
      for (const [dr, dc] of kingDirs) {
        const nr = row + dr, nc = col + dc;
        if (isInBounds(nr, nc)) {
          attacks.push({ row: nr, col: nc });
        }
      }
      break;
    }

    case 'M':
    case 'PM': {
      const metDirs = [[-1,-1],[-1,1],[1,-1],[1,1]];
      for (const [dr, dc] of metDirs) {
        const nr = row + dr, nc = col + dc;
        if (isInBounds(nr, nc)) {
          attacks.push({ row: nr, col: nc });
        }
      }
      break;
    }

    case 'S': {
      const khonDirs = [[-1,-1],[-1,1],[1,-1],[1,1],[forward, 0]];
      for (const [dr, dc] of khonDirs) {
        const nr = row + dr, nc = col + dc;
        if (isInBounds(nr, nc)) {
          attacks.push({ row: nr, col: nc });
        }
      }
      break;
    }

    case 'R': {
      const rookDirs = [[-1,0],[1,0],[0,-1],[0,1]];
      for (const [dr, dc] of rookDirs) {
        for (let dist = 1; dist < 8; dist++) {
          const nr = row + dr * dist, nc = col + dc * dist;
          if (!isInBounds(nr, nc)) break;
          attacks.push({ row: nr, col: nc });
          if (board[nr][nc]) break;
        }
      }
      break;
    }

    case 'N': {
      const knightMoves = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
      for (const [dr, dc] of knightMoves) {
        const nr = row + dr, nc = col + dc;
        if (isInBounds(nr, nc)) {
          attacks.push({ row: nr, col: nc });
        }
      }
      break;
    }

    case 'P': {
      const nr = row + forward;
      for (const dc of [-1, 1]) {
        const nc = col + dc;
        if (isInBounds(nr, nc)) {
          attacks.push({ row: nr, col: nc });
        }
      }
      break;
    }
  }

  return attacks;
}

function isSquareAttacked(board: Board, pos: Position, byColor: PieceColor): boolean {
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = board[row][col];
      if (piece && piece.color === byColor) {
        const attacks = getAttackSquares(board, { row, col });
        if (attacks.some(m => m.row === pos.row && m.col === pos.col)) {
          return true;
        }
      }
    }
  }
  return false;
}

export function isInCheck(board: Board, color: PieceColor): boolean {
  const kingPos = findKing(board, color);
  if (!kingPos) return false;
  const opponent = color === 'white' ? 'black' : 'white';
  return isSquareAttacked(board, kingPos, opponent);
}

export function getLegalMoves(board: Board, pos: Position): Position[] {
  const piece = board[pos.row][pos.col];
  if (!piece) return [];

  const rawMoves = getRawMoves(board, pos);
  const legalMoves: Position[] = [];

  for (const target of rawMoves) {
    const testBoard = cloneBoard(board);
    testBoard[target.row][target.col] = testBoard[pos.row][pos.col];
    testBoard[pos.row][pos.col] = null;

    // Handle promotion for testing
    const movedPiece = testBoard[target.row][target.col]!;
    if (shouldPromotePawn(movedPiece, target)) {
      testBoard[target.row][target.col] = createPromotedPawn(movedPiece.color);
    }

    if (!isInCheck(testBoard, piece.color)) {
      legalMoves.push(target);
    }
  }

  return legalMoves;
}

export function hasAnyLegalMoves(board: Board, color: PieceColor): boolean {
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = board[row][col];
      if (piece && piece.color === color) {
        if (getLegalMoves(board, { row, col }).length > 0) {
          return true;
        }
      }
    }
  }
  return false;
}

export function makeMove(state: GameState, from: Position, to: Position): GameState | null {
  const piece = state.board[from.row][from.col];
  if (!piece) return null;
  if (piece.color !== state.turn) return null;

  const legalMoves = getLegalMoves(state.board, from);
  const isLegal = legalMoves.some(m => m.row === to.row && m.col === to.col);
  if (!isLegal) return null;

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

  const check = isInCheck(newBoard, nextTurn);
  const hasLegal = hasAnyLegalMoves(newBoard, nextTurn);

  const isCheckmate = check && !hasLegal;
  const isStalemate = !check && !hasLegal;
  const positionKeys = getNextPositionKeys(state, newBoard, nextTurn);
  const currentPositionKey = positionKeys[positionKeys.length - 1];
  const repeatedPosition = positionKeys.filter(key => key === currentPositionKey).length >= REPETITION_DRAW_COUNT;
  const previousCounting = state.counting;
  let counting = getNextCountingState(previousCounting, newBoard);
  const enteredPiecesHonor = Boolean(
    counting &&
    counting.type === 'pieces_honor' &&
    !(previousCounting?.active && previousCounting.type === 'pieces_honor'),
  );
  let winner: PieceColor | null = isCheckmate ? state.turn : null;
  let resultReason: ResultReason = isCheckmate ? 'checkmate' : null;
  let isDraw = false;
  let gameOver = false;

  if (!gameOver && counting?.type === 'pieces_honor' && enteredPiecesHonor && isMakrukPiecesHonorImmediateDraw(newBoard, counting.strongerColor)) {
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

  if (!gameOver && repeatedPosition) {
    isDraw = true;
    gameOver = true;
    winner = null;
    resultReason = 'threefold_repetition';
  }

  if (!gameOver) {
    const automaticDrawReason = getAutomaticDrawReason(newBoard);
    if (automaticDrawReason) {
      isDraw = true;
      gameOver = true;
      winner = null;
      resultReason = automaticDrawReason;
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
    moveCount: state.moveCount + 1,
    positionKeys,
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
    positionKeys: getNextPositionKeys(state, board, nextTurn),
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
        positionKeys: [buildPositionKey(initialState.board, initialState.turn)],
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
  for (const { pos } of getAllPieces(board, color)) {
    for (const to of getLegalMoves(board, pos)) {
      moves.push({ from: pos, to });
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
    positionKeys: [buildPositionKey(board, turn)],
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
