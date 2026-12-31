import { execFileSync, spawn, type ChildProcessWithoutNullStreams } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';

import type { BotSearchOptions } from '../../../shared/botEngine';
import { getBotLevelConfig } from '../../../shared/botStrength';
import { createInitialGameState, getAllLegalMoves, makeMove } from '../../../shared/engine';
import { PIECE_VALUES } from '../../../shared/makrukEval';
import { mulberry32 } from '../../../shared/random';
import type { Board, GameState, Position } from '../../../shared/types';
import { runEngineBenchmark } from './engineBenchmark';
import type { BenchmarkPosition } from './engineBenchmarkFixtures';
import { ENGINE_MATCH_MARKER } from './engineMatchWorker';

export interface MatchMove {
  from: Position;
  to: Position;
}

export type MatchColor = 'white' | 'black';

export interface MatchSide {
  /** `worktree` runs the engine in the current checkout, anything else is a git ref. */
  ref: string;
  level: number;
}

export interface MatchGameResult {
  index: number;
  openingIndex: number;
  white: 'old' | 'new';
  oldLevel: number;
  newLevel: number;
  result: 'old' | 'new' | 'draw';
  winnerColor: MatchColor | null;
  reason: string;
  plies: number;
  materialDiffWhite: number;
  oldMs: number;
  newMs: number;
}

export interface MatchSummary {
  games: number;
  oldWins: number;
  draws: number;
  newWins: number;
  oldScore: number;
  newScore: number;
  newScoreRate: number;
  newElo: number | null;
  newEloLow: number | null;
  newEloHigh: number | null;
  avgPlies: number;
  oldAvgMoveMs: number;
  newAvgMoveMs: number;
  forfeits: number;
  results: MatchGameResult[];
}

export interface MatchOptions {
  repoRoot: string;
  oldSide: MatchSide;
  newSide: MatchSide;
  games: number;
  maxPlies: number;
  maxMs?: number | null;
  openingPlies: number;
  seed: number;
  adjudicateMaterial: number;
  moveTimeoutMs?: number;
  onGame?: (game: MatchGameResult) => void;
}

interface EngineProcessSpec {
  label: string;
  runner: { command: string; args: string[] };
  workerPath: string;
  cwd: string;
}

interface PendingRequest {
  resolve: (value: { move: MatchMove | null; ms: number }) => void;
  reject: (error: Error) => void;
  timer: NodeJS.Timeout;
  child: ChildProcessWithoutNullStreams;
}

function killProcessGroup(child: ChildProcessWithoutNullStreams): void {
  if (process.platform !== 'win32' && child.pid) {
    try {
      process.kill(-child.pid, 'SIGKILL');
      return;
    } catch {
      // fall through to a direct kill
    }
  }
  child.kill('SIGKILL');
}

class EngineProcess {
  private child: ChildProcessWithoutNullStreams | null = null;
  private readonly pending = new Map<number, PendingRequest>();
  private nextId = 1;
  private stderrTail: string[] = [];

  constructor(private readonly spec: EngineProcessSpec) {}

  private ensureChild(): ChildProcessWithoutNullStreams {
    if (this.child && this.child.exitCode === null && !this.child.killed) {
      return this.child;
    }

    const child = spawn(this.spec.runner.command, [...this.spec.runner.args, this.spec.workerPath], {
      cwd: this.spec.cwd,
      stdio: ['pipe', 'pipe', 'pipe'],
      detached: process.platform !== 'win32',
    });
    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');

    let buffer = '';
    child.stdout.on('data', (chunk: string) => {
      buffer += chunk;
      let newline = buffer.indexOf('\n');
      while (newline >= 0) {
        const line = buffer.slice(0, newline).trim();
        buffer = buffer.slice(newline + 1);
        this.handleLine(line);
        newline = buffer.indexOf('\n');
      }
    });
    child.stderr.on('data', (chunk: string) => {
      this.stderrTail.push(chunk);
      if (this.stderrTail.length > 20) this.stderrTail.shift();
    });
    child.on('error', (error) => this.failChild(child, error));
    child.on('exit', (code, signal) => {
      this.failChild(child, new Error(`${this.spec.label} worker exited (code ${code ?? 'null'}, signal ${signal ?? 'none'})`));
      if (this.child === child) this.child = null;
    });

    this.child = child;
    return child;
  }

