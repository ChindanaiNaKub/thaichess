import fs from 'fs';
import path from 'path';

import { runEngineMatch, runLevelLadder, type LevelLadderResult, type MatchGameResult, type MatchSummary } from './engineMatch';
import type { BenchmarkPosition } from './engineBenchmarkFixtures';

const REPO_ROOT = path.resolve(__dirname, '..', '..', '..');
const FIXTURE_PATH = path.resolve(__dirname, 'fixtures/engine-benchmark-positions.json');

const USAGE = `Engine match — seeded self-play between two engines or two bot levels.

Usage:
  npm run match:engine -- [options]
  npm run match:engine -- --ladder 1,4,8,12

Engine match options:
  --old-ref <ref|worktree>   engine checkout for the "old" side (default origin/main)
  --new-ref <ref|worktree>   engine checkout for the "new" side (default worktree)
  --old-level <1-12>         bot level for the old side (default 6)
  --new-level <1-12>         bot level for the new side (default: same as --old-level)
  --games <n>                games to play, rounded up to an even number for colour balance (default 8)
  --max-plies <n>            ply cap per game, adjudicated by material (default 100)
  --max-ms <n>               per-move budget override for both sides (default 60; 0 = no wall-clock
                             limit, so play is limited only by each level's depth/node budget and the
                             match is deterministic for a given seed)
  --opening-plies <n>        seeded random plies before the engines take over (default 4)
  --seed <n>                 seed for openings and per-move randomness (default 1)
  --adjudicate-material <n>  material lead that awards a win at the ply cap, 0 disables (default 300)
  --move-timeout-ms <n>      wall-clock limit per move before the mover forfeits (default max(10s, 10x budget))
  --json                     print the full summary as JSON

Level ladder options:
  --ladder <csv>             run the mate benchmark at each level, e.g. --ladder 1,4,8,12
  --ladder-max-ms <n>        cap every level's budget for the ladder run (default: each level's own
                             budget; 0 = no wall-clock cap, so the ladder is deterministic)

Longer runs: raise --games and --max-plies, e.g.
  npm run match:engine -- --old-ref 5684f283^ --old-level 8 --games 40 --max-plies 140`;

interface CliOptions {
  oldRef: string;
  newRef: string;
  oldLevel: number;
  newLevel: number;
  games: number;
  maxPlies: number;
  maxMs: number | null;
  openingPlies: number;
  seed: number;
  adjudicateMaterial: number;
  moveTimeoutMs: number | null;
  ladder: number[] | null;
  ladderMaxMs: number | null;
  json: boolean;
}

function parseNumber(value: string | undefined, fallback: number): number {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function parseLevelList(value: string | undefined): number[] | null {
  if (!value) return null;
  const levels = value
    .split(',')
    .map((part) => Number.parseInt(part.trim(), 10))
    .filter((level) => Number.isFinite(level) && level >= 1 && level <= 12);
  return levels.length > 0 ? levels : null;
}

function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = {
    oldRef: 'origin/main',
    newRef: 'worktree',
    oldLevel: 6,
    newLevel: 0,
    games: 8,
    maxPlies: 100,
    maxMs: 60,
    openingPlies: 4,
    seed: 1,
    adjudicateMaterial: 300,
    moveTimeoutMs: null,
    ladder: null,
    ladderMaxMs: null,
    json: false,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    const value = argv[index + 1];

    if (arg === '--json') {
      options.json = true;
      continue;
    }
    if (arg === '--help' || arg === '-h') {
      console.log(USAGE);
      process.exit(0);
    }
    if (arg === '--old-ref' && value) {
      options.oldRef = value;
      index += 1;
    } else if (arg === '--new-ref' && value) {
      options.newRef = value;
      index += 1;
    } else if (arg === '--old-level' && value) {
      options.oldLevel = parseNumber(value, options.oldLevel);
      index += 1;
    } else if (arg === '--new-level' && value) {
      options.newLevel = parseNumber(value, options.newLevel);
      index += 1;
    } else if (arg === '--games' && value) {
      options.games = Math.max(2, parseNumber(value, options.games));
      index += 1;
    } else if (arg === '--max-plies' && value) {
      options.maxPlies = Math.max(4, parseNumber(value, options.maxPlies));
      index += 1;
    } else if (arg === '--max-ms' && value) {
      options.maxMs = Math.max(0, parseNumber(value, 100));
      index += 1;
    } else if (arg === '--opening-plies' && value) {
      options.openingPlies = Math.max(0, parseNumber(value, options.openingPlies));
      index += 1;
    } else if (arg === '--seed' && value) {
      options.seed = parseNumber(value, options.seed);
      index += 1;
    } else if (arg === '--adjudicate-material' && value) {
      options.adjudicateMaterial = Math.max(0, parseNumber(value, options.adjudicateMaterial));
      index += 1;
    } else if (arg === '--move-timeout-ms' && value) {
      options.moveTimeoutMs = Math.max(100, parseNumber(value, 2000));
      index += 1;
    } else if (arg === '--ladder' && value) {
      options.ladder = parseLevelList(value);
      index += 1;
    } else if (arg === '--ladder-max-ms' && value) {
      options.ladderMaxMs = Math.max(0, parseNumber(value, 100));
      index += 1;
    }
  }

  if (options.newLevel <= 0) options.newLevel = options.oldLevel;
  return options;
}

