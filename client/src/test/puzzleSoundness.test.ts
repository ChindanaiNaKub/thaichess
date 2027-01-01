import { describe, expect, it } from 'vitest';

import { ALL_PUZZLES, PUZZLES } from '@shared/puzzlesRuntime';
import { assessPuzzleSoundness, findUnsoundPuzzles } from '@shared/puzzleSoundness';
import type { Puzzle } from '@shared/puzzleTypes';

function puzzleById(id: number): Puzzle {
  const puzzle = ALL_PUZZLES.find(candidate => candidate.id === id);
  if (!puzzle) throw new Error(`Puzzle ${id} is missing from the catalog.`);
  return puzzle;
}

describe('puzzleSoundness', () => {
  it('accepts a curated mate-in-one as sound', () => {
    const assessment = assessPuzzleSoundness(puzzleById(9600));

    expect(assessment.sound).toBe(true);
    expect(assessment.reasons).toEqual([]);
  });

  it('accepts a curated fork that wins a defended rook for good', () => {
    const assessment = assessPuzzleSoundness(puzzleById(9103));

    expect(assessment.sound).toBe(true);
    expect(assessment.materialSwingAfterBestDefense).toBeGreaterThanOrEqual(500);
  });

  it('rejects a mined puzzle whose rook capture is simply recaptured', () => {
    const assessment = assessPuzzleSoundness(puzzleById(20036));

    expect(assessment.sound).toBe(false);
    expect(assessment.materialSwingAfterBestDefense).toBeLessThan(200);
    expect(assessment.reasons.join(' ')).toContain('material claim refuted');
  });

  it('rejects a mined puzzle whose even piece trade is sold as a material win', () => {
    const assessment = assessPuzzleSoundness(puzzleById(20001));

    expect(assessment.sound).toBe(false);
    expect(assessment.materialSwingAfterBestDefense).toBe(0);
  });

  it('accepts the authored stalemate and counting draw puzzles as sound', () => {
    const stalemate = assessPuzzleSoundness(puzzleById(9116));
    const counting = assessPuzzleSoundness(puzzleById(9118));

    expect(stalemate.reasons).toEqual([]);
    expect(counting.reasons).toEqual([]);
    expect(stalemate.sound && counting.sound).toBe(true);
  });

  it('rejects a draw puzzle whose accepted move throws the draw away', () => {
    const source = puzzleById(9118);
    const losingMove = source.commonWrongMove;
    if (!losingMove) throw new Error('Puzzle 9118 needs a common wrong move for this test.');
    const broken: Puzzle = {
      ...source,
      acceptedMoves: [{ ...source.acceptedMoves[0], move: losingMove }],
      solutionLines: [{ ...source.solutionLines[0], moves: [losingMove] }],
      solution: [losingMove],
    };

    const assessment = assessPuzzleSoundness(broken);

    expect(assessment.sound).toBe(false);
    expect(assessment.reasons.join(' ')).toContain('engine prefers');
  });

  it('keeps every live puzzle sound', () => {
    expect(findUnsoundPuzzles(PUZZLES).map(assessment => assessment.puzzleId)).toEqual([]);
  }, 60000);
});
