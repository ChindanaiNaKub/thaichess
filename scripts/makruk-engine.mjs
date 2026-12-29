#!/usr/bin/env node
// Thin wrapper around the Blood Makruk engine for training workflows.
//
//   node scripts/makruk-engine.mjs selfplay <games> <movetimeMs> <out>
//   node scripts/makruk-engine.mjs tune <dataFile> [epochs] [learningRate]
//   node scripts/makruk-engine.mjs perft <depth>
//
// The binary is read from MAKRUK_ENGINE_BINARY (default bin/makruk-engine).

import { spawnSync } from 'node:child_process';
import path from 'node:path';

const binary = process.env.MAKRUK_ENGINE_BINARY ?? path.resolve('bin/makruk-engine');
const [command, ...rest] = process.argv.slice(2);

const args = {
  selfplay: () => ['--selfplay', rest[0] ?? '100', rest[1] ?? '40', rest[2] ?? 'data/selfplay.txt'],
  tune: () => ['--tune', rest[0] ?? 'data/selfplay.txt', rest[1] ?? '6', rest[2] ?? '20'],
  perft: () => ['--perft', 'startpos', rest[0] ?? '5'],
};

if (!args[command]) {
  console.error('usage: node scripts/makruk-engine.mjs <selfplay|tune|perft> [args...]');
  process.exit(1);
}

const result = spawnSync(binary, args[command](), { stdio: 'inherit' });
if (result.error) {
  console.error(`cannot run ${binary}: ${result.error.message}`);
  console.error('build it first with: npm run engine:build');
  process.exit(1);
}
process.exit(result.status ?? 0);
