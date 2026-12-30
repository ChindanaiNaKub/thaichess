#!/usr/bin/env node
// Play a UCI match of the Makruk engine against another UCI Makruk engine.
//
// Usage:
//   node scripts/makruk-match.mjs --a "blood/makruk-engine/makruk" --b "node scripts/uci-stub.mjs" \
//        --games 20 --movetime 200 --book fixed --concurrency 4
//
// --nodes N searches a fixed number of nodes per move instead of --movetime.
// --usage prints the thinking time each engine used.
//
// A small Makruk referee decides legality, checkmate, stalemate, threefold
// repetition, bare kings and the Makruk counting draws, so results do not
// depend on the engine under test noticing game end by itself. A 400-ply cap
// remains as a backstop for games the counting rules do not cover.

import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const PIECE_CHARS = 'pmsnrk';
const START_FEN = 'rnsmksnr/8/pppppppp/8/8/PPPPPPPP/8/RNSKMSNR w - - 0 1';

// One fixed book keeps results from different matches comparable.
const BOOKS = { fixed: fileURLToPath(new URL('./makruk-book.epd', import.meta.url)) };

const NUMERIC_ARGS = new Set(['games', 'movetime', 'timeout', 'concurrency', 'elo0', 'elo1', 'alpha', 'beta', 'nodes']);

function parseArgs(argv) {
  const args = { games: 10, movetime: 200, concurrency: 1, elo0: 0, elo1: 5, alpha: 0.05, beta: 0.05 };
  for (let i = 0; i < argv.length; i += 1) {
    const key = argv[i].replace(/^--/, '');
    if (key === 'sprt' || key === 'usage') {
      args[key] = true;
      continue;
    }
    const value = argv[i + 1];
    if (NUMERIC_ARGS.has(key)) args[key] = Number(value);
    else args[key] = value;
    i += 1;
  }
  return args;
}

function expectedScore(elo) {
  return 1 / (1 + 10 ** (-elo / 400));
}

// Trinomial GSPRT log-likelihood ratio (normal approximation, as in fastchess)
// over the accumulated win/draw/loss counts.
function sprtLlr(wins, draws, losses, elo0, elo1) {
  // Half a pseudo-game per outcome keeps the variance positive early on.
  const counts = [losses, draws, wins].map((c) => c + 0.5);
  const n = counts.reduce((sum, c) => sum + c, 0);
  const probs = counts.map((c) => c / n);
  const mean = probs[1] / 2 + probs[2];
  const variance = probs.reduce((sum, p, i) => sum + p * (i / 2 - mean) ** 2, 0);
  const s0 = expectedScore(elo0);
  const s1 = expectedScore(elo1);
  return (n * (s1 - s0) * (2 * mean - s0 - s1)) / (2 * variance);
}

// ---------------------------------------------------------------- referee

function parseFen(fen) {
  const [placement, side] = fen.split(' ');
  const board = new Array(64).fill(null);
  const rows = placement.split('/');
  for (let r = 0; r < 8; r += 1) {
    let file = 0;
    for (const ch of rows[7 - r]) {
      if (ch >= '1' && ch <= '8') file += Number(ch);
      else {
        board[r * 8 + file] = { type: ch.toLowerCase(), color: ch === ch.toUpperCase() ? 'w' : 'b' };
        file += 1;
      }
    }
  }
  return { board, side };
}

const KNIGHT_DELTAS = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
const KING_DELTAS = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
const DIAG_DELTAS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];