  private handleLine(line: string): void {
    if (!line.startsWith(ENGINE_MATCH_MARKER)) return;

    let payload: { id?: number; move?: MatchMove | null; ms?: number; error?: string };
    try {
      payload = JSON.parse(line.slice(ENGINE_MATCH_MARKER.length)) as typeof payload;
    } catch {
      return;
    }

    if (typeof payload.id !== 'number') return;
    const pending = this.pending.get(payload.id);
    if (!pending) return;

    this.pending.delete(payload.id);
    clearTimeout(pending.timer);
    if (payload.error) {
      pending.reject(new Error(payload.error));
      return;
    }
    pending.resolve({ move: payload.move ?? null, ms: payload.ms ?? 0 });
  }

  private failAll(error: Error): void {
    for (const pending of this.pending.values()) {
      clearTimeout(pending.timer);
      pending.reject(error);
    }
    this.pending.clear();
  }

  private failChild(child: ChildProcessWithoutNullStreams, error: Error): void {
    for (const [id, pending] of [...this.pending.entries()]) {
      if (pending.child !== child) continue;
      this.pending.delete(id);
      clearTimeout(pending.timer);
      pending.reject(error);
    }
  }

  requestMove(
    state: GameState,
    level: number,
    options: { maxMs?: number | null; seed: number; timeoutMs: number },
  ): Promise<{ move: MatchMove | null; ms: number }> {
    let child: ChildProcessWithoutNullStreams;
    try {
      child = this.ensureChild();
    } catch (error) {
      return Promise.reject(error instanceof Error ? error : new Error(String(error)));
    }

    const id = this.nextId;
    this.nextId += 1;

    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        this.kill();
        reject(new Error(`${this.spec.label} timed out after ${options.timeoutMs} ms`));
      }, options.timeoutMs);

      this.pending.set(id, { resolve, reject, timer, child });

      const payload = JSON.stringify({
        id,
        type: 'move',
        state,
        level,
        maxMs: options.maxMs ?? null,
        seed: options.seed,
      });
      try {
        child.stdin.write(`${payload}\n`);
      } catch (error) {
        this.pending.delete(id);
        clearTimeout(timer);
        reject(error instanceof Error ? error : new Error(String(error)));
      }
    });
  }

  kill(): void {
    const child = this.child;
    this.child = null;
    this.failAll(new Error(`${this.spec.label} worker stopped`));
    if (child) killProcessGroup(child);
  }

  close(): void {
    const child = this.child;
    this.child = null;
    this.failAll(new Error(`${this.spec.label} worker closed`));
    if (child) {
      try {
        child.stdin.write(`${JSON.stringify({ id: 0, type: 'quit' })}\n`);
      } catch {
        // worker already gone
      }
      killProcessGroup(child);
      child.stdin.destroy();
      child.stdout.destroy();
      child.stderr.destroy();
    }
  }

  diagnostics(): string {
    return this.stderrTail.join('').trim();
  }
}

export function materialBalance(board: Board): number {
  let white = 0;
  let black = 0;

  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      const piece = board[row][col];
      if (!piece) continue;
      const value = PIECE_VALUES[piece.type] ?? 0;
      if (piece.color === 'white') white += value;
      else black += value;
    }
  }

  return white - black;
}

function mixSeed(seed: number, ...parts: number[]): number {
  let value = seed >>> 0 || 1;
  for (const part of parts) {
    value = Math.imul(value ^ (part + 0x9e3779b9), 0x85ebca6b) >>> 0 || 1;
  }
  return value >>> 0;
}

export function pickOpeningMove(state: GameState, random: () => number): MatchMove | null {
  const legalMoves = getAllLegalMoves(state.board, state.turn);
  if (legalMoves.length === 0) return null;

  const scored = legalMoves.map((move) => {
    const piece = state.board[move.from.row][move.from.col];
    const target = state.board[move.to.row][move.to.col];
    let score = 1;

    if (target) score += 4;
    if (piece?.type === 'K') score -= 2;
    if (move.to.col >= 2 && move.to.col <= 5 && move.to.row >= 2 && move.to.row <= 5) score += 2;

    return { move, score: Math.max(1, score) };
  });

  const total = scored.reduce((sum, entry) => sum + entry.score, 0);
  let threshold = random() * total;

  for (const entry of scored) {
    threshold -= entry.score;
    if (threshold <= 0) return entry.move;
  }

  return scored[scored.length - 1]?.move ?? null;
}

export function eloFromScoreRate(scoreRate: number): number | null {
  if (!(scoreRate > 0 && scoreRate < 1)) return null;
  return -400 * Math.log10(1 / scoreRate - 1);
}

