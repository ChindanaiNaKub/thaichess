#!/usr/bin/env node
// Label a Makruk corpus with Fairy-Stockfish.
//
// Usage:
//   FSF_BINARY=/path/to/fairy-stockfish node scripts/makruk-fsf-label.mjs <in> <out> [shardIndex] [shardCount] \
//     [--depth N | --nodes N | --static] [--workers N]
//
// Input rows are `fen|score|wdl[|game_id[|best_move]]`. Output rows use the
// trainer format `fen|score|wdl|game_id|best_move`, with `score` in centipawns
// from the side to move's perspective. Search mode (default: `go depth 8`)
// takes the final `info ... score` line. Static mode uses FSF's `eval` command
// and keeps the input best move, if any.
//
// Rows are skipped when the side to move is in check, the score is a mate
// score, or the best move is a capture or a promotion.

import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';

const MATE_BOUND = 30000;
const usage = 'usage: node scripts/makruk-fsf-label.mjs <in> <out> [shardIndex] [shardCount] [--depth N | --nodes N | --static] [--workers N]';

function fail(message) {
  console.error(message);
  process.exit(1);
}

function positive(value, name) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) fail(`${name} must be a positive integer`);
  return n;
}

const positional = [];
const opts = { limit: 'go depth 8', workers: Math.min(8, availableParallelism()) };
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i += 1) {
  const arg = argv[i];
  if (arg === '--static') opts.limit = null;
  else if (arg === '--depth' || arg === '--nodes') opts.limit = `go ${arg.slice(2)} ${positive(argv[++i], arg)}`;
  else if (arg === '--workers') opts.workers = positive(argv[++i], arg);
  else if (arg.startsWith('--')) fail(`unknown option ${arg}\n${usage}`);
  else positional.push(arg);
}
const [inPath, outPath, shardArg, countArg] = positional;
if (!inPath || !outPath) fail(usage);
const count = positive(countArg ?? 1, 'shardCount');
const shard = Number(shardArg ?? 0);
if (!Number.isInteger(shard) || shard < 0 || shard >= count) fail('shardIndex must be in 0..shardCount-1');
const binary = process.env.FSF_BINARY ?? 'fairy-stockfish';

const text = readFileSync(inPath, 'utf8');
const prefix = createHash('sha1').update(text).digest('hex').slice(0, 12);
const rows = [];
let legacyGame = 0;
let prevPly = 0;
let prevWdl = null;
for (const line of text.split('\n')) {
  const parts = line.trim().split('|');
  if (parts.length < 3 || parts[0].length < 10) continue;
  const [fen, , wdl] = parts;
  let game = parts[3];
  if (!game) {
    const fields = fen.split(' ');
    const ply = Number(fields[5] ?? 1) * 2 + (fields[1] === 'b' ? 1 : 0);
    if (ply < prevPly || wdl !== prevWdl) legacyGame += 1;
    prevPly = ply;
    prevWdl = wdl;
    game = `${prefix}-${legacyGame}`;
  }
  rows.push({ fen, wdl, game, best: parts[4] ?? '' });
}
const work = rows.filter((_, i) => i % count === shard);

function parseBoard(fen) {
  const board = new Map();
  fen.split(' ')[0].split('/').forEach((row, r) => {
    let f = 0;
    for (const ch of row) {
      if (ch >= '1' && ch <= '8') f += Number(ch);
      else {
        board.set(`${'abcdefgh'[f]}${8 - r}`, ch);
        f += 1;
      }
    }
  });
  return board;
}

function isTactical(fen, move) {
  if (!move) return false;
  const board = parseBoard(fen);
  const from = board.get(move.slice(0, 2));
  const to = move.slice(2, 4);
  if (board.has(to) || move.length > 4) return true;
  return (from === 'P' && to[1] === '6') || (from === 'p' && to[1] === '3');
}

