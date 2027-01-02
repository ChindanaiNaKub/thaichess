import type { PieceColor, PieceType, Position } from '@shared/types';

export interface HomeDemoPly {
  from: Position;
  to: Position;
  movingType: PieceType;
  movingColor: PieceColor;
  capturedType: PieceType | null;
  promotedType: PieceType | null;
}

export interface HomeDemoPiece {
  id: string;
  type: PieceType;
  color: PieceColor;
  row: number;
  col: number;
  captured: boolean;
}

export const HOME_DEMO_PLY_COUNT = 22;

const WHITE_BACK_RANK: readonly PieceType[] = ['R', 'N', 'S', 'K', 'M', 'S', 'N', 'R'];
const BLACK_BACK_RANK: readonly PieceType[] = ['R', 'N', 'S', 'M', 'K', 'S', 'N', 'R'];

// Precomputed deterministic demo line (seed 0x4d414b52): plays legal Makruk
// moves from the initial position so the hero board needs no engine at runtime.
const HOME_DEMO_LINE: readonly HomeDemoPly[] = [
  { from: { row: 2, col: 5 }, to: { row: 3, col: 5 }, movingType: 'P', movingColor: 'white', capturedType: null, promotedType: null },
  { from: { row: 5, col: 5 }, to: { row: 4, col: 5 }, movingType: 'P', movingColor: 'black', capturedType: null, promotedType: null },
  { from: { row: 0, col: 7 }, to: { row: 1, col: 7 }, movingType: 'R', movingColor: 'white', capturedType: null, promotedType: null },
  { from: { row: 5, col: 2 }, to: { row: 4, col: 2 }, movingType: 'P', movingColor: 'black', capturedType: null, promotedType: null },
  { from: { row: 0, col: 6 }, to: { row: 2, col: 5 }, movingType: 'N', movingColor: 'white', capturedType: null, promotedType: null },
  { from: { row: 5, col: 4 }, to: { row: 4, col: 4 }, movingType: 'P', movingColor: 'black', capturedType: null, promotedType: null },
  { from: { row: 2, col: 0 }, to: { row: 3, col: 0 }, movingType: 'P', movingColor: 'white', capturedType: null, promotedType: null },
  { from: { row: 5, col: 6 }, to: { row: 4, col: 6 }, movingType: 'P', movingColor: 'black', capturedType: null, promotedType: null },
  { from: { row: 0, col: 2 }, to: { row: 1, col: 2 }, movingType: 'S', movingColor: 'white', capturedType: null, promotedType: null },
  { from: { row: 4, col: 6 }, to: { row: 3, col: 5 }, movingType: 'P', movingColor: 'black', capturedType: 'P', promotedType: null },
  { from: { row: 0, col: 4 }, to: { row: 1, col: 5 }, movingType: 'M', movingColor: 'white', capturedType: null, promotedType: null },
  { from: { row: 3, col: 5 }, to: { row: 2, col: 4 }, movingType: 'P', movingColor: 'black', capturedType: 'P', promotedType: 'PM' },
  { from: { row: 2, col: 5 }, to: { row: 3, col: 7 }, movingType: 'N', movingColor: 'white', capturedType: null, promotedType: null },
  { from: { row: 5, col: 1 }, to: { row: 4, col: 1 }, movingType: 'P', movingColor: 'black', capturedType: null, promotedType: null },
  { from: { row: 3, col: 7 }, to: { row: 5, col: 6 }, movingType: 'N', movingColor: 'white', capturedType: null, promotedType: null },
  { from: { row: 7, col: 7 }, to: { row: 6, col: 7 }, movingType: 'R', movingColor: 'black', capturedType: null, promotedType: null },
  { from: { row: 5, col: 6 }, to: { row: 7, col: 5 }, movingType: 'N', movingColor: 'white', capturedType: 'S', promotedType: null },
  { from: { row: 7, col: 4 }, to: { row: 7, col: 5 }, movingType: 'K', movingColor: 'black', capturedType: 'N', promotedType: null },
  { from: { row: 3, col: 0 }, to: { row: 4, col: 1 }, movingType: 'P', movingColor: 'white', capturedType: 'P', promotedType: null },
  { from: { row: 5, col: 7 }, to: { row: 4, col: 7 }, movingType: 'P', movingColor: 'black', capturedType: null, promotedType: null },
  { from: { row: 2, col: 3 }, to: { row: 3, col: 3 }, movingType: 'P', movingColor: 'white', capturedType: null, promotedType: null },
  { from: { row: 4, col: 2 }, to: { row: 3, col: 2 }, movingType: 'P', movingColor: 'black', capturedType: null, promotedType: null },
];

export function buildHomeDemoLine(): HomeDemoPly[] {
  return HOME_DEMO_LINE.map((ply) => ({
    ...ply,
    from: { ...ply.from },
    to: { ...ply.to },
  }));
}

export function createDemoPieces(generation = 0): HomeDemoPiece[] {
  const pieces: HomeDemoPiece[] = [];

  const addRank = (row: number, types: readonly PieceType[], color: PieceColor) => {
    for (let col = 0; col < 8; col += 1) {
      const type = types[col];
      if (!type) continue;
      pieces.push({
        id: `${generation}-${row}-${col}-${type}`,
        type,
        color,
        row,
        col,
        captured: false,
      });
    }
  };

  const addPawns = (row: number, color: PieceColor) => {
    for (let col = 0; col < 8; col += 1) {
      pieces.push({
        id: `${generation}-${row}-${col}-P`,
        type: 'P',
        color,
        row,
        col,
        captured: false,
      });
    }
  };

  // Same row-major order as scanning createInitialBoard(): rows 0, 2, 5, 7.
  addRank(0, WHITE_BACK_RANK, 'white');
  addPawns(2, 'white');
  addPawns(5, 'black');
  addRank(7, BLACK_BACK_RANK, 'black');

  return pieces;
}

/**
 * Moves one demo piece to a new square and flags the displaced piece so it can
 * fade out. Captured pieces are dropped on the following ply.
 */
export function applyHomeDemoPly(pieces: HomeDemoPiece[], ply: HomeDemoPly): HomeDemoPiece[] {
  return pieces
    .filter((piece) => !piece.captured)
    .map((piece) => {
      if (piece.row === ply.from.row && piece.col === ply.from.col) {
        return {
          ...piece,
          row: ply.to.row,
          col: ply.to.col,
          type: ply.promotedType ?? piece.type,
        };
      }
      if (piece.row === ply.to.row && piece.col === ply.to.col) {
        return { ...piece, captured: true };
      }
      return piece;
    });
}