function wilsonInterval(scoreRate: number, games: number, z = 1.96): { low: number; high: number } {
  if (games <= 0) return { low: 0, high: 1 };
  const denominator = 1 + (z * z) / games;
  const centre = scoreRate + (z * z) / (2 * games);
  const spread = z * Math.sqrt((scoreRate * (1 - scoreRate) + (z * z) / (4 * games)) / games);
  return {
    low: Math.max(0, (centre - spread) / denominator),
    high: Math.min(1, (centre + spread) / denominator),
  };
}

export function summarizeMatch(results: MatchGameResult[]): MatchSummary {
  const games = results.length;
  const oldWins = results.filter((game) => game.result === 'old').length;
  const newWins = results.filter((game) => game.result === 'new').length;
  const draws = games - oldWins - newWins;
  const oldScore = oldWins + draws / 2;
  const newScore = newWins + draws / 2;
  const newScoreRate = games > 0 ? newScore / games : 0.5;
  const interval = wilsonInterval(newScoreRate, games);
  const oldMoves = results.reduce((sum, game) => sum + Math.max(0, game.oldMs), 0);
  const newMoves = results.reduce((sum, game) => sum + Math.max(0, game.newMs), 0);
  const oldPlies = results.reduce((sum, game) => sum + (game.white === 'old' ? Math.ceil(game.plies / 2) : Math.floor(game.plies / 2)), 0);
  const newPlies = results.reduce((sum, game) => sum + (game.white === 'new' ? Math.ceil(game.plies / 2) : Math.floor(game.plies / 2)), 0);

  return {
    games,
    oldWins,
    draws,
    newWins,
    oldScore,
    newScore,
    newScoreRate,
    newElo: eloFromScoreRate(newScoreRate),
    newEloLow: eloFromScoreRate(interval.low),
    newEloHigh: eloFromScoreRate(interval.high),
    avgPlies: games > 0 ? results.reduce((sum, game) => sum + game.plies, 0) / games : 0,
    oldAvgMoveMs: oldPlies > 0 ? oldMoves / oldPlies : 0,
    newAvgMoveMs: newPlies > 0 ? newMoves / newPlies : 0,
    forfeits: results.filter((game) => game.reason.startsWith('forfeit') || game.reason === 'illegal-move').length,
    results,
  };
}

export function resolveRunner(repoRoot: string): { command: string; args: string[] } {
  const override = process.env.ENGINE_MATCH_RUNNER;
  if (override) {
    return process.platform === 'win32'
      ? { command: override, args: [] }
      : { command: process.execPath, args: [override] };
  }

  const names = process.platform === 'win32' ? ['nub.cmd', 'tsx.cmd'] : ['nub', 'tsx'];
  const binDirs = [
    path.join(repoRoot, 'node_modules', '.bin'),
    path.join(repoRoot, 'server', 'node_modules', '.bin'),
    path.join(repoRoot, 'client', 'node_modules', '.bin'),
  ];

  for (const name of names) {
    for (const dir of binDirs) {
      const candidate = path.join(dir, name);
      if (!fs.existsSync(candidate)) continue;
      if (process.platform === 'win32') return { command: candidate, args: [] };
      return { command: process.execPath, args: [candidate] };
    }
  }

  throw new Error(`No TypeScript runner (nub or tsx) found under ${repoRoot}; run npm ci first.`);
}

export function materializeEngineRef(ref: string, targetDir: string, repoRoot: string, workerSource: string): void {
  const files = execFileSync('git', ['-C', repoRoot, 'ls-tree', '-r', '--name-only', ref, '--', 'shared'], {
    encoding: 'utf8',
  })
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  if (!files.includes('shared/botEngine.ts')) {
    throw new Error(`Ref ${ref} has no shared/botEngine.ts`);
  }

  for (const file of files) {
    const content = execFileSync('git', ['-C', repoRoot, 'show', `${ref}:${file}`], {
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
    });
    const destination = path.join(targetDir, file);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.writeFileSync(destination, content);
  }

  const workerDestination = path.join(targetDir, 'server', 'src', 'scripts', path.basename(workerSource));
  fs.mkdirSync(path.dirname(workerDestination), { recursive: true });
  fs.copyFileSync(workerSource, workerDestination);
}

interface PreparedSide {
  label: 'old' | 'new';
  level: number;
  ref: string;
  engine: EngineProcess;
}

