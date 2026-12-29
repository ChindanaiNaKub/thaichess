import { describe, expect, it } from 'vitest';
import type { Board } from '@shared/types';
import { createEmptyBoard } from '@shared/engine';
import {
  OCR_CLASSES,
  OCR_CLASS_COUNT,
  boardToOcrFen,
  createDefaultBoardCorners,
  cycleOcrPiece,
  decodeOcrLogits,
  flipOcrBoardCorners,
  flipOcrResult,
  getOcrCellCorners,
  getOcrClassIndex,
  ocrClassesToBoard,
  ocrUncertainToBoardFlags,
  recognizeOcrBoard,
  softmax,
  type OcrClass,
} from '../lib/makrukOcr';

function emptyLogits(): number[][] {
  return Array.from({ length: 64 }, () => {
    const logits = Array<number>(OCR_CLASS_COUNT).fill(0);
    logits[0] = 10;
    return logits;
  });
}

function setSquare(logits: number[][], index: number, cls: OcrClass, strength = 10): void {
  logits[index] = Array<number>(OCR_CLASS_COUNT).fill(0);
  logits[index][getOcrClassIndex(cls)] = strength;
}

function countOf(classes: OcrClass[], type: string, color: string): number {
  return classes.filter(cls => cls && cls.type === type && cls.color === color).length;
}

describe('makruk OCR classes', () => {
  it('exposes 15 classes with empty first', () => {
    expect(OCR_CLASS_COUNT).toBe(15);
    expect(OCR_CLASSES[0]).toBeNull();
    expect(OCR_CLASSES[1]).toEqual({ type: 'K', color: 'white' });
    expect(OCR_CLASSES[2]).toEqual({ type: 'K', color: 'black' });
    expect(OCR_CLASSES[14]).toEqual({ type: 'PM', color: 'black' });
  });

  it('maps pieces to class indices in a round trip', () => {
    for (let index = 0; index < OCR_CLASS_COUNT; index += 1) {
      expect(getOcrClassIndex(OCR_CLASSES[index])).toBe(index);
    }
  });
});

describe('softmax and decoding', () => {
  it('produces probabilities that sum to one', () => {
    const probabilities = softmax([0, 1, 5, -2]);
    expect(probabilities.reduce((sum, value) => sum + value, 0)).toBeCloseTo(1);
    expect(probabilities[2]).toBeGreaterThan(0.9);
  });

  it('decodes the most likely class and its confidence', () => {
    const logits = Array<number>(OCR_CLASS_COUNT).fill(0);
    logits[getOcrClassIndex({ type: 'N', color: 'black' })] = 12;
    const decoded = decodeOcrLogits(logits);
    expect(decoded.classIndex).toBe(getOcrClassIndex({ type: 'N', color: 'black' }));
    expect(decoded.confidence).toBeGreaterThan(0.9);
  });
});

describe('board corner geometry', () => {
  const unitCorners = {
    topLeft: { x: 0, y: 0 },
    topRight: { x: 1, y: 0 },
    bottomRight: { x: 1, y: 1 },
    bottomLeft: { x: 0, y: 1 },
  };

  it('splits an axis-aligned board into 8x8 cells', () => {
    const first = getOcrCellCorners(unitCorners, 0, 0);
    expect(first.topLeft).toEqual({ x: 0, y: 0 });
    expect(first.topRight.x).toBeCloseTo(0.125);
    expect(first.bottomLeft.y).toBeCloseTo(0.125);

    const last = getOcrCellCorners(unitCorners, 7, 7);
    expect(last.topLeft.x).toBeCloseTo(7 / 8);
    expect(last.bottomRight).toEqual({ x: 1, y: 1 });
  });

  it('interpolates a skewed quad', () => {
    const skewed = {
      topLeft: { x: 0.2, y: 0.1 },
      topRight: { x: 0.8, y: 0.1 },
      bottomRight: { x: 0.9, y: 0.9 },
      bottomLeft: { x: 0.1, y: 0.9 },
    };
    const center = getOcrCellCorners(skewed, 4, 4);
    expect(center.topLeft.x).toBeCloseTo(0.5, 2);
    expect(center.topLeft.y).toBeCloseTo(0.5, 2);
  });

  it('creates a centred square default for non-square images', () => {
    const corners = createDefaultBoardCorners(200, 100);
    expect(corners.topLeft.x).toBeCloseTo(0.27);
    expect(corners.bottomRight.x).toBeCloseTo(0.73);
    expect(corners.topLeft.y).toBeCloseTo(0.04);
    expect(corners.bottomRight.y).toBeCloseTo(0.96);
  });

  it('flips corners by rotating 180 degrees', () => {
    const flipped = flipOcrBoardCorners(unitCorners);
    expect(flipped.topLeft).toEqual({ x: 1, y: 1 });
    expect(flipped.bottomRight).toEqual({ x: 0, y: 0 });
  });
});

