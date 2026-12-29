import { createInitialGameState, makeMove } from '../../../shared/engine';
import { deserializeAnalysisPosition } from '../../../shared/engineAdapter';
import { getBotMoveForLevel } from '../../../shared/botEngine';
import { mulberry32 } from '../../../shared/random';
import type { GameState } from '../../../shared/types';

interface Options {
  games: number;
  plies: number;
  budgetMs: number;
  levels: number[];
}

function parseOptions(argv: string[]): Options {
  const options: Options = { games: 4, plies: 200, budgetMs: 25, levels: [4, 7, 10] };
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    const value = argv[index + 1];
    if (token === '--games' && value) {
      options.games = Math.max(1, Number.parseInt(value, 10) || options.games);
      index += 1;
    } else if (token === '--plies' && value) {
      options.plies = Math.max(1, Number.parseInt(value, 10) || options.plies);
      index += 1;
    } else if (token === '--budget' && value) {
      options.budgetMs = Math.max(1, Number.parseInt(value, 10) || options.budgetMs);
      index += 1;
    } else if (token === '--levels' && value) {
      const levels = value.split(',').map((part) => Number.parseInt(part, 10)).filter((level) => level >= 1 && level <= 12);
      if (levels.length > 0) options.levels = levels;
      index += 1;
    }
  }
  return options;
}

function summarizeReason(reasons: Record<string, number>): string {
  return Object.entries(reasons)
    .sort((a, b) => b[1] - a[1])
    .map(([reason, count]) => `${reason}:${count}`)
    .join(', ');
}

function stateFromSnapshot(snapshot: string): GameState {
  const parsed = deserializeAnalysisPosition(snapshot);
  if (!parsed) throw new Error(`Invalid snapshot: ${snapshot}`);
  const base = createInitialGameState(0, 0);
  return {
    ...base,
    board: parsed.board.map((row) => row.map((cell) => (cell ? { ...cell } : null))),
    turn: parsed.turn,
    counting: parsed.counting ? { ...parsed.counting } : null,
  };
}

function runConversionPositions(level: number, options: Options) {
  const snapshots: Array<{ name: string; snapshot: string }> = [
    { name: 'rook', snapshot: '8/6k1/8/4R3/8/8/2K5/8 w' },
    { name: 'khon', snapshot: '7k/8/8/8/8/8/8/4K1S1 w' },
    { name: 'knight', snapshot: '7k/8/8/8/8/8/8/4K1N1 w' },
    { name: 'met', snapshot: '7k/8/8/8/8/8/8/4K1M1 w' },
    { name: 'pawn', snapshot: '8/5k2/8/3P4/2K5/8/8/8 w' },
    { name: 'material-up', snapshot: '1nsmksnr/pppppppp/8/8/8/8/PPPPPPPP/RNSKMSNR w' },
  ];
  const results: Record<string, string> = {};
  for (const { name, snapshot } of snapshots) {
    const reasons: Record<string, number> = {};
    for (let index = 0; index < options.games; index += 1) {
      let state = stateFromSnapshot(snapshot);
      const randomFn = mulberry32(200 + index * 19);
      let plies = 0;
      while (!state.gameOver && plies < options.plies) {
        const move = getBotMoveForLevel(state, level, { maxMs: options.budgetMs, randomFn });
        if (!move) break;
        const next = makeMove(state, move.from, move.to);
        if (!next) break;
        state = next;
        plies += 1;
      }
      const reason = state.gameOver
        ? `${state.winner ?? 'draw'}:${state.resultReason ?? 'game_over'}`
        : 'unfinished';
      reasons[reason] = (reasons[reason] ?? 0) + 1;
    }
    results[name] = summarizeReason(reasons);
  }
  return { level, positions: results };
}

const options = parseOptions(process.argv.slice(2));
console.log('Winning endgame conversion positions:');
for (const level of options.levels) {
  console.log(JSON.stringify(runConversionPositions(level, options)));
}