function prepareSide(
  label: 'old' | 'new',
  side: MatchSide,
  repoRoot: string,
  runner: { command: string; args: string[] },
  workerSource: string,
  scratchRoot: string,
): PreparedSide {
  if (side.ref === 'worktree') {
    return {
      label,
      level: side.level,
      ref: side.ref,
      engine: new EngineProcess({
        label,
        runner,
        workerPath: workerSource,
        cwd: repoRoot,
      }),
    };
  }

  const targetDir = path.join(scratchRoot, `${label}-${side.ref.replace(/[^a-zA-Z0-9._-]+/g, '-')}`);
  materializeEngineRef(side.ref, targetDir, repoRoot, workerSource);
  return {
    label,
    level: side.level,
    ref: side.ref,
    engine: new EngineProcess({
      label,
      runner,
      workerPath: path.join(targetDir, 'server', 'src', 'scripts', path.basename(workerSource)),
      cwd: targetDir,
    }),
  };
}

function openingForGame(seed: number, openingIndex: number, openingPlies: number): MatchMove[] {
  if (openingPlies <= 0) return [];

  const random = mulberry32(mixSeed(seed, openingIndex + 1));
  let state = createInitialGameState(0, 0);
  const moves: MatchMove[] = [];

  for (let ply = 0; ply < openingPlies; ply += 1) {
    if (state.gameOver) break;
    const move = pickOpeningMove(state, random);
    if (!move) break;
    const next = makeMove(state, move.from, move.to);
    if (!next) break;
    state = next;
    moves.push({ from: move.from, to: move.to });
  }

  return moves;
}

export async function runEngineMatch(options: MatchOptions): Promise<MatchSummary> {
  const repoRoot = options.repoRoot;
  const games = options.games + (options.games % 2);
  const runner = resolveRunner(repoRoot);
  const workerSource = path.resolve(__dirname, 'engineMatchWorker.ts');
  const scratchRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'engine-match-'));
  const sides: PreparedSide[] = [];
  const results: MatchGameResult[] = [];

  try {
    const oldSide = prepareSide('old', options.oldSide, repoRoot, runner, workerSource, scratchRoot);
    sides.push(oldSide);
    const newSide = prepareSide('new', options.newSide, repoRoot, runner, workerSource, scratchRoot);
    sides.push(newSide);

    const defaultBudget = Math.max(
      getBotLevelConfig(options.oldSide.level).maxMs,
      getBotLevelConfig(options.newSide.level).maxMs,
    );
    const timeoutBudget = options.maxMs === null || options.maxMs === undefined || options.maxMs === 0 ? defaultBudget : options.maxMs;
    const timeoutMs = options.moveTimeoutMs ?? Math.max(10_000, Math.round(timeoutBudget * 10));

    for (let index = 0; index < games; index += 1) {
      const openingIndex = Math.floor(index / 2);
      const oldIsWhite = index % 2 === 0;
      const white = oldIsWhite ? oldSide : newSide;
      const black = oldIsWhite ? newSide : oldSide;
      const opening = openingForGame(options.seed, openingIndex, options.openingPlies);
      let state = createInitialGameState(0, 0);

      for (const move of opening) {
        const next = makeMove(state, move.from, move.to);
        if (!next) break;
        state = next;
      }

      let oldMs = 0;
      let newMs = 0;
      let outcome: { result: 'old' | 'new' | 'draw'; winnerColor: MatchColor | null; reason: string } | null = null;

      while (!state.gameOver && state.moveCount < options.maxPlies) {
        const mover = state.turn === 'white' ? white : black;
        let move: MatchMove | null = null;
        try {
          const reply = await mover.engine.requestMove(state, mover.level, {
            maxMs: options.maxMs ?? null,
            seed: mixSeed(options.seed, index + 1, state.moveCount + 1),
            timeoutMs,
          });
          if (mover === oldSide) oldMs += reply.ms;
          else newMs += reply.ms;
          move = reply.move;
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          const diagnostics = mover.engine.diagnostics();
          outcome = {
            result: mover === oldSide ? 'new' : 'old',
            winnerColor: state.turn === 'white' ? 'black' : 'white',
            reason: message.includes('timed out')
              ? 'forfeit-timeout'
              : `forfeit-error: ${message}${diagnostics ? ` | ${diagnostics.slice(-200)}` : ''}`,
          };
          break;
        }

        if (!move) {
          const hasMoves = getAllLegalMoves(state.board, state.turn).length > 0;
          outcome = hasMoves
            ? { result: mover === oldSide ? 'new' : 'old', winnerColor: state.turn === 'white' ? 'black' : 'white', reason: 'forfeit-no-move' }
            : { result: 'draw', winnerColor: null, reason: 'no-legal-moves' };
          break;
        }

        const next = makeMove(state, move.from, move.to);
        if (!next) {
          outcome = {
            result: mover === oldSide ? 'new' : 'old',
            winnerColor: state.turn === 'white' ? 'black' : 'white',
            reason: 'illegal-move',
          };
          break;
        }

        state = next;
      }

      const materialDiffWhite = materialBalance(state.board);
      if (!outcome) {
        if (state.gameOver) {
          const winnerColor = state.winner ?? null;
          outcome = {
            result: winnerColor === null ? 'draw' : winnerColor === 'white' ? (oldIsWhite ? 'old' : 'new') : (oldIsWhite ? 'new' : 'old'),
            winnerColor,
            reason: state.resultReason ?? 'game-over',
          };
        } else if (options.adjudicateMaterial > 0 && Math.abs(materialDiffWhite) >= options.adjudicateMaterial) {
          const winnerColor: MatchColor = materialDiffWhite > 0 ? 'white' : 'black';
          outcome = {
            result: winnerColor === 'white' ? (oldIsWhite ? 'old' : 'new') : (oldIsWhite ? 'new' : 'old'),
            winnerColor,
            reason: 'adjudicated-material',
          };
        } else {
          outcome = { result: 'draw', winnerColor: null, reason: 'max-plies' };
        }
      }

      const game: MatchGameResult = {
        index: index + 1,
        openingIndex: openingIndex + 1,
        white: oldIsWhite ? 'old' : 'new',
        oldLevel: oldSide.level,
        newLevel: newSide.level,
        result: outcome.result,
        winnerColor: outcome.winnerColor,
        reason: outcome.reason,
        plies: state.moveCount,
        materialDiffWhite,
        oldMs,
        newMs,
      };
      results.push(game);
      options.onGame?.(game);
    }
  } finally {
    for (const side of sides) side.engine.close();
    fs.rmSync(scratchRoot, { recursive: true, force: true });
  }

  return summarizeMatch(results);
}

