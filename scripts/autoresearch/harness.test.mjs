// Run with: node --test scripts/autoresearch/harness.test.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { abs, decide, inScope } from './lib.mjs';
import { eloOf, parseMatch, validateParams } from './pipeline.mjs';

const cfg = JSON.parse(fs.readFileSync(abs('.auto/config.json'), 'utf8')).makruk;
const v = (track, m, opts) => decide(track, m, cfg, opts).verdict;
const sprt = (over) => ({ elo: 10, llr: 3.1, games: 800, sprt_h1: 1, sprt_h0: 0, forfeits: 0, ...over });
const speed = (over) => ({ nps: 1050, base_nps: 1000, bench_nodes: 100, bench_same: 1, ...over });

test('strength keeps only on H1', () => {
  assert.equal(v('strength', sprt()), 'keep');
  assert.equal(v('train', sprt()), 'keep');
  assert.equal(v('strength', sprt({ sprt_h1: 0, llr: 2.5, games: 4000 })), 'discard');
  assert.equal(v('strength', sprt({ sprt_h1: 0, sprt_h0: 1, llr: -3 })), 'discard');
  assert.equal(v('strength', sprt({ llr: 1 })), 'discard');
  assert.equal(v('strength', sprt({ forfeits: 1 })), 'discard');
  assert.equal(v('strength', sprt({ over_budget: 1 })), 'discard');
  assert.equal(v('strength', { elo: 5 }), 'crash');
});

test('speed rules', () => {
  assert.equal(v('speed', speed()), 'keep');
  assert.equal(v('speed', speed({ nps: 1010 })), 'discard');
  assert.equal(v('speed', speed({ bench_same: 0 })), 'discard');
  assert.equal(v('speed', speed({ bench_same: 0, ...sprt() })), 'keep');
  assert.equal(v('speed', speed({ bench_same: 0, ...sprt({ sprt_h1: 0, llr: 0.4, games: 4000 }) })), 'keep');
  assert.equal(v('speed', speed({ bench_same: 0, ...sprt({ sprt_h1: 0, llr: -0.4, games: 4000 }) })), 'discard');
});

test('keep on tie needs an identical bench', () => {
  const tie = { keepOnTie: true };
  assert.equal(v('speed', speed({ nps: 995 }), tie), 'keep');
  assert.equal(v('speed', speed({ nps: 950 }), tie), 'discard');
  assert.equal(v('speed', speed({ nps: 1000, bench_same: 0 }), tie), 'discard');
});

test('scope', () => {
  assert.ok(inScope('blood/makruk-core/src/search.blood'));
  assert.ok(inScope('blood/train-params.json'));
  for (const f of ['client/a.ts', '.auto/config.json', 'scripts/makruk-match.mjs', 'scripts/makruk-book.epd', 'blood/workspace.blood']) assert.ok(!inScope(f));
});

test('match parsing', () => {
  const r = parseMatch('game 1: B(foul) (crash, 3 plies) llr 1.00 elo n/a\nSPRT: accept H1 (bounds -2.94..2.94, llr 3.20)\nusage A: 600 ms over 10 moves\n\nA 8 - 1 draws - 1 B  (10 games)\n');
  assert.deepEqual([r.decision, r.llr, r.games, r.forfeitsA, r.msA], ['H1', 3.2, 10, 1, 60]);
  assert.ok(Number.isFinite(eloOf({ wins: 4, draws: 0, games: 4 })));
  assert.equal(eloOf({ wins: 1, draws: 2, games: 4 }), 0);
});

test('train params', () => {
  const p = JSON.parse(fs.readFileSync(abs('blood/train-params.json'), 'utf8'));
  validateParams(p);
  assert.throws(() => validateParams({ ...p, dataset: '../x' }));
  assert.throws(() => validateParams({ ...p, extra: 1 }));
});
