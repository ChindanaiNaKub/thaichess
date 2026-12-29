import type { Board, Piece, PieceColor, PieceType } from '@shared/types';
import { createEmptyBoard } from '@shared/engine';
import { positionToUciSquare, serializeAnalysisPosition } from '@shared/engineAdapter';

export const OCR_TILE_SIZE = 48;
export const OCR_LOW_CONFIDENCE = 0.9;

export type OcrClass = { type: PieceType; color: PieceColor } | null;

const OCR_CLASS_TYPES: readonly PieceType[] = ['K', 'M', 'S', 'N', 'R', 'P', 'PM'];

export const OCR_CLASSES: readonly OcrClass[] = [
  null,
  ...OCR_CLASS_TYPES.flatMap(type => ([
    { type, color: 'white' as const },
    { type, color: 'black' as const },
  ])),
];

export const OCR_CLASS_COUNT = OCR_CLASSES.length;

const OCR_CLASS_INDEX: Record<string, number> = {};
OCR_CLASSES.forEach((cls, index) => {
  if (cls) OCR_CLASS_INDEX[`${cls.color}:${cls.type}`] = index;
});

export interface OcrPoint {
  x: number;
  y: number;
}

export interface OcrBoardCorners {
  topLeft: OcrPoint;
  topRight: OcrPoint;
  bottomRight: OcrPoint;
  bottomLeft: OcrPoint;
}

export interface OcrCellCorners {
  topLeft: OcrPoint;
  topRight: OcrPoint;
  bottomRight: OcrPoint;
  bottomLeft: OcrPoint;
}

export interface OcrSquareProbabilities {
  classIndex: number;
  confidence: number;
  probabilities: number[];
}

export interface OcrRecognitionResult {
  classes: OcrClass[];
  uncertain: boolean[];
  probabilities: number[][];
}

export function getOcrClassIndex(piece: Piece | null): number {
  if (!piece) return 0;
  return OCR_CLASS_INDEX[`${piece.color}:${piece.type}`] ?? 0;
}

export function softmax(logits: ArrayLike<number>): number[] {
  let max = -Infinity;
  for (let index = 0; index < logits.length; index += 1) {
    if (logits[index] > max) max = logits[index];
  }
  const exps = Array.from({ length: logits.length }, (_, index) => Math.exp(logits[index] - max));
  const total = exps.reduce((sum, value) => sum + value, 0);
  return exps.map(value => value / total);
}

export function decodeOcrLogits(logits: ArrayLike<number>): OcrSquareProbabilities {
  const probabilities = softmax(logits);
  let classIndex = 0;
  for (let index = 1; index < probabilities.length; index += 1) {
    if (probabilities[index] > probabilities[classIndex]) classIndex = index;
  }
  return { classIndex, confidence: probabilities[classIndex], probabilities };
}

function interpolateBoardQuad(corners: OcrBoardCorners, u: number, v: number): OcrPoint {
  const topX = corners.topLeft.x + (corners.topRight.x - corners.topLeft.x) * u;
  const topY = corners.topLeft.y + (corners.topRight.y - corners.topLeft.y) * u;
  const bottomX = corners.bottomLeft.x + (corners.bottomRight.x - corners.bottomLeft.x) * u;
  const bottomY = corners.bottomLeft.y + (corners.bottomRight.y - corners.bottomLeft.y) * u;
  return { x: topX + (bottomX - topX) * v, y: topY + (bottomY - topY) * v };
}

export function getOcrCellCorners(corners: OcrBoardCorners, row: number, col: number): OcrCellCorners {
  const u0 = col / 8;
  const u1 = (col + 1) / 8;
  const v0 = row / 8;
  const v1 = (row + 1) / 8;
  return {
    topLeft: interpolateBoardQuad(corners, u0, v0),
    topRight: interpolateBoardQuad(corners, u1, v0),
    bottomRight: interpolateBoardQuad(corners, u1, v1),
    bottomLeft: interpolateBoardQuad(corners, u0, v1),
  };
}