function pseudoMoves(pos, color) {
  const moves = [];
  const { board } = pos;
  for (let sq = 0; sq < 64; sq += 1) {
    const piece = board[sq];
    if (!piece || piece.color !== color) continue;
    const r = Math.floor(sq / 8);
    const f = sq % 8;
    const add = (nr, nf) => {
      if (nr < 0 || nr > 7 || nf < 0 || nf > 7) return false;
      const target = board[nr * 8 + nf];
      if (target && target.color === color) return false;
      moves.push([sq, nr * 8 + nf]);
      return !target;
    };
    if (piece.type === 'p') {
      const dir = color === 'w' ? 1 : -1;
      const push = (r + dir) * 8 + f;
      if (r + dir >= 0 && r + dir <= 7 && !board[push]) moves.push([sq, push]);
      for (const df of [-1, 1]) {
        const nf = f + df;
        const nr = r + dir;
        if (nr < 0 || nr > 7 || nf < 0 || nf > 7) continue;
        const target = board[nr * 8 + nf];
        if (target && target.color !== color) moves.push([sq, nr * 8 + nf]);
      }
    } else if (piece.type === 'n') {
      for (const [dr, df] of KNIGHT_DELTAS) add(r + dr, f + df);
    } else if (piece.type === 'm') {
      for (const [dr, df] of DIAG_DELTAS) add(r + dr, f + df);
    } else if (piece.type === 's') {
      for (const [dr, df] of DIAG_DELTAS) add(r + dr, f + df);
      add(r + (color === 'w' ? 1 : -1), f);
    } else if (piece.type === 'k') {
      for (const [dr, df] of KING_DELTAS) add(r + dr, f + df);
    } else if (piece.type === 'r') {
      for (const [dr, df] of KING_DELTAS.filter(([a, b]) => a === 0 || b === 0)) {
        for (let step = 1; step < 8; step += 1) {
          if (!add(r + dr * step, f + df * step)) break;
        }
      }
    }
  }
  return moves;
}

function attacked(pos, sq, byColor) {
  const { board } = pos;
  for (let from = 0; from < 64; from += 1) {
    const piece = board[from];
    if (!piece || piece.color !== byColor) continue;
    const list = pseudoMoves({ board }, byColor);
    if (list.some(([, to]) => to === sq)) return true;
  }
  return false;
}

function findKing(pos, color) {
  return pos.board.findIndex((p) => p && p.type === 'k' && p.color === color);
}

function applyMove(pos, from, to) {
  const board = pos.board.map((p) => (p ? { ...p } : null));
  const piece = board[from];
  board[to] = piece;
  board[from] = null;
  const promote = piece.type === 'p' && (to >> 3) === (piece.color === 'w' ? 5 : 2);
  if (promote) board[to] = { type: 'm', color: piece.color };
  return { board, side: pos.side === 'w' ? 'b' : 'w' };
}

function legalMoves(pos) {
  const out = [];
  for (const [from, to] of pseudoMoves(pos, pos.side)) {
    const next = applyMove(pos, from, to);
    const king = findKing(next, pos.side);
    if (king === -1) continue;
    if (!attacked(next, king, pos.side === 'w' ? 'b' : 'w')) out.push([from, to]);
  }
  return out;
}

function moveToUci([from, to]) {
  return `abcdefgh`[from % 8] + (Math.floor(from / 8) + 1) + `abcdefgh`[to % 8] + (Math.floor(to / 8) + 1);
}

function outcome(pos) {
  const moves = legalMoves(pos);
  if (moves.length === 0) {
    const king = findKing(pos, pos.side);
    const inCheck = attacked(pos, king, pos.side === 'w' ? 'b' : 'w');
    return inCheck ? { winner: pos.side === 'w' ? 'b' : 'w' } : { draw: true, reason: 'stalemate' };
  }
  return null;
}

// Counting rules follow shared/makrukRules.ts and shared/engine.ts. Board
// honour is optional on the site; here the weaker side starts it at once.
const MATERIAL = { r: 500, n: 300, s: 250, m: 200, k: 0 };

function pieceHonorLimit(types) {
  const n = (t) => types.filter((x) => x === t).length;
  if (n('r') >= 2) return 8;
  if (n('r') === 1) return 16;
  if (n('s') >= 2) return 22;
  if (n('n') >= 2) return 32;
  if (n('s') === 1) return 44;
  return 64;
}

function freshCount(pos) {
  const pieces = pos.board.filter(Boolean);
  if (pieces.some((p) => p.type === 'p')) return null;
  const side = (c) => pieces.filter((p) => p.color === c && p.type !== 'k').map((p) => p.type);
  const w = side('w');
  const b = side('b');
  if (!w.length && !b.length) return null;
  if (!w.length || !b.length) {
    const strong = w.length ? 'w' : 'b';
    return { type: 'pieces', strong, weak: strong === 'w' ? 'b' : 'w', count: pieces.length, total: pieces.length, limit: pieceHonorLimit(w.length ? w : b), finalAttack: false };
  }
  const score = (t) => t.reduce((sum, x) => sum + MATERIAL[x], 0);
  const diff = score(w) - score(b);
  if (diff === 0) return null;
  return { type: 'board', strong: diff > 0 ? 'w' : 'b', weak: diff > 0 ? 'b' : 'w', count: 0, limit: 64, finalAttack: false };
}

