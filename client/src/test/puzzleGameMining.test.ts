import { describe, expect, it } from 'vitest';
import { createInitialGameState, getAllLegalMoves, makeMove } from '@shared/engine';
import { mulberry32 } from '@shared/random';
import { validatePuzzle } from '@shared/puzzleValidation';
import { minePuzzlesFromGame, minePuzzlesFromGames } from '@shared/puzzleGameMining';
import type { GameState, Move } from '@shared/types';

function deterministicGame(seed: number, plies: number): Move[] {
  const random = mulberry32(seed);
  let state: GameState = createInitialGameState(0, 0);
  const moves: Move[] = [];

  for (let index = 0; index < plies && !state.gameOver; index += 1) {
    const legalMoves = getAllLegalMoves(state.board, state.turn);
    const pick = legalMoves[Math.floor(random() * legalMoves.length)];
    const nextState = makeMove(state, pick.from, pick.to);
    if (!nextState) break;
    moves.push({ from: { ...pick.from }, to: { ...pick.to } });
    state = nextState;
  }

  return moves;
}

describe('puzzleGameMining', () => {
  it('mines validated real-game puzzles from a blunder in a deterministic game', () => {
    const moves = deterministicGame(5, 50);
    const mined = minePuzzlesFromGame(
      { id: 'mined-game-5', moves, source: 'Deterministic game 5' },
      { depth: 1, maxCandidatesPerGame: 2, minSourceMoves: 16 },
    );

    expect(mined.length).toBeGreaterThan(0);
    const [candidate] = mined;
    expect(candidate.draft.origin).toBe('real-game');
    expect(candidate.draft.sourceGameId).toBe('mined-game-5');
    expect(candidate.draft.sourcePly).toBe(candidate.evidence.blunderPly);
    expect(candidate.draft.setupMoves).toHaveLength(candidate.evidence.blunderPly);
    expect(candidate.draft.solution?.length).toBe(candidate.evidence.solutionPlies);
    expect(candidate.evidence.winChanceAfter).toBeGreaterThan(candidate.evidence.winChanceBefore);
    expect(candidate.evidence.winChanceSwing).toBeGreaterThanOrEqual(0.6);
    expect(candidate.evidence.evalAfterCp).toBeGreaterThanOrEqual(200);
    expect(candidate.puzzle.positionKey).toBe(candidate.fingerprint);
    expect(validatePuzzle(candidate.puzzle).errors).toEqual([]);
  }, 30000);

  it('replays each mined puzzle starting position from setup moves', () => {
    const moves = deterministicGame(5, 50);
    const mined = minePuzzlesFromGame(
      { id: 'mined-game-5', moves, source: 'Deterministic game 5' },
      { depth: 1, maxCandidatesPerGame: 1, minSourceMoves: 16 },
    );

    const candidate = mined[0];
    let state: GameState = createInitialGameState(0, 0);
    for (const move of candidate.draft.setupMoves ?? []) {
      const nextState = makeMove(state, move.from, move.to);
      expect(nextState).not.toBeNull();
      state = nextState!;
    }

    expect(state.board).toEqual(candidate.draft.board);
    expect(state.turn).toBe(candidate.draft.toMove);
  }, 30000);

  it('skips short games and rejected result reasons', () => {
    const moves = deterministicGame(5, 50);

    expect(minePuzzlesFromGame({ id: 'short', moves: moves.slice(0, 10), source: 'Short game' }).length).toBe(0);
    expect(minePuzzlesFromGame(
      { id: 'rejected', moves, source: 'Aborted game', resultReason: 'agreement' },
      { depth: 1 },
    ).length).toBe(0);
  });

  it('deduplicates identical puzzle positions across games', () => {
    const moves = deterministicGame(5, 50);
    const mined = minePuzzlesFromGames(
      [
        { id: 'game-a', moves, source: 'Game A' },
        { id: 'game-b', moves, source: 'Game B' },
      ],
      { depth: 1, maxCandidatesPerGame: 2, minSourceMoves: 16 },
    );

    const fingerprints = mined.map(candidate => candidate.fingerprint);
    expect(new Set(fingerprints).size).toBe(fingerprints.length);
    expect(mined.every(candidate => candidate.sourceId === 'game-a')).toBe(true);
  }, 30000);
});
