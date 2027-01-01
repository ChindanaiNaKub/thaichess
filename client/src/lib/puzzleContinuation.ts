import { PUZZLES, type Puzzle } from '@shared/puzzlesRuntime';
import { PUZZLE_STRATEGIES, getPuzzleStrategyId, type PuzzleStrategyId } from './puzzleStrategies';

export interface PuzzleCategoryProgress {
  id: PuzzleStrategyId;
  total: number;
  solved: number;
  nextPuzzle: Puzzle | null;
  firstPuzzle: Puzzle | null;
}

export type PuzzleContinueReason = 'same-category' | 'next-category' | 'review';

export interface PuzzleContinueTarget {
  puzzle: Puzzle;
  categoryId: PuzzleStrategyId;
  reason: PuzzleContinueReason;
}

const CATEGORY_ORDER: PuzzleStrategyId[] = [
  ...PUZZLE_STRATEGIES.map(strategy => strategy.id),
  'mixed',
];

const AUTO_CONTINUE_STORAGE_KEY = 'thaichess-puzzle-auto-continue';

function byDifficulty(left: Puzzle, right: Puzzle): number {
  if (left.difficultyScore !== right.difficultyScore) {
    return left.difficultyScore - right.difficultyScore;
  }

  return left.id - right.id;
}

function sortByDifficulty(puzzles: Puzzle[]): Puzzle[] {
  return [...puzzles].sort(byDifficulty);
}

function rotateAfterPuzzle(puzzles: Puzzle[], currentPuzzleId: number): Puzzle[] {
  const currentIndex = puzzles.findIndex(puzzle => puzzle.id === currentPuzzleId);
  if (currentIndex < 0) return [...puzzles];

  return [...puzzles.slice(currentIndex + 1), ...puzzles.slice(0, currentIndex)];
}

export function getPuzzleCategoryProgress(
  completedPuzzleSet: Set<number>,
  puzzles: Puzzle[] = PUZZLES,
): PuzzleCategoryProgress[] {
  const progressByCategory = new Map<PuzzleStrategyId, PuzzleCategoryProgress>();

  for (const puzzle of sortByDifficulty(puzzles)) {
    const categoryId = getPuzzleStrategyId(puzzle.theme);
    const progress = progressByCategory.get(categoryId) ?? {
      id: categoryId,
      total: 0,
      solved: 0,
      nextPuzzle: null,
      firstPuzzle: null,
    };

    progress.total += 1;
    progress.firstPuzzle = progress.firstPuzzle ?? puzzle;
    if (completedPuzzleSet.has(puzzle.id)) {
      progress.solved += 1;
    } else {
      progress.nextPuzzle = progress.nextPuzzle ?? puzzle;
    }
    progressByCategory.set(categoryId, progress);
  }

  return CATEGORY_ORDER
    .map(categoryId => progressByCategory.get(categoryId))
    .filter((progress): progress is PuzzleCategoryProgress => Boolean(progress));
}

export function getPuzzleContinueTarget(
  currentPuzzle: Puzzle,
  completedPuzzleSet: Set<number>,
  puzzles: Puzzle[] = PUZZLES,
): PuzzleContinueTarget | null {
  const orderedPool = sortByDifficulty(puzzles.filter(puzzle => puzzle.id !== currentPuzzle.id));
  if (!orderedPool.length) return null;

  const currentCategoryId = getPuzzleStrategyId(currentPuzzle.theme);

  const sameCategory = orderedPool.find(puzzle =>
    !completedPuzzleSet.has(puzzle.id) && getPuzzleStrategyId(puzzle.theme) === currentCategoryId,
  );
  if (sameCategory) {
    return { puzzle: sameCategory, categoryId: currentCategoryId, reason: 'same-category' };
  }

  const unsolved = orderedPool.find(puzzle => !completedPuzzleSet.has(puzzle.id));
  if (unsolved) {
    return { puzzle: unsolved, categoryId: getPuzzleStrategyId(unsolved.theme), reason: 'next-category' };
  }

  const reviewPuzzle = orderedPool[0];
  return { puzzle: reviewPuzzle, categoryId: getPuzzleStrategyId(reviewPuzzle.theme), reason: 'review' };
}

export function getPuzzleNextCategoryTarget(
  currentPuzzle: Puzzle,
  completedPuzzleSet: Set<number>,
  puzzles: Puzzle[] = PUZZLES,
): PuzzleContinueTarget | null {
  const currentCategoryId = getPuzzleStrategyId(currentPuzzle.theme);
  const sortedPool = sortByDifficulty(puzzles.filter(puzzle => puzzle.id !== currentPuzzle.id));
  const categoryRotation = rotateAfterPuzzle(puzzles, currentPuzzle.id)
    .map(puzzle => getPuzzleStrategyId(puzzle.theme))
    .filter(categoryId => categoryId !== currentCategoryId);

  for (const categoryId of categoryRotation) {
    const target = sortedPool.find(puzzle =>
      !completedPuzzleSet.has(puzzle.id) && getPuzzleStrategyId(puzzle.theme) === categoryId,
    );
    if (target) {
      return { puzzle: target, categoryId, reason: 'next-category' };
    }
  }

  return null;
}

export function readPuzzleAutoContinue(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(AUTO_CONTINUE_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function writePuzzleAutoContinue(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(AUTO_CONTINUE_STORAGE_KEY, String(enabled));
  } catch {
    // Ignore storage errors and keep the player usable.
  }
}
