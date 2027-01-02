import { describe, expect, it } from 'vitest';
import { deserializeBoardPosition } from '@shared/engineAdapter';
import { getMakrukPieceHonorLimit } from '@shared/makrukRules';
import { getFederationCountingState } from '@shared/federationRules';
import { validateServerEnv } from '@shared/validation';
import type { Board, PieceType } from '@shared/types';

function boardWithWhitePieces(types: PieceType[]): Board {
  const board = deserializeBoardPosition('4k3/8/8/8/8/8/8/4K3');
  if (!board) throw new Error('Invalid base position');
  for (let index = 0; index < types.length; index += 1) {
    board[1][index] = { type: types[index]!, color: 'white' };
  }
  return board;
}

describe('executable Makruk counting and Zod env contracts (replacing prose lookup tables)', () => {
  it('computes the exact Pieces Honor stronger-piece limits: 8, 16, 22, 32, 44, and 64 counts', () => {
    const cases: Array<{ pieces: PieceType[]; limit: number }> = [
      { pieces: ['R', 'R'], limit: 8 },
      { pieces: ['R'], limit: 16 },
      { pieces: ['S', 'S'], limit: 22 },
      { pieces: ['N', 'N'], limit: 32 },
      { pieces: ['S'], limit: 44 },
      { pieces: ['N'], limit: 64 },
      { pieces: ['M'], limit: 64 },
      { pieces: ['PM', 'PM', 'PM', 'K'], limit: 64 },
    ];
    for (const { pieces, limit } of cases) {
      const board = boardWithWhitePieces(pieces);
      expect(getMakrukPieceHonorLimit(board, 'white'), pieces.join(',')).toBe(limit);
    }
  });

  it('starts counting only when unpromoted Bia are absent and uses 128 plies (64 moves) for board honor', () => {
    const cleanBoard = deserializeBoardPosition('4r3/8/8/4k3/4K3/4R3/8/8');
    if (!cleanBoard) throw new Error('Invalid no-Bia layout');
    expect(getFederationCountingState(cleanBoard, 'white')).toMatchObject({
      active: true,
      type: 'board_honor',
      limit: 128,
    });

    const withPawn = deserializeBoardPosition('4k3/8/8/3P4/8/4k3/8/4K3');
    if (!withPawn) throw new Error('Invalid pawn layout');
    expect(getFederationCountingState(withPawn, 'white')).toBeNull();
  });

  it('validates numeric port range, default 3000, and NODE_ENV enum via ServerEnvSchema types', () => {
    expect(validateServerEnv({}).PORT).toBe(3000);
    expect(validateServerEnv({}).NODE_ENV).toBe('development');
    for (const badPort of ['0', '65536', 'not-a-port', '-1']) {
      expect(() => validateServerEnv({ PORT: badPort })).toThrow();
    }
    expect(() => validateServerEnv({ NODE_ENV: 'staging' })).toThrow();
    expect(validateServerEnv({ PORT: '8080', NODE_ENV: 'production' }).PORT).toBe(8080);
  });
});