export interface LevelLadderRow {
  level: number;
  maxMs: number;
  maxDepth: number;
  maxNodes: number;
  solved: number;
  total: number;
  avgMoveMs: number;
  suites: Array<{ suite: string; solved: number; total: number; budgetMs: number }>;
}

export interface LevelLadderResult {
  rows: LevelLadderRow[];
  ordered: boolean;
  violations: string[];
}

export interface LevelLadderOptions {
  levels: number[];
  fixtures: BenchmarkPosition[];
  /** Budget cap in ms; 0 runs each level on its own depth/node limits with no wall-clock cap. */
  maxMs?: number | null;
  seed?: number;
}

export function runLevelLadder(options: LevelLadderOptions): LevelLadderResult {
  const levels = [...new Set(options.levels)].sort((a, b) => a - b);
  const rows: LevelLadderRow[] = [];

  for (const level of levels) {
    const config = getBotLevelConfig(level);
    const budget = options.maxMs === 0
      ? 0
      : Math.max(1, Math.min(config.maxMs, options.maxMs ?? Number.POSITIVE_INFINITY));
    const overrides: BotSearchOptions = {
      maxDepth: config.maxDepth,
      maxNodes: config.maxNodes,
      randomFn: mulberry32(options.seed ?? 1),
    };
    const result = runEngineBenchmark({
      fixtures: options.fixtures,
      level,
      budgetsMs: { 1: budget, 3: budget, 5: budget },
      searchOverrides: overrides,
    });

    rows.push({
      level,
      maxMs: budget,
      maxDepth: config.maxDepth,
      maxNodes: config.maxNodes,
      solved: result.solved,
      total: result.total,
      avgMoveMs: result.total > 0 ? result.totalMs / result.total : 0,
      suites: result.suites.map((suite) => ({
        suite: suite.suite,
        solved: suite.solved,
        total: suite.total,
        budgetMs: suite.budgetMs,
      })),
    });
  }

  const violations: string[] = [];
  for (let index = 1; index < rows.length; index += 1) {
    const previous = rows[index - 1];
    const current = rows[index];
    if (current.solved < previous.solved) {
      violations.push(`level ${current.level} solved ${current.solved}/${current.total} < level ${previous.level} ${previous.solved}/${previous.total}`);
    }
  }

  return { rows, ordered: violations.length === 0, violations };
}

