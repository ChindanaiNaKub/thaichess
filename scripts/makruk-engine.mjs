#!/usr/bin/env node
// Thin wrapper around the Blood Makruk engine for training workflows.
//
//   node scripts/makruk-engine.mjs selfplay <games> <movetimeMs|0> <out> [threads] [depth] [blunder] [seed] [net]
//   node scripts/makruk-engine.mjs train-nnue <dataFile> [epochs] [lr] [out.nnue] [wdl] [quiet] [shuffle] [seed]
//   node scripts/makruk-engine.mjs tune-pst <dataFile> [epochs] [lr] [out.txt]
//   node scripts/makruk-engine.mjs embed-pst <weights.txt>
//   node scripts/makruk-engine.mjs perft <depth>
//
// The binary is read from MAKRUK_ENGINE_BINARY (default bin/makruk-engine).

import { spawnSync } from 'node:child_process';
import path from 'node:path';

const binary = process.env.MAKRUK_ENGINE_BINARY ?? path.resolve('bin/makruk-engine');
const [command, ...rest] = process.argv.slice(2);

const args = {
  selfplay: () => {
    const out = ['--selfplay', rest[0] ?? '100', rest[1] ?? '0', rest[2] ?? 'data/selfplay.txt'];
    for (let i = 3; i < 8; i += 1) {
      if (rest[i] !== undefined) out.push(rest[i]);
    }
    return out;
  },
  'train-nnue': () => ['--train-nnue', rest[0] ?? 'data/selfplay.txt', rest[1] ?? '24', rest[2] ?? '0.001', rest[3] ?? 'data/makruk.nnue', ...rest.slice(4)],
  'tune-pst': () => ['--tune', rest[0] ?? 'data/selfplay.txt', rest[1] ?? '16', rest[2] ?? '0.1', rest[3] ?? 'data/pst.txt'],
  'embed-pst': () => null,
  perft: () => ['--perft', 'startpos', rest[0] ?? '5'],
};

if (command === 'embed-pst') {
  const result = spawnSync(process.execPath, ['scripts/makruk-embed-weights.mjs', ...rest], { stdio: 'inherit' });
  process.exit(result.status ?? 0);
}

if (!args[command]) {
  console.error('usage: node scripts/makruk-engine.mjs <selfplay|train-nnue|tune-pst|embed-pst|perft> [args...]');
  process.exit(1);
}

const result = spawnSync(binary, args[command](), { stdio: 'inherit' });
if (result.error) {
  console.error(`cannot run ${binary}: ${result.error.message}`);
  console.error('build it first with: npm run engine:build');
  process.exit(1);
}
process.exit(result.status ?? 0);
