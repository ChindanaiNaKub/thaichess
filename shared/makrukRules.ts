import type { Board, CountingState, GameState, PieceColor, PieceType } from './types';

export interface MakrukRuleReference {
  id: string;
  title: string;
  url: string;
  covers: string[];
}

export interface MakrukPieceRule {
  piece: PieceType;
  englishName: string;
  thaiName: string;
  movement: string;
}

export type MakrukTimeoutOutcome = Pick<GameState, 'winner' | 'isDraw'>;

const MATERIAL_VALUES: Record<Exclude<PieceType, 'K'>, number> = {
  R: 500,
  N: 300,
  S: 250,
  M: 200,
  PM: 200,
  P: 100,
};

export const MAKRUK_RULE_REFERENCES: MakrukRuleReference[] = [
  {
    id: 'basics',
    title: 'Basics of playing Thai chess',
    url: 'https://makruk.gameindy.com/manual/lets-get-to-know-basics-of-playing-thai-chess',
    covers: ['board', 'setup', 'piece-movement', 'promotion', 'turn-order'],
  },
  {
    id: 'sak-kradan-vs-sak-mak',
    title: 'Difference between counting Sak Kradan and Sak Mak',
    url: 'https://makruk.gameindy.com/manual/what-is-the-difference-between-counting-sak-kradan-and-sak-mak',
    covers: ['board-honor', 'pieces-honor', 'counting-start', 'counting-limits', 'immediate-draw'],
  },
  {
    id: 'draw-rules',
    title: 'Draw rules in Thai chess',
    url: 'https://makruk.gameindy.com/manual/what-are-the-rules-for-drawing-in-thai-chess',
    covers: ['timeout-draw', 'stalemate', 'agreement', 'bare-kings', 'ruk-lo'],
  },
  {
    id: 'win-loss-decisions',
    title: 'Winning and losing decisions in Thai chess competitions',
    url: 'https://makruk.gameindy.com/manual/winning-and-losing-decisions-in-thai-chess-competitions-what-are-they',
    covers: ['checkmate', 'timeout-win', 'resignation'],
  },
];

export const MAKRUK_PIECE_RULES: MakrukPieceRule[] = [
  {
    piece: 'K',
    englishName: 'Khun',
    thaiName: 'ขุน',
    movement: 'One square in any direction.',
  },
  {
    piece: 'M',
    englishName: 'Met',
    thaiName: 'เม็ด',
    movement: 'One square diagonally.',
  },
  {
    piece: 'S',
    englishName: 'Khon',
    thaiName: 'โคน',
    movement: 'One square diagonally or one square straight forward.',
  },
  {
    piece: 'N',
    englishName: 'Ma',
    thaiName: 'ม้า',
    movement: 'Knight jump in an L-shape; can leap over pieces.',
  },
  {
    piece: 'R',
    englishName: 'Ruea',
    thaiName: 'เรือ',
    movement: 'Any number of squares orthogonally.',
  },
  {
    piece: 'P',
    englishName: 'Bia',
    thaiName: 'เบี้ย',
    movement: 'One square straight forward, captures one square diagonally forward.',
  },
  {
    piece: 'PM',
    englishName: 'Bia Ngai',
    thaiName: 'เบี้ยหงาย',
    movement: 'Moves exactly like a Met after promotion.',
  },
];

interface ColorPieceCounts {
  nonKings: number;
  material: number;
  rooks: number;
  khons: number;
  knights: number;
  metLike: number;
}

export interface BoardSummary {
  hasUnpromotedPawn: boolean;
  totalPieces: number;
  white: ColorPieceCounts;
  black: ColorPieceCounts;
}

