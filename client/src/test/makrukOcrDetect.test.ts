import { describe, expect, it } from 'vitest';
import { detectOcrBoardGrid } from '../lib/makrukOcrDetect';

function paintBoard(width: number, height: number, left: number, top: number, cell: number): Uint8ClampedArray {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let index = 0; index < width * height; index += 1) {
    const x = index % width;
    const y = Math.floor(index / width);
    const insideBoard = x >= left && x < left + cell * 8 && y >= top && y < top + cell * 8;
    const onGridLine = (x - left) % cell <= 1 || (y - top) % cell <= 1;
    const color = insideBoard
      ? (onGridLine ? [60, 40, 20] : [210, 170, 110])
      : [20, 22, 28];
    data[index * 4] = color[0];
    data[index * 4 + 1] = color[1];
    data[index * 4 + 2] = color[2];
    data[index * 4 + 3] = 255;
  }
  return data;
}

describe('detectOcrBoardGrid', () => {
  it('finds the 8x8 grid of a framed board', () => {
    const data = paintBoard(240, 240, 40, 50, 20);
    const corners = detectOcrBoardGrid(data, 240, 240);
    expect(corners).not.toBeNull();
    expect(corners!.topLeft.x).toBeCloseTo(40 / 240, 2);
    expect(corners!.topLeft.y).toBeCloseTo(50 / 240, 2);
    expect(corners!.bottomRight.x).toBeCloseTo(200 / 240, 2);
    expect(corners!.bottomRight.y).toBeCloseTo(210 / 240, 2);
  });

  it('returns null when there is no grid', () => {
    const data = new Uint8ClampedArray(200 * 200 * 4).fill(120);
    expect(detectOcrBoardGrid(data, 200, 200)).toBeNull();
  });
});