export function createDefaultBoardCorners(width: number, height: number): OcrBoardCorners {
  const side = Math.min(width, height) * 0.92;
  const left = (width - side) / 2 / width;
  const top = (height - side) / 2 / height;
  const right = left + side / width;
  const bottom = top + side / height;
  return {
    topLeft: { x: left, y: top },
    topRight: { x: right, y: top },
    bottomRight: { x: right, y: bottom },
    bottomLeft: { x: left, y: bottom },
  };
}

export function flipOcrBoardCorners(corners: OcrBoardCorners): OcrBoardCorners {
  return {
    topLeft: corners.bottomRight,
    topRight: corners.bottomLeft,
    bottomRight: corners.topLeft,
    bottomLeft: corners.topRight,
  };
}

const MAX_BASE_COUNTS: Record<PieceType, number> = {
  K: 1,
  M: 1,
  S: 2,
  N: 2,
  R: 2,
  P: 8,
  PM: 8,
};

function countByType(classes: OcrClass[], color: PieceColor): Record<PieceType, number> {
  const counts: Record<PieceType, number> = { K: 0, M: 0, S: 0, N: 0, R: 0, P: 0, PM: 0 };
  for (const cls of classes) {
    if (cls && cls.color === color) counts[cls.type] += 1;
  }
  return counts;
}

function countsAreLegal(counts: Record<PieceType, number>): boolean {
  if (counts.K > MAX_BASE_COUNTS.K) return false;
  if (counts.M > MAX_BASE_COUNTS.M) return false;
  if (counts.S > MAX_BASE_COUNTS.S) return false;
  if (counts.N > MAX_BASE_COUNTS.N) return false;
  if (counts.R > MAX_BASE_COUNTS.R) return false;
  if (counts.P + counts.PM > MAX_BASE_COUNTS.P) return false;
  if (counts.M + counts.PM > MAX_BASE_COUNTS.M + MAX_BASE_COUNTS.P) return false;
  return true;
}

function totalForColor(counts: Record<PieceType, number>): number {
  return Object.values(counts).reduce((sum, value) => sum + value, 0);
}

function isLegalForColor(classes: OcrClass[], color: PieceColor): boolean {
  const counts = countByType(classes, color);
  return countsAreLegal(counts) && totalForColor(counts) <= 16;
}

function findBestLegalReplacement(
  classes: OcrClass[],
  probabilities: number[][],
  index: number,
  color: PieceColor,
): number {
  const withoutCurrent = classes.map((cls, i) => (i === index ? null : cls));
  let bestIndex = 0;
  let bestProbability = -Infinity;
  for (let candidate = 1; candidate < OCR_CLASSES.length; candidate += 1) {
    const cls = OCR_CLASSES[candidate];
    if (!cls || cls.color !== color) continue;
    const trial = withoutCurrent.slice();
    trial[index] = cls;
    if (!isLegalForColor(trial, color)) continue;
    const probability = probabilities[index][candidate] ?? 0;
    if (probability > bestProbability) {
      bestProbability = probability;
      bestIndex = candidate;
    }
  }
  return bestIndex;
}

/**
 * Turns 64 raw tile probability distributions into a legal-ish board:
 * over-counted pieces are re-labelled to their most likely legal alternative,
 * and a missing king is restored from the square most likely to hold it.
 * Every square touched by the repair is flagged uncertain for the review UI.
 */
