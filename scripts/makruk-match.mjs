#!/usr/bin/env node
// Play a UCI match of the Makruk engine against another UCI Makruk engine.
//
// Usage:
//   node scripts/makruk-match.mjs --a "blood/makruk-engine/makruk" --b "node scripts/uci-stub.mjs" \
//        --games 20 --movetime 200 --opening startpos
//
// A small Makruk referee decides legality, checkmate, stalemate, threefold
// repetition and the 64-move counting draw, so results do not depend on the
// engine under test noticing game end by itself.

import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';

const PIECE_CHARS = 'pmsnrk';
const START_FEN = 'rnsmksnr/8/pppppppp/8/8/PPPPPPPP/8/RNSKMSNR w - - 0 1';

const NUMERIC_ARGS = new Set(['games', 'movetime', 'elo0', 'elo1', 'alpha', 'beta']);

function parseArgs(argv) {
  const args = { games: 10, movetime: 200, opening: START_FEN, elo0: 0, elo1: 5, alpha: 0.05, beta: 0.05 };
  for (let i = 0; i < argv.length; i += 1) {
    const key = argv[i].replace(/^--/, '');
    if (key === 'sprt') {
      args.sprt = true;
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

// Trinomial log-likelihood ratio of one game result (1, 0.5 or 0).
function sprtLn(x, elo0, elo1) {
  const p0 = expectedScore(elo0);
  const p1 = expectedScore(elo1);
  const L = (p) => (x === 1 ? Math.log(p) : x === 0 ? Math.log(1 - p) : Math.log(2 * Math.sqrt(p * (1 - p))));
  return L(p1) - L(p0);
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

// ---------------------------------------------------------------- engine io

class Engine {
  constructor(command, name) {
    const [bin, ...rest] = command.split(' ');
    this.name = name;
    this.proc = spawn(bin, rest, { stdio: ['pipe', 'pipe', 'pipe'] });
    this.lines = [];
    this.buffer = '';
    this.proc.stdout.on('data', (chunk) => {
      this.buffer += chunk.toString();
      let idx = this.buffer.indexOf('\n');
      while (idx >= 0) {
        const line = this.buffer.slice(0, idx).trim();
        if (process.env.MAKRUK_MATCH_DEBUG) console.error(`<${this.name}> ${line}`);
        this.lines.push(line);
        this.buffer = this.buffer.slice(idx + 1);
        idx = this.buffer.indexOf('\n');
      }
    });
    this.proc.stderr.on('data', () => {});
  }

  send(line) {
    this.proc.stdin.write(`${line}\n`);
  }

  async waitFor(predicate, timeoutMs = 30000) {
    const deadline = Date.now() + timeoutMs;
    for (;;) {
      const idx = this.lines.findIndex(predicate);
      if (idx >= 0) return this.lines.splice(idx, 1)[0];
      if (Date.now() > deadline) throw new Error(`${this.name}: timeout waiting for engine`);
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
  }

  async init(variant) {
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

  async go(fen, moves, limits) {
    this.send(`position fen ${fen}${moves.length ? ` moves ${moves.join(' ')}` : ''}`);
    this.send(limits);
    const line = await this.waitFor((l) => l.startsWith('bestmove'));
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

async function playGame(a, b, { fen, movetime, aIsWhite }) {
  const white = aIsWhite ? a : b;
  const black = aIsWhite ? b : a;
  await a.newGame();
  await b.newGame();
  let pos = parseFen(fen);
  const moves = [];
  const history = new Map();
  let plies = 0;
  for (;;) {
    const status = outcome(pos);
    if (status) {
      if (status.winner) return { winner: status.winner, reason: 'mate', plies, moves };
      return { draw: true, reason: status.reason, plies, moves };
    }
    if (plies >= 400) return { draw: true, reason: 'move-limit', plies, moves };
    const key = JSON.stringify(pos.board.map((p) => (p ? p.color + p.type : '.'))) + pos.side;
    history.set(key, (history.get(key) ?? 0) + 1);
    if (history.get(key) >= 3) return { draw: true, reason: 'repetition', plies, moves };

    const engine = pos.side === 'w' ? white : black;
    const legal = legalMoves(pos);
    const uci = await engine.go(fen, moves, `go movetime ${movetime}`);
    if (process.env.MAKRUK_MATCH_DEBUG) {
      console.error(`ply ${plies} ${engine.name} plays ${uci}; legal: ${legal.map(moveToUci).join(' ')}`);
      console.error(`   fen ${fen} moves ${moves.join(' ')}`);
    }
    if (!uci || uci === '0000') {
      return { draw: true, reason: 'no-move', plies, moves, forfeit: engine.name };
    }
    const match = legal.find((m) => moveToUci(m) === uci.slice(0, 4));
    if (!match) {
      return { draw: true, reason: `illegal ${uci}`, plies, moves, forfeit: engine.name };
    }
    pos = applyMove(pos, match[0], match[1]);
    moves.push(uci);
    plies += 1;
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.a || !args.b) {
    console.error('usage: node scripts/makruk-match.mjs --a <cmd> --b <cmd> [--games N] [--movetime MS] [--opening FEN]');
    process.exit(1);
  }
  const openings = args.openings
    ? readFileSync(args.openings, 'utf8').split('\n').filter(Boolean)
    : [args.opening ?? START_FEN];

  const a = new Engine(args.a, 'A');
  const b = new Engine(args.b, 'B');
  await a.init(args.variant);
  await b.init(args.variant);

  const stats = { aWins: 0, bWins: 0, draws: 0, details: [] };
  const llrBoundLo = Math.log(args.beta / (1 - args.alpha));
  const llrBoundHi = Math.log((1 - args.beta) / args.alpha);
  let llr = 0;
  let decision = null;
  for (let g = 0; g < args.games && !decision; g += 1) {
    // Each opening is played twice, once with each colour, to keep the
    // comparison paired regardless of the number of games.
    const fen = openings[Math.floor(g / 2) % openings.length];
    const aIsWhite = g % 2 === 0;
    const result = await playGame(a, b, { fen, movetime: args.movetime, aIsWhite });
    let verdict;
    if (result.winner) {
      const aWon = (result.winner === 'w') === aIsWhite;
      verdict = aWon ? 'A' : 'B';
      if (aWon) stats.aWins += 1;
      else stats.bWins += 1;
    } else {
      stats.draws += 1;
      verdict = result.forfeit ? (result.forfeit === 'A' ? 'B(foul)' : 'A(foul)') : 'draw';
    }
    stats.details.push({ game: g + 1, verdict, reason: result.reason, plies: result.plies });
    if (args.sprt) {
      const x = verdict === 'A' ? 1 : verdict === 'B' ? 0 : 0.5;
      llr += sprtLn(x, args.elo0, args.elo1);
      if (llr >= llrBoundHi) decision = 'accept H1';
      else if (llr <= llrBoundLo) decision = 'accept H0';
    }
    const played = g + 1;
    const scoreNow = (stats.aWins + stats.draws / 2) / played;
    const eloNow = scoreNow > 0 && scoreNow < 1 ? -400 * Math.log10(1 / scoreNow - 1) : NaN;
    console.log(`game ${played}: ${verdict} (${result.reason}, ${result.plies} plies)${args.sprt ? ` llr ${llr.toFixed(2)} elo ${Number.isFinite(eloNow) ? eloNow.toFixed(0) : 'n/a'}` : ''}`);
  }
  if (decision) console.log(`SPRT: ${decision} (bounds ${llrBoundLo.toFixed(2)}..${llrBoundHi.toFixed(2)}, llr ${llr.toFixed(2)})`);

  a.close();
  b.close();

  const n = stats.aWins + stats.bWins + stats.draws;
  const scoreA = (stats.aWins + stats.draws / 2) / n;
  const elo = scoreA > 0 && scoreA < 1 ? -400 * Math.log10(1 / scoreA - 1) : NaN;
  console.log(`\nA ${stats.aWins} - ${stats.draws} draws - ${stats.bWins} B  (${n} games)`);
  console.log(`A score ${(scoreA * 100).toFixed(1)}%  elo diff ${Number.isFinite(elo) ? elo.toFixed(0) : 'n/a'} (A relative to B)`);
}

await main();