// Advance the count after `mover` has moved to `pos`. Returns the new state
// and whether the game is drawn.
function stepCount(prev, pos, mover) {
  let c = freshCount(pos);
  if (!c) return { c, drawn: false };
  const fresh = c;
  if (prev && prev.type === c.type && prev.strong === c.strong) {
    c = { ...c, count: prev.count, limit: c.type === 'pieces' ? prev.limit : c.limit, finalAttack: prev.finalAttack };
  }
  if (c.type === 'pieces' && fresh.total + 1 > fresh.limit) return { c, drawn: true };
  if (mover === c.weak) {
    c.count += 1;
    if (c.count > c.limit) return { c, drawn: true };
    if (c.type === 'pieces' && c.count === c.limit) c.finalAttack = true;
  } else if (c.type === 'pieces' && c.finalAttack) {
    return { c, drawn: true };
  }
  return { c, drawn: false };
}

// ---------------------------------------------------------------- engine io

class EngineError extends Error {
  constructor(engine, reason) {
    super(`${engine.name}: ${reason}`);
    this.engine = engine;
    this.reason = reason;
  }
}

class Engine {
  constructor(command, name, variant) {
    this.command = command;
    this.name = name;
    this.variant = variant;
    this.used = { ms: 0, moves: 0 };
    this.spawn();
  }

  spawn() {
    const [bin, ...rest] = this.command.split(' ');
    const proc = spawn(bin, rest, { stdio: ['pipe', 'pipe', 'pipe'] });
    this.proc = proc;
    this.lines = [];
    this.buffer = '';
    this.dead = false;
    this.wake = null;
    proc.stdout.on('data', (chunk) => {
      if (this.proc !== proc) return;
      this.buffer += chunk.toString();
      let idx = this.buffer.indexOf('\n');
      while (idx >= 0) {
        const line = this.buffer.slice(0, idx).trim();
        if (process.env.MAKRUK_MATCH_DEBUG) console.error(`<${this.name}> ${line}`);
        this.lines.push(line);
        this.buffer = this.buffer.slice(idx + 1);
        idx = this.buffer.indexOf('\n');
      }
      this.wake?.();
    });
    proc.stderr.on('data', () => {});
    const die = () => {
      if (this.proc !== proc) return;
      this.dead = true;
      this.wake?.();
    };
    proc.on('error', die);
    proc.stdin.on('error', die);
    proc.on('close', die);
  }

  send(line) {
    if (!this.dead) this.proc.stdin.write(`${line}\n`);
  }

  async waitFor(predicate, timeoutMs = 30000) {
    const deadline = Date.now() + timeoutMs;
    for (;;) {
      const idx = this.lines.findIndex(predicate);
      if (idx >= 0) return this.lines.splice(0, idx + 1)[idx];
      if (this.dead) throw new EngineError(this, 'crash');
      const left = deadline - Date.now();
      if (left <= 0) throw new EngineError(this, 'timeout');
      await new Promise((resolve) => {
        const timer = setTimeout(resolve, left);
        this.wake = () => {
          clearTimeout(timer);
          resolve();
        };
      });
      this.wake = null;
    }
  }

  async restart() {
    this.close();
    this.spawn();
    await this.init();
  }

  async init() {
    const { variant } = this;
    this.send('uci');
    await this.waitFor((line) => line.startsWith('uciok'));
    if (variant) this.send(`setoption name UCI_Variant value ${variant}`);
    this.send('isready');
    await this.waitFor((line) => line === 'readyok');
  }

  async newGame() {
    this.send('ucinewgame');
    this.send('isready');
    await this.waitFor((line) => line === 'readyok');
  }