export function recognizeOcrBoard(tileLogits: number[][]): OcrRecognitionResult {
  const probabilities = tileLogits.map(softmax);
  const classes: OcrClass[] = probabilities.map(prob => {
    let bestIndex = 0;
    for (let index = 1; index < prob.length; index += 1) {
      if (prob[index] > prob[bestIndex]) bestIndex = index;
    }
    return OCR_CLASSES[bestIndex] ?? null;
  });
  const uncertain = probabilities.map(prob => Math.max(...prob) < OCR_LOW_CONFIDENCE);

  const repairOverflow = (color: PieceColor, violation: (counts: Record<PieceType, number>) => boolean, types: PieceType[]) => {
    const typeSet = new Set(types);
    for (let guard = 0; guard < 64; guard += 1) {
      const counts = countByType(classes, color);
      if (!violation(counts)) return;
      let target = -1;
      let lowestConfidence = Infinity;
      classes.forEach((cls, index) => {
        if (!cls || cls.color !== color || !typeSet.has(cls.type)) return;
        const confidence = probabilities[index][getOcrClassIndex(cls)];
        if (confidence < lowestConfidence) {
          lowestConfidence = confidence;
          target = index;
        }
      });
      if (target === -1) return;
      const replacement = findBestLegalReplacement(classes, probabilities, target, color);
      classes[target] = OCR_CLASSES[replacement] ?? null;
      uncertain[target] = true;
    }
  };

  for (const color of ['white', 'black'] as const) {
    repairOverflow(color, counts => counts.K > MAX_BASE_COUNTS.K, ['K']);
    repairOverflow(color, counts => counts.M > MAX_BASE_COUNTS.M, ['M']);
    repairOverflow(color, counts => counts.S > MAX_BASE_COUNTS.S, ['S']);
    repairOverflow(color, counts => counts.N > MAX_BASE_COUNTS.N, ['N']);
    repairOverflow(color, counts => counts.R > MAX_BASE_COUNTS.R, ['R']);
    repairOverflow(color, counts => counts.P + counts.PM > MAX_BASE_COUNTS.P, ['P', 'PM']);
    repairOverflow(color, counts => counts.M + counts.PM > MAX_BASE_COUNTS.M + MAX_BASE_COUNTS.P, ['PM']);
    repairOverflow(color, counts => totalForColor(counts) > 16, ['M', 'S', 'N', 'R', 'P', 'PM']);

    if (countByType(classes, color).K === 0) {
      const kingIndex = getOcrClassIndex({ type: 'K', color });
      let bestIndex = -1;
      let bestProbability = 0.15;
      probabilities.forEach((prob, index) => {
        if (prob[kingIndex] > bestProbability) {
          bestProbability = prob[kingIndex];
          bestIndex = index;
        }
      });
      if (bestIndex >= 0) {
        classes[bestIndex] = { type: 'K', color };
        uncertain[bestIndex] = true;
      }
    }
  }

  return { classes, uncertain, probabilities };
}

export function ocrClassesToBoard(classes: OcrClass[]): Board {
  const board = createEmptyBoard();
  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      const cls = classes[row * 8 + col];
      if (cls) board[7 - row][col] = { type: cls.type, color: cls.color };
    }
  }
  return board;
}

export function ocrUncertainToBoardFlags(uncertain: boolean[]): boolean[][] {
  const flags = Array.from({ length: 8 }, () => Array<boolean>(8).fill(false));
  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      flags[7 - row][col] = uncertain[row * 8 + col];
    }
  }
  return flags;
}

export function flipOcrResult<T>(values: T[]): T[] {
  const flipped: T[] = new Array(values.length);
  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      flipped[row * 8 + col] = values[(7 - row) * 8 + (7 - col)];
    }
  }
  return flipped;
}

export function boardToOcrFen(board: Board, turn: PieceColor): string {
  return serializeAnalysisPosition({ board, turn, counting: null }).position;
}

const OCR_PIECE_CYCLE: Array<Piece | null> = [
  null,
  ...(['R', 'N', 'S', 'M', 'K', 'P', 'PM'] as const).map(type => ({ type, color: 'white' as const })),
  ...(['R', 'N', 'S', 'M', 'K', 'P', 'PM'] as const).map(type => ({ type, color: 'black' as const })),
];

export function cycleOcrPiece(piece: Piece | null): Piece | null {
  const current = OCR_PIECE_CYCLE.findIndex(entry => (
    entry === null
      ? piece === null
      : piece !== null && entry.type === piece.type && entry.color === piece.color
  ));
  return OCR_PIECE_CYCLE[(current + 1) % OCR_PIECE_CYCLE.length];
}

export function getOcrSquareName(row: number, col: number): string {
  return positionToUciSquare({ row, col });
}