class Engine {
  constructor() {
    this.proc = spawn(binary, [], { stdio: ['pipe', 'pipe', 'ignore'] });
    this.buf = '';
    this.queue = [];
    this.waiter = null;
    this.dead = null;
    this.proc.stdout.on('data', (data) => {
      this.buf += data;
      let idx;
      while ((idx = this.buf.indexOf('\n')) >= 0) {
        const line = this.buf.slice(0, idx).trimEnd();
        this.buf = this.buf.slice(idx + 1);
        if (this.waiter) {
          const w = this.waiter;
          this.waiter = null;
          w.resolve(line);
        } else {
          this.queue.push(line);
        }
      }
    });
    const die = (err) => {
      this.dead ??= err;
      this.waiter?.reject(this.dead);
      this.waiter = null;
    };
    this.proc.on('error', die);
    this.proc.stdin.on('error', die);
    this.proc.on('close', (code) => die(new Error(`${binary} exited with code ${code}`)));
  }

  send(s) {
    this.proc.stdin.write(`${s}\n`);
  }

  nextLine() {
    if (this.queue.length) return Promise.resolve(this.queue.shift());
    if (this.dead) return Promise.reject(this.dead);
    return new Promise((resolve, reject) => { this.waiter = { resolve, reject }; });
  }

  async waitFor(pred) {
    for (;;) {
      const line = await this.nextLine();
      if (pred(line)) return line;
    }
  }

  async init() {
    this.send('uci');
    await this.waitFor((l) => l.startsWith('uciok'));
    this.send('setoption name UCI_Variant value makruk');
    this.send('setoption name Threads value 1');
    this.send('isready');
    await this.waitFor((l) => l === 'readyok');
  }

  async label({ fen, wdl, game, best }) {
    this.send(`position fen ${fen}`);
    this.send('d');
    const checkers = await this.waitFor((l) => l.startsWith('Checkers:'));
    if (checkers.slice('Checkers:'.length).trim()) return null;

    let cp;
    let move = best;
    if (opts.limit) {
      this.send(opts.limit);
      let score = null;
      for (;;) {
        const line = await this.nextLine();
        if (line.startsWith('bestmove')) {
          move = line.split(' ')[1];
          break;
        }
        if (!line.startsWith('info ') || line.startsWith('info string')) continue;
        const m = line.match(/ score (cp|mate) (-?\d+)/);
        if (m) score = { kind: m[1], value: Number(m[2]) };
      }
      if (!score || score.kind === 'mate' || !move || !/^[a-h][1-8][a-h][1-8]/.test(move)) return null;
      cp = score.value;
    } else {
      this.send('eval');
      const ev = await this.waitFor((l) => l.startsWith('Final evaluation'));
      const m = ev.match(/([+-]?\d+\.\d+)/);
      if (!m) return null;
      const cpWhite = Math.round(parseFloat(m[1]) * 100);
      cp = fen.split(' ')[1] === 'w' ? cpWhite : -cpWhite;
    }
    if (Math.abs(cp) > MATE_BOUND || isTactical(fen, move)) return null;
    return `${fen}|${cp}|${wdl}|${game}${move ? `|${move}` : ''}`;
  }

  close() {
    this.send('quit');
    this.proc.kill();
  }
}

const out = new Array(work.length).fill(null);
const engines = [];
let next = 0;
async function worker() {
  const engine = new Engine();
  engines.push(engine);
  await engine.init();
  while (next < work.length) {
    const i = next;
    next += 1;
    out[i] = await engine.label(work[i]);
  }
  engine.close();
}

try {
  await Promise.all(Array.from({ length: Math.min(opts.workers, work.length) }, worker));
} catch (err) {
  for (const engine of engines) engine.proc.kill();
  fail(`labelling failed: ${err.message}`);
}
const kept = out.filter(Boolean);
writeFileSync(outPath, kept.map((row) => `${row}\n`).join(''));
console.error(`labelled ${kept.length} of ${work.length} rows (${opts.limit ?? 'static eval'}), skipped ${work.length - kept.length}`);
