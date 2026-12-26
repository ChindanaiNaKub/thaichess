import { spawnSync } from 'node:child_process';
import path from 'node:path';

const repoRoot = path.resolve(import.meta.dirname, '..');

const workspace = process.argv[2];
if (workspace !== 'client' && workspace !== 'server') {
  console.error('Usage: node scripts/run-affected-tests.mjs <client|server>');
  process.exit(2);
}

const baseRef = process.env.BASE_REF;
const cwd = path.join(repoRoot, workspace);
const vitestArgs = workspace === 'server' ? ['vitest', 'run', '--config', 'vitest.config.ts'] : ['vitest', 'run'];

function run(extra) {
  return spawnSync('npx', [...vitestArgs, ...extra], { cwd, encoding: 'utf8', env: process.env });
}

function report(result) {
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
}

function hasVerifiedBase() {
  if (!baseRef) return false;
  const check = spawnSync('git', ['rev-parse', '--verify', baseRef], { cwd: repoRoot, stdio: 'ignore' });
  return check.status === 0;
}

if (!hasVerifiedBase()) {
  if (baseRef) console.log(`Base ref ${baseRef} is unavailable; running the full suite.`);
  const result = run([]);
  report(result);
  process.exit(result.status ?? 1);
}

const affected = run(['--changed', baseRef]);
report(affected);
const output = `${affected.stdout ?? ''}\n${affected.stderr ?? ''}`;
const noTests = /No test files found|Test Files\s+0\b/.test(output);
if (noTests) {
  console.log('Affected test selection matched no tests; running the full suite.');
  const full = run([]);
  report(full);
  process.exit(full.status ?? 1);
}
process.exit(affected.status ?? 1);