describe('recognizeOcrBoard', () => {
  it('decodes an unambiguous empty board', () => {
    const result = recognizeOcrBoard(emptyLogits());
    expect(result.classes.every(cls => cls === null)).toBe(true);
    expect(result.uncertain.every(flag => !flag)).toBe(true);
  });

  it('repairs over-counted pieces using the lowest confidence square', () => {
    const logits = emptyLogits();
    setSquare(logits, 0, { type: 'K', color: 'white' }, 12);
    setSquare(logits, 1, { type: 'K', color: 'white' }, 8);
    setSquare(logits, 2, { type: 'K', color: 'white' }, 6);
    const result = recognizeOcrBoard(logits);
    expect(countOf(result.classes, 'K', 'white')).toBe(1);
    expect(result.classes[2]).not.toEqual({ type: 'K', color: 'white' });
    expect(result.uncertain[2]).toBe(true);
    expect(result.uncertain[0]).toBe(false);
  });

  it('restores a missing king from the most likely square', () => {
    const logits = emptyLogits();
    logits[10] = Array<number>(OCR_CLASS_COUNT).fill(0);
    logits[10][getOcrClassIndex({ type: 'M', color: 'white' })] = 3;
    logits[10][getOcrClassIndex({ type: 'K', color: 'white' })] = 2;
    const result = recognizeOcrBoard(logits);
    expect(result.classes[10]).toEqual({ type: 'K', color: 'white' });
    expect(result.uncertain[10]).toBe(true);
  });

  it('enforces the eight bia limit', () => {
    const logits = emptyLogits();
    for (let index = 0; index < 12; index += 1) {
      setSquare(logits, index, { type: 'P', color: 'black' }, 10);
    }
    const result = recognizeOcrBoard(logits);
    expect(countOf(result.classes, 'P', 'black')).toBe(8);
  });

  it('flags low-confidence squares as uncertain', () => {
    const logits = emptyLogits();
    logits[5] = Array<number>(OCR_CLASS_COUNT).fill(0.1);
    const result = recognizeOcrBoard(logits);
    expect(result.uncertain[5]).toBe(true);
  });
});

describe('board conversion', () => {
  it('places the image top row on rank 8', () => {
    const classes: OcrClass[] = Array<OcrClass>(64).fill(null);
    classes[0] = { type: 'K', color: 'white' };
    classes[63] = { type: 'R', color: 'black' };
    const board = ocrClassesToBoard(classes);
    expect(board[7][0]).toEqual({ type: 'K', color: 'white' });
    expect(board[0][7]).toEqual({ type: 'R', color: 'black' });
  });

  it('maps uncertain flags into board coordinates', () => {
    const flags = Array<boolean>(64).fill(false);
    flags[0] = true;
    const boardFlags = ocrUncertainToBoardFlags(flags);
    expect(boardFlags[7][0]).toBe(true);
    expect(boardFlags[0][0]).toBe(false);
  });

  it('flips a 64-square list 180 degrees', () => {
    const values = Array.from({ length: 64 }, (_, index) => index);
    const flipped = flipOcrResult(values);
    expect(flipped[0]).toBe(63);
    expect(flipped[63]).toBe(0);
    expect(flipOcrResult(flipped)).toEqual(values);
  });

  it('serialises to a FEN the editor understands', () => {
    const board: Board = createEmptyBoard();
    board[0][4] = { type: 'K', color: 'white' };
    board[7][4] = { type: 'K', color: 'black' };
    board[1][0] = { type: 'PM', color: 'white' };
    expect(boardToOcrFen(board, 'white')).toBe('4k3/8/8/8/8/8/F7/4K3 w');
    expect(boardToOcrFen(board, 'black')).toBe('4k3/8/8/8/8/8/F7/4K3 b');
  });
});

describe('cycleOcrPiece', () => {
  it('cycles through empty, all white pieces, all black pieces and back', () => {
    let piece = cycleOcrPiece(null);
    expect(piece).toEqual({ type: 'R', color: 'white' });
    for (let step = 0; step < 13; step += 1) piece = cycleOcrPiece(piece);
    expect(piece).toEqual({ type: 'PM', color: 'black' });
    expect(cycleOcrPiece(piece)).toBeNull();
  });
});
