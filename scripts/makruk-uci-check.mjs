#!/usr/bin/env node
// Check that `ucinewgame` clears search state: a search after it must visit
// the same number of nodes as the same search in a fresh process.
//
// Usage: node scripts/makruk-uci-check.mjs <engine> [--net <file>]

import { spawnSync } from 'node:child_process';

const [binary, ...engineArgs] = process.argv.slice(2);
if (!binary) {
  console.error('usage: node scripts/makruk-uci-check.mjs <engine> [--net <file>]');
  process.exit(2);
}

const probe = ['position startpos moves c3c4 e6e5', 'go depth 8'];

function run(commands) {
  const input = ['setoption name Hash value 16', ...commands, 'quit', ''].join('\n');
  const res = spawnSync(binary, engineArgs, { input, encoding: 'utf8', timeout: 60000 });
  if (res.error || res.status !== 0) {
    console.error(`engine failed: ${res.error?.message ?? res.stderr}`);
    process.exit(2);
  }
  const infos = [...res.stdout.matchAll(/score (\w+ -?\d+) nodes (\d+).* pv (\S+)/g)];
  const last = infos.at(-1);
  if (!last) {
    console.error(`no search output:\n${res.stdout}`);
    process.exit(2);
  }
  return `score ${last[1]} nodes ${last[2]} best ${last[3]}`;
}

const fresh = run(probe);
const reset = run([...probe, 'position startpos', 'go depth 8', 'ucinewgame', ...probe]);
console.log(`fresh:              ${fresh}`);
console.log(`after ucinewgame:   ${reset}`);
if (fresh !== reset) {
  console.error('FAIL: search state survived ucinewgame');
  process.exit(1);
}
console.log('OK');