export function summarizeBoard(board: Board): BoardSummary {
  const summary: BoardSummary = {
    hasUnpromotedPawn: false,
    totalPieces: 0,
    white: { nonKings: 0, material: 0, rooks: 0, khons: 0, knights: 0, metLike: 0 },
    black: { nonKings: 0, material: 0, rooks: 0, khons: 0, knights: 0, metLike: 0 },
  };

  for (let row = 0; row < 8; row += 1) {
    const cells = board[row];
    for (let col = 0; col < 8; col += 1) {
      const piece = cells[col];
      if (!piece) continue;
      summary.totalPieces += 1;
      if (piece.type === 'K') continue;
      const counts = piece.color === 'white' ? summary.white : summary.black;
      counts.nonKings += 1;
      counts.material += MATERIAL_VALUES[piece.type];
      if (piece.type === 'P') {
        summary.hasUnpromotedPawn = true;
      } else if (piece.type === 'R') {
        counts.rooks += 1;
      } else if (piece.type === 'S') {
        counts.khons += 1;
      } else if (piece.type === 'N') {
        counts.knights += 1;
      } else {
        counts.metLike += 1;
      }
    }
  }

  return summary;
}

function getPieceHonorLimit(counts: ColorPieceCounts): number {
  if (counts.rooks >= 2) return 8;
  if (counts.rooks === 1) return 16;
  if (counts.khons >= 2) return 22;
  if (counts.knights >= 2) return 32;
  if (counts.khons === 1) return 44;
  if (counts.knights === 1) return 64;
  if (counts.metLike > 0) return 64;
  return 64;
}

function countPiecesOfType(board: Board, color: PieceColor, type: PieceType): number {
  let total = 0;

  for (const row of board) {
    for (const piece of row) {
      if (piece?.color === color && piece.type === type) {
        total += 1;
      }
    }
  }

  return total;
}

export function hasUnpromotedPawns(board: Board): boolean {
  for (const row of board) {
    for (const piece of row) {
      if (piece?.type === 'P') {
        return true;
      }
    }
  }

  return false;
}

/** Competition rule ข ๔.๒: a special board-honor count may be requested under five minutes. */
export const SPECIAL_BOARD_HONOR_CLOCK_MS = 5 * 60 * 1000;

/**
 * True while any unpromoted Bia still has a square it can move to. The special
 * board-honor count of ข้อ ข ๔.๒ applies only when the Bia formation is frozen.
 */
export function hasUnpromotedPawnMove(board: Board): boolean {
  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      const piece = board[row][col];
      if (piece?.type !== 'P') continue;

      const nextRow = row + (piece.color === 'white' ? 1 : -1);
      if (nextRow < 0 || nextRow > 7) continue;
      if (!board[nextRow][col]) return true;

      for (const dc of [-1, 1]) {
        const nextCol = col + dc;
        if (nextCol < 0 || nextCol > 7) continue;
        const target = board[nextRow][nextCol];
        if (target && target.color !== piece.color) return true;
      }
    }
  }

  return false;
}

export function isBareKingsOnlyFromSummary(summary: BoardSummary): boolean {
  return summary.white.nonKings === 0 && summary.black.nonKings === 0;
}

export function hasBareKingsOnly(board: Board): boolean {
  return isBareKingsOnlyFromSummary(summarizeBoard(board));
}

export function getMakrukPieceHonorLimit(board: Board, strongerColor: PieceColor): number {
  const rooks = countPiecesOfType(board, strongerColor, 'R');
  const khons = countPiecesOfType(board, strongerColor, 'S');
  const knights = countPiecesOfType(board, strongerColor, 'N');
  const metLike = countPiecesOfType(board, strongerColor, 'M') + countPiecesOfType(board, strongerColor, 'PM');

  if (rooks >= 2) return 8;
  if (rooks === 1) return 16;
  if (khons >= 2) return 22;
  if (knights >= 2) return 32;
  if (khons === 1) return 44;
  if (knights === 1) return 64;
  if (metLike > 0) return 64;
  return 64;
}

