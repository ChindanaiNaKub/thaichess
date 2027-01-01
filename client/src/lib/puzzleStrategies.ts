import { PUZZLES, type Puzzle } from '@shared/puzzlesRuntime';

export type PuzzleStrategyId =
  | 'pin'
  | 'fork'
  | 'discovery'
  | 'trap'
  | 'promotion'
  | 'mate'
  | 'counting'
  | 'defense'
  | 'mixed';

export interface PuzzleStrategyDefinition {
  id: PuzzleStrategyId;
  themes: string[];
}

export const PUZZLE_STRATEGIES: PuzzleStrategyDefinition[] = [
  { id: 'pin', themes: ['Pin', 'Skewer', 'XRay'] },
  { id: 'fork', themes: ['Fork', 'DoubleAttack', 'DoubleCheck', 'Overloading', 'Interference'] },
  { id: 'discovery', themes: ['Discovery', 'Clearance', 'Deflection', 'Decoy'] },
  { id: 'trap', themes: ['TrappedPiece', 'HangingPiece', 'RemovalOfDefender', 'Sacrifice', 'ExchangeSacrifice', 'Desperado'] },
  { id: 'promotion', themes: ['Promotion'] },
  { id: 'mate', themes: ['MateIn1', 'MateIn2', 'MateIn3', 'MatingNet', 'BackRank', 'Checkmate', 'SmotheredMate', 'SupportMate', 'BasicCheckmate', 'VulnerableKing'] },
  { id: 'counting', themes: ['WinBeforeCountExpires', 'CountingDraw', 'CountDefense', 'PerpetualCheck'] },
  { id: 'defense', themes: ['SaveTheDraw', 'Stalemate', 'BestDefense', 'Defense'] },
];

const THEME_TO_STRATEGY = new Map<string, PuzzleStrategyId>(
  PUZZLE_STRATEGIES.flatMap(strategy => strategy.themes.map(theme => [theme, strategy.id] as const)),
);

export function getPuzzleStrategyId(theme: string): PuzzleStrategyId {
  return THEME_TO_STRATEGY.get(theme) ?? 'mixed';
}

export interface PuzzleStrategySummary {
  id: PuzzleStrategyId;
  count: number;
  solved: number;
}

export function getPuzzleStrategySummaries(
  completedPuzzleIds: Set<number>,
  puzzles: Puzzle[] = PUZZLES,
): PuzzleStrategySummary[] {
  const summaries = new Map<PuzzleStrategyId, PuzzleStrategySummary>();

  for (const strategy of PUZZLE_STRATEGIES) {
    summaries.set(strategy.id, { id: strategy.id, count: 0, solved: 0 });
  }

  for (const puzzle of puzzles) {
    const id = getPuzzleStrategyId(puzzle.theme);
    const summary = summaries.get(id) ?? { id, count: 0, solved: 0 };
    summary.count += 1;
    if (completedPuzzleIds.has(puzzle.id)) {
      summary.solved += 1;
    }
    summaries.set(id, summary);
  }

  return Array.from(summaries.values())
    .filter(summary => summary.count > 0)
    .sort((left, right) => right.count - left.count);
}

export function filterPuzzlesByStrategy(
  puzzles: Puzzle[],
  strategyId: PuzzleStrategyId | 'all',
): Puzzle[] {
  if (strategyId === 'all') {
    return puzzles;
  }

  return puzzles.filter(puzzle => getPuzzleStrategyId(puzzle.theme) === strategyId);
}
