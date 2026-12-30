#!/usr/bin/env node
// Label a `fen|score|wdl` Makruk corpus with Fairy-Stockfish's static evaluation.
//
// Usage:
//   FSF_BINARY=/path/to/fairy-stockfish node scripts/makruk-fsf-label.mjs <in> <out> [shardIndex] [shardCount]
//
// Each input row keeps its FEN and WDL; the score is replaced with FSF's final
// static evaluation converted to centipawns from the side to move's perspective.
// Run several shards in parallel (shardIndex 0..n-1) to use more cores.

import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const [inPath, outPath, shardArg, countArg] = process.argv.slice(2);
if (!inPath || !outPath) {
  console.error('usage: node scripts/makruk-fsf-label.mjs <in> <out> [shardIndex] [shardCount]');
  process.exit(1);
}
const shard = Number(shardArg ?? 0);
const count = Number(countArg ?? 1);
const binary = process.env.FSF_BINARY ?? 'fairy-stockfish';

const lines = readFileSync(inPath, 'utf8').split('\n');
const engine = spawn(binary, []);
let buf = '';
const queue = [];
let waiter = null;
engine.stdout.on('data', (data) => {
  buf += data;
  let idx;
  while ((idx = buf.indexOf('\n')) >= 0) {
    const line = buf.slice(0, idx);
    buf = buf.slice(idx + 1);
    if (waiter) {
      const w = waiter;
      waiter = null;
      w(line);
    } else {
      queue.push(line);
    }
  }
});
const send = (s) => engine.stdin.write(`${s}\n`);
const nextLine = () => (queue.length ? Promise.resolve(queue.shift()) : new Promise((res) => { waiter = res; }));
const waitFor = async (pred) => {
  for (;;) {
    const line = await nextLine();
    if (pred(line)) return line;
  }
};

send('uci');
await waitFor((l) => l.startsWith('uciok'));
send('setoption name UCI_Variant value makruk');
send('isready');
await waitFor((l) => l === 'readyok');

const out = [];
for (let i = shard; i < lines.length; i += count) {
  const row = lines[i];
  if (!row || row.length < 10) continue;
  const parts = row.split('|');
  if (parts.length < 3) continue;
  const fen = parts[0];
  const side = fen.split(' ')[1];
  send(`position fen ${fen}`);
  send('eval');
  const ev = await waitFor((l) => l.startsWith('Final evaluation'));
  const m = ev.match(/([+-]?\d+\.\d+)/);
  if (!m) continue;
  const cpWhite = Math.round(parseFloat(m[1]) * 100);
  const cpStm = side === 'w' ? cpWhite : -cpWhite;
  out.push(`${fen}|${cpStm}|${parts[2]}`);
}
writeFileSync(outPath, `${out.join('\n')}\n`);
send('quit');
process.exit(0);