  async go(fen, moves, limits, timeoutMs) {
    this.send(`position fen ${fen}${moves.length ? ` moves ${moves.join(' ')}` : ''}`);
    const started = performance.now();
    this.send(limits);
    const line = await this.waitFor((l) => l.startsWith('bestmove'), timeoutMs);
    this.used.ms += performance.now() - started;
    this.used.moves += 1;
    return line.split(' ')[1];
  }

  close() {
    try {
      this.send('quit');
      this.proc.kill();
    } catch {}
  }
}

// ---------------------------------------------------------------- match

// Any forfeit is a loss for the offending engine.
function forfeit(offender, aIsWhite, reason, plies, moves) {
  const offenderIsWhite = (offender.name === 'A') === aIsWhite;
  return { winner: offenderIsWhite ? 'b' : 'w', reason, plies, moves, forfeit: offender };
}

async function playGame(a, b, { fen, movetime, nodes, timeout, aIsWhite }) {
  const white = aIsWhite ? a : b;
  const black = aIsWhite ? b : a;
  try {
    await a.newGame();
    await b.newGame();
  } catch (err) {
    if (err instanceof EngineError) return forfeit(err.engine, aIsWhite, err.reason, 0, []);
    throw err;
  }
  let pos = parseFen(fen);
  const moves = [];
  const history = new Map();
  let plies = 0;
  let count = freshCount(pos);
  let countDrawn = false;
  for (;;) {
    const status = outcome(pos);
    if (status) {
      if (status.winner) return { winner: status.winner, reason: 'mate', plies, moves };
      return { draw: true, reason: status.reason, plies, moves };
    }
    if (pos.board.filter(Boolean).length === 2) return { draw: true, reason: 'bare-kings', plies, moves };
    if (countDrawn) return { draw: true, reason: `${count.type}-count`, plies, moves };
    if (plies >= 400) return { draw: true, reason: 'move-limit', plies, moves };
    const key = JSON.stringify(pos.board.map((p) => (p ? p.color + p.type : '.'))) + pos.side;
    history.set(key, (history.get(key) ?? 0) + 1);
    if (history.get(key) >= 3) return { draw: true, reason: 'repetition', plies, moves };

    const engine = pos.side === 'w' ? white : black;
    const legal = legalMoves(pos);
    let uci;
    try {
      uci = await engine.go(fen, moves, nodes ? `go nodes ${nodes}` : `go movetime ${movetime}`, timeout ?? (nodes ? 60000 : movetime + 10000));
    } catch (err) {
      if (err instanceof EngineError) return forfeit(engine, aIsWhite, err.reason, plies, moves);
      throw err;
    }
    if (process.env.MAKRUK_MATCH_DEBUG) {
      console.error(`ply ${plies} ${engine.name} plays ${uci}; legal: ${legal.map(moveToUci).join(' ')}`);
      console.error(`   fen ${fen} moves ${moves.join(' ')}`);
    }
    if (!uci || uci === '0000' || uci === '(none)') {
      return forfeit(engine, aIsWhite, 'no-move', plies, moves);
    }
    const match = legal.find((m) => moveToUci(m) === uci.slice(0, 4));
    if (!match) {
      return forfeit(engine, aIsWhite, `illegal ${uci}`, plies, moves);
    }
    const mover = pos.side;
    pos = applyMove(pos, match[0], match[1]);
    ({ c: count, drawn: countDrawn } = stepCount(count, pos, mover));
    moves.push(uci);
    plies += 1;
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.a || !args.b) {
    console.error('usage: node scripts/makruk-match.mjs --a <cmd> --b <cmd> [--games N] [--movetime MS] [--book fixed|startpos|FILE] [--opening FEN] [--concurrency N] [--timeout MS] [--sprt --elo0 X --elo1 Y]');
    process.exit(1);
  }
  const bookName = args.book ?? (args.openings ?? (args.opening ? 'single' : 'fixed'));
  let openings;
  if (bookName === 'single') {
    openings = [!args.opening || args.opening === 'startpos' ? START_FEN : args.opening];
  } else if (bookName === 'startpos') {
    openings = [START_FEN];
  } else {
    openings = readFileSync(BOOKS[bookName] ?? bookName, 'utf8').split('\n').map((l) => l.trim()).filter(Boolean);
  }
  if (openings.length === 0) {
    console.error(`opening book ${bookName} is empty`);
    process.exit(1);
  }
  if (args.variant === undefined && /stockfish|fsf/i.test(`${args.a} ${args.b}`)) args.variant = 'makruk';
  console.log(`book: ${bookName} (${openings.length} positions)`);

  // Games are scheduled in colour-reversed pairs per opening.
  const total = args.games + (args.games % 2);
  if (total !== args.games) console.log(`rounding --games up to ${total} to complete the last pair`);
  const workers = Math.max(1, Math.min(args.concurrency, total / 2));

  const stats = { aWins: 0, bWins: 0, draws: 0, details: [] };
  const llrBoundLo = Math.log(args.beta / (1 - args.alpha));
  const llrBoundHi = Math.log((1 - args.beta) / args.alpha);
  let llr = 0;
  let decision = null;
  let nextGame = 0;

  const record = (g, aIsWhite, result) => {
    let verdict;
    if (result.winner) {
      const aWon = (result.winner === 'w') === aIsWhite;
      verdict = (aWon ? 'A' : 'B') + (result.forfeit ? '(foul)' : '');
      if (aWon) stats.aWins += 1;
      else stats.bWins += 1;
    } else {
      stats.draws += 1;
      verdict = 'draw';
    }
    stats.details.push({ game: g + 1, verdict, reason: result.reason, plies: result.plies });
    if (args.sprt) llr = sprtLlr(stats.aWins, stats.draws, stats.bWins, args.elo0, args.elo1);
    const played = stats.details.length;
    const scoreNow = (stats.aWins + stats.draws / 2) / played;
    const eloNow = scoreNow > 0 && scoreNow < 1 ? -400 * Math.log10(1 / scoreNow - 1) : NaN;
    console.log(`game ${g + 1}: ${verdict} (${result.reason}, ${result.plies} plies)${args.sprt ? ` llr ${llr.toFixed(2)} elo ${Number.isFinite(eloNow) ? eloNow.toFixed(0) : 'n/a'}` : ''}`);
  };

  const usage = { A: { ms: 0, moves: 0 }, B: { ms: 0, moves: 0 } };
  const worker = async () => {
    const a = new Engine(args.a, 'A', args.variant);
    const b = new Engine(args.b, 'B', args.variant);
    a.used = usage.A;
    b.used = usage.B;
    try {
      await Promise.all([a.init(), b.init()]);
      while (nextGame < total && !decision) {
        const first = nextGame;
        nextGame += 2;
        const fen = openings[(first / 2) % openings.length];
        for (const g of [first, first + 1]) {
          const aIsWhite = g % 2 === 0;
          const result = await playGame(a, b, { fen, movetime: args.movetime, nodes: args.nodes, timeout: args.timeout, aIsWhite });
          record(g, aIsWhite, result);
          if (result.forfeit && (result.reason === 'crash' || result.reason === 'timeout')) {
            await result.forfeit.restart();
          }
        }
        if (args.sprt && !decision) {
          if (llr >= llrBoundHi) decision = 'accept H1';
          else if (llr <= llrBoundLo) decision = 'accept H0';
        }
      }
    } catch (err) {
      nextGame = total;
      throw err;
    } finally {
      a.close();
      b.close();
    }
  };
  await Promise.all(Array.from({ length: workers }, worker));
  if (decision) console.log(`SPRT: ${decision} (bounds ${llrBoundLo.toFixed(2)}..${llrBoundHi.toFixed(2)}, llr ${llr.toFixed(2)})`);

  if (args.usage) {
    for (const side of ['A', 'B']) console.log(`usage ${side}: ${usage[side].ms.toFixed(0)} ms over ${usage[side].moves} moves`);
  }

  const n = stats.aWins + stats.bWins + stats.draws;
  const scoreA = (stats.aWins + stats.draws / 2) / n;
  const elo = scoreA > 0 && scoreA < 1 ? -400 * Math.log10(1 / scoreA - 1) : NaN;
  console.log(`\nA ${stats.aWins} - ${stats.draws} draws - ${stats.bWins} B  (${n} games)`);
  console.log(`A score ${(scoreA * 100).toFixed(1)}%  elo diff ${Number.isFinite(elo) ? elo.toFixed(0) : 'n/a'} (A relative to B)`);
}

await main();
