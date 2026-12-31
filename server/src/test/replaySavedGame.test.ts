import { describe, expect, it } from 'vitest';
import { replaySavedMoves } from '../replaySavedGame';

const e2 = { row: 2, col: 4 };
const e3 = { row: 3, col: 4 };

describe('replaySavedMoves', () => {
  it('replays moves from the initial position', () => {
    const state = replaySavedMoves([{ from: e2, to: e3 }], { initial: 300, increment: 2 });
    expect(state).not.toBeNull();
    expect(state?.moveCount).toBe(1);
    expect(state?.turn).toBe('black');
    expect(state?.whiteTime).toBe(300000);
  });

  it('returns null on an illegal move', () => {
    const state = replaySavedMoves([{ from: e3, to: { row: 4, col: 4 } }], { initial: 300, increment: 0 });
    expect(state).toBeNull();
  });

  it('replays with the stored rule profile', () => {
    const legacy = replaySavedMoves([{ from: e2, to: e3 }], { initial: 300, increment: 0 });
    const federation = replaySavedMoves(
      [{ from: e2, to: e3 }],
      { initial: 300, increment: 0 },
      'federation-2569',
    );
    expect(legacy?.rulesProfile).toBe('legacy-playok');
    expect(federation?.rulesProfile).toBe('federation-2569');
    expect(federation?.repetitionKeys?.length).toBe(2);
  });
});