export function isPiecesHonorImmediateDrawFromSummary(
  summary: BoardSummary,
  strongerColor: PieceColor,
): boolean {
  const limit = getPieceHonorLimit(strongerColor === 'white' ? summary.white : summary.black);
  return summary.totalPieces + 1 > limit;
}

export function isMakrukPiecesHonorImmediateDraw(board: Board, strongerColor: PieceColor): boolean {
  return isPiecesHonorImmediateDrawFromSummary(summarizeBoard(board), strongerColor);
}

export function getMakrukCountingState(board: Board): CountingState | null {
  return getCountingStateFromSummary(summarizeBoard(board));
}

export function getCountingStateFromSummary(summary: BoardSummary): CountingState | null {
  if (summary.hasUnpromotedPawn) {
    return null;
  }

  const whiteNonKings = summary.white.nonKings;
  const blackNonKings = summary.black.nonKings;

  if (whiteNonKings === 0 && blackNonKings === 0) {
    return null;
  }

  if (whiteNonKings === 0 || blackNonKings === 0) {
    const countingColor: PieceColor = whiteNonKings === 0 ? 'white' : 'black';
    const strongerColor: PieceColor = countingColor === 'white' ? 'black' : 'white';
    const currentCount = summary.totalPieces;

    return {
      active: true,
      type: 'pieces_honor',
      countingColor,
      strongerColor,
      currentCount,
      startCount: currentCount,
      limit: getPieceHonorLimit(strongerColor === 'white' ? summary.white : summary.black),
      finalAttackPending: false,
    };
  }

  const whiteMaterial = summary.white.material;
  const blackMaterial = summary.black.material;

  if (whiteMaterial === blackMaterial) {
    return null;
  }

  const countingColor: PieceColor = whiteMaterial < blackMaterial ? 'white' : 'black';
  const strongerColor: PieceColor = countingColor === 'white' ? 'black' : 'white';

  return {
    active: false,
    type: 'board_honor',
    countingColor,
    strongerColor,
    currentCount: 0,
    startCount: 0,
    limit: 64,
    finalAttackPending: false,
  };
}

function hasMixedPromotionColors(board: Board, color: PieceColor): boolean {
  const promotionRow = color === 'white' ? 5 : 2;
  let biaCount = 0;
  let lightPromotion = false;
  let darkPromotion = false;

  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      const piece = board[row][col];
      if (piece?.color !== color || piece.type !== 'P') continue;
      biaCount += 1;
      if ((promotionRow + col) % 2 === 0) {
        darkPromotion = true;
      } else {
        lightPromotion = true;
      }
    }
  }

  return biaCount >= 3 && lightPromotion && darkPromotion;
}

export function hasMakrukTimeoutWinningMaterial(board: Board, color: PieceColor): boolean {
  const rooks = countPiecesOfType(board, color, 'R');
  const knights = countPiecesOfType(board, color, 'N');
  const khons = countPiecesOfType(board, color, 'S');
  const metLike = countPiecesOfType(board, color, 'M') + countPiecesOfType(board, color, 'PM');
  // 2569 ข้อ ข ๑.๓ counts "เม็ด (หรือเบี้ย)" in the Ma and Khon clauses, so an
  // unpromoted Bia is enough as that companion piece.
  const metOrPawn = metLike + countPiecesOfType(board, color, 'P');

  if (rooks >= 1) {
    return true;
  }

  if (knights >= 1 && metOrPawn >= 1) {
    return true;
  }

  if (khons >= 1 && metOrPawn >= 1) {
    return true;
  }

  // 2569: three Bia win on time only if at least one promotes on a different square color.
  return hasMixedPromotionColors(board, color);
}

export function resolveMakrukTimeoutOutcome(board: Board, flaggedColor: PieceColor): MakrukTimeoutOutcome {
  const opponent: PieceColor = flaggedColor === 'white' ? 'black' : 'white';
  const winner = hasMakrukTimeoutWinningMaterial(board, opponent) ? opponent : null;

  return {
    winner,
    isDraw: winner === null,
  };
}
