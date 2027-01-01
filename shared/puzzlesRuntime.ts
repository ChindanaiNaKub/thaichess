import { IMPORTED_PUZZLE_CANDIDATES } from './puzzleImportQueue';
import {
  hasPassingReviewChecklist,
  type Puzzle,
  type PuzzlePoolDiagnostics,
} from './puzzleTypes';

export type { Puzzle, PuzzlePoolDiagnostics } from './puzzleTypes';

export const RUNTIME_EXCLUDED_PUZZLE_IDS: ReadonlySet<number> = new Set<number>([
  // The full audit catalog rejects this editorial draft; keep that expensive gate out of runtime imports.
  9004,
  // Mined blunder drafts whose "win material" solution is refuted by the defender: the target is
  // recaptured (or the defender counters elsewhere), so the published answer is an even trade or
  // a losing move. Verified by shared/puzzleSoundness.ts; see client/src/test/puzzleSoundness.test.ts.
  20001,
  20003,
  20006,
  20008,
  20010,
  20011,
  20013,
  20018,
  20019,
  20022,
  20024,
  20026,
  20027,
  20029,
  20035,
  20036,
  20039,
  20045,
  20046,
  20048,
  20050,
]);

function isRuntimeLivePuzzle(puzzle: Puzzle): boolean {
  const isEligibleOrigin = puzzle.origin === 'engine-generated' || puzzle.origin === 'curated-manual';
  return puzzle.reviewStatus === 'ship' &&
    hasPassingReviewChecklist(puzzle) &&
    isEligibleOrigin &&
    puzzle.tags.includes('editorial-live') &&
    puzzle.duplicateOf === null &&
    puzzle.verification.verificationStatus !== 'unverified' &&
    puzzle.verification.verificationStatus !== 'ambiguous' &&
    !RUNTIME_EXCLUDED_PUZZLE_IDS.has(puzzle.id);
}

export const ALL_PUZZLES: Puzzle[] = IMPORTED_PUZZLE_CANDIDATES;
export const PUZZLES: Puzzle[] = ALL_PUZZLES.filter(isRuntimeLivePuzzle);

export const PUZZLE_POOL_DIAGNOSTICS: PuzzlePoolDiagnostics = {
  totalCandidates: ALL_PUZZLES.length,
  validCandidates: PUZZLES.length,
  shippedCandidates: PUZZLES.length,
  rejectedCandidates: Math.max(0, ALL_PUZZLES.length - PUZZLES.length),
  rejectionReasons: [],
  publishableByDifficulty: {
    beginner: PUZZLES.filter(puzzle => puzzle.difficulty === 'beginner').length,
    intermediate: PUZZLES.filter(puzzle => puzzle.difficulty === 'intermediate').length,
    advanced: PUZZLES.filter(puzzle => puzzle.difficulty === 'advanced').length,
  },
  publishableBySource: {
    curated: PUZZLES.filter(puzzle => puzzle.origin !== 'engine-generated').length,
    generated: PUZZLES.filter(puzzle => puzzle.origin === 'engine-generated').length,
  },
};

export function getPuzzleById(id: number): Puzzle | undefined {
  return PUZZLES.find(puzzle => puzzle.id === id);
}

export function getPuzzlesByDifficulty(difficulty: Puzzle['difficulty']): Puzzle[] {
  return PUZZLES.filter(puzzle => puzzle.difficulty === difficulty);
}

export function isClientSelectablePuzzle(puzzle: Puzzle): boolean {
  return puzzle.reviewStatus === 'ship' && !puzzle.tags.includes('candidate-from-photo');
}

export const STREAK_SURFACE_PUZZLES: Puzzle[] = PUZZLES.filter(isClientSelectablePuzzle);
