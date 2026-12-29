import { describe, expect, it } from 'vitest';
import { getCapturedSummary } from '../lib/capturedSummary';
import type { Move } from '@shared/types';

function moveWithCapture(type: 'P' | 'N' | 'R' | 'S'): Move {
  return {
    from: { row: 0, col: 0 },
    to: { row: 0, col: 1 },
    captured: { type, color: 'black' },
  };
}

const quietMove: Move = { from: { row: 0, col: 0 }, to: { row: 0, col: 1 } };

describe('capturedSummary', () => {
  it('groups captures by type in display order', () => {
    const moves = [moveWithCapture('P'), quietMove, moveWithCapture('R'), quietMove, moveWithCapture('P')];
    const summary = getCapturedSummary(moves, 'white');
    expect(summary.pieces).toEqual([
      { type: 'R', count: 1, capturedColor: 'black' },
      { type: 'P', count: 2, capturedColor: 'black' },
    ]);
  });

  it('computes shared material totals and returns null when empty', () => {
    const summary = getCapturedSummary([moveWithCapture('P'), quietMove, moveWithCapture('R')], 'white');
    expect(summary.material).toBe(6);
    expect(getCapturedSummary([], 'white')).toEqual({ pieces: [], material: null });
  });

  it('attributes captures to the moving side', () => {
    const withoutCapture: Move = { from: { row: 0, col: 0 }, to: { row: 0, col: 1 } };
    const moves = [withoutCapture, moveWithCapture('N')];
    expect(getCapturedSummary(moves, 'white').pieces).toEqual([]);
    expect(getCapturedSummary(moves, 'black').pieces).toEqual([
      { type: 'N', count: 1, capturedColor: 'white' },
    ]);
  });
});