function formatGame(game: MatchGameResult): string {
  const winner = game.result === 'draw' ? 'draw' : `${game.result} wins`;
  const color = game.winnerColor ? ` (${game.winnerColor})` : '';
  return (
    `  game ${String(game.index).padStart(2)}  white ${game.white.padEnd(3)}` +
    `  ${(winner + color).padEnd(18)}  ${game.reason.padEnd(20)}  ${String(game.plies).padStart(3)} plies` +
    `  old ${(game.oldMs / 1000).toFixed(1)}s  new ${(game.newMs / 1000).toFixed(1)}s`
  );
}

function formatSummary(summary: MatchSummary, oldRef: string, newRef: string, oldLevel: number, newLevel: number): string {
  const signed = (value: number) => `${value >= 0 ? '+' : ''}${value.toFixed(0)}`;
  const low = summary.newEloLow === null ? '-inf' : signed(summary.newEloLow);
  const high = summary.newEloHigh === null ? '+inf' : signed(summary.newEloHigh);
  const elo = summary.newElo === null
    ? `Elo n/a (95% CI ${low}..${high})`
    : `${signed(summary.newElo)} Elo (95% CI ${low}..${high})`;
  const lines = [
    `RESULT: new ${summary.newScore}/${summary.games} (${(summary.newScoreRate * 100).toFixed(1)}%)` +
      `  old ${summary.oldScore}/${summary.games}  draws ${summary.draws}  ${elo}`,
    `        avg ${summary.avgPlies.toFixed(1)} plies  old ${summary.oldAvgMoveMs.toFixed(0)} ms/move  new ${summary.newAvgMoveMs.toFixed(0)} ms/move` +
      `  forfeits ${summary.forfeits}`,
    `        old = ${oldRef} level ${oldLevel}  vs  new = ${newRef} level ${newLevel}`,
  ];
  return lines.join('\n');
}

function formatLadder(ladder: LevelLadderResult): string {
  const lines = ['Level ladder — mate benchmark (solved / total, budget, depth, nodes)'];
  for (const row of ladder.rows) {
    const suites = row.suites.map((suite) => `${suite.suite} ${suite.solved}/${suite.total}`).join('  ');
    lines.push(
      `  L${String(row.level).padStart(2)}  ${String(row.solved).padStart(2)}/${row.total}` +
        `  budget ${row.maxMs === 0 ? '  none' : `${String(row.maxMs).padStart(4)}ms`}  depth ${String(row.maxDepth).padStart(2)}  nodes ${String(row.maxNodes).padStart(8)}` +
        `  avg ${row.avgMoveMs.toFixed(0)}ms  ${suites}`,
    );
  }
  lines.push(
    ladder.ordered
      ? `  ORDERED: solved counts are non-decreasing across levels ${ladder.rows.map((row) => row.level).join(' < ')}`
      : `  VIOLATIONS: ${ladder.violations.join('; ')}`,
  );
  return lines.join('\n');
}

async function main(): Promise<void> {
  const options = parseArgs(process.argv.slice(2));

  if (options.ladder) {
    const fixtures = JSON.parse(fs.readFileSync(FIXTURE_PATH, 'utf8')) as BenchmarkPosition[];
    const ladder = runLevelLadder({
      levels: options.ladder,
      fixtures,
      maxMs: options.ladderMaxMs,
      seed: options.seed,
    });
    if (options.json) {
      console.log(JSON.stringify(ladder, null, 2));
    } else {
      console.log(formatLadder(ladder));
    }
    process.exit(ladder.ordered ? 0 : 1);
  }

  if (!options.json) {
    console.log(
      `Engine match — old ${options.oldRef} L${options.oldLevel} vs new ${options.newRef} L${options.newLevel}` +
        `  games ${options.games + (options.games % 2)}  max ${options.maxPlies} plies` +
        `  ${options.maxMs === 0 ? 'no time limit' : `${options.maxMs} ms/move`}  openings ${options.openingPlies} plies  seed ${options.seed}` +
        `  adjudicate ${options.adjudicateMaterial}`,
    );
  }

  const summary = await runEngineMatch({
    repoRoot: REPO_ROOT,
    oldSide: { ref: options.oldRef, level: options.oldLevel },
    newSide: { ref: options.newRef, level: options.newLevel },
    games: options.games,
    maxPlies: options.maxPlies,
    maxMs: options.maxMs,
    openingPlies: options.openingPlies,
    seed: options.seed,
    adjudicateMaterial: options.adjudicateMaterial,
    moveTimeoutMs: options.moveTimeoutMs ?? undefined,
    onGame: options.json ? undefined : (game) => console.log(formatGame(game)),
  });

  if (options.json) {
    console.log(JSON.stringify(summary, null, 2));
  } else {
    console.log(formatSummary(summary, options.oldRef, options.newRef, options.oldLevel, options.newLevel));
  }
  process.exit(0);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
