#!/usr/bin/env node
// Summarise .auto/log.jsonl. Usage: node scripts/autoresearch/status.mjs [--last N] [--log FILE]
import { parseArgs } from 'node:util';
import { LOG, readLog } from './lib.mjs';

const { values: o } = parseArgs({ options: { last: { type: 'string', default: '20' }, log: { type: 'string', default: LOG } } });
const entries = readLog(o.log);
if (!entries.length) {
  console.log(`no entries in ${o.log}; start with scripts/autoresearch/baseline.sh --net <file>`);
  process.exit(0);
}

const dur = (s) => {
  if (!Number.isFinite(s)) return '-';
  if (s < 60) return `${s.toFixed(1)}s`;
  if (s < 3600) return `${Math.floor(s / 60)}m${String(Math.round(s % 60)).padStart(2, '0')}s`;
  return `${Math.floor(s / 3600)}h${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}m`;
};
const signed = (n, d = 1) => (Number.isFinite(n) ? `${n > 0 ? '+' : ''}${n.toFixed(d)}` : '-');
const cut = (s, n) => (String(s).length > n ? `${String(s).slice(0, n - 1)}…` : String(s));
const nps = (n) => (Number.isFinite(n) ? `${(n / 1e6).toFixed(2)}M` : '-');
function table(rows) {
  const w = rows[0].map((_, i) => Math.max(...rows.map((r) => String(r[i]).length)));
  const fmt = (r) => r.map((c, i) => String(c).padEnd(w[i])).join('  ').trimEnd();
  console.log([fmt(rows[0]), w.map((n) => '-'.repeat(n)).join('  '), ...rows.slice(1).map(fmt)].join('\n'));
}

const verdict = (e) => e.verdict ?? e.status;
const all = entries.filter((e) => typeof e.run === 'number');
const origin = entries.filter((e) => e.baseline).at(-1)?.baseline;
const runs = origin ? all.filter((e) => !e.baseline || e.baseline.id === origin.id) : all;
const count = (v) => runs.filter((e) => verdict(e) === v).length;
const total = (e) => e.totalSeconds ?? (e.timing ? e.timing.runSeconds + e.timing.checksSeconds : 0);

if (origin) console.log(`Original baseline: ${origin.commit.slice(0, 12)} (${origin.createdAt}), ${nps(origin.nps)} nps, ${origin.benchNodes} bench nodes`);
console.log(`Experiments: ${runs.length}  keep ${count('keep')}  discard ${count('discard')}  checks_failed ${count('checks_failed')}  crash ${count('crash')}  total time ${dur(runs.reduce((s, e) => s + total(e), 0))}`);
const cumulative = runs.filter((e) => Number.isFinite(e.cumulativeElo)).at(-1)?.cumulativeElo ?? 0;
console.log(`Cumulative Elo vs original: ${signed(cumulative)} (sum of kept SPRT estimates)`);

if (runs.length) {
  console.log('\nBy track');
  const tracks = [...new Set(runs.map((e) => e.track ?? 'pi'))];
  table([['track', 'runs', 'keeps', 'avg time'], ...tracks.map((t) => {
    const r = runs.filter((e) => (e.track ?? 'pi') === t);
    return [t, r.length, r.filter((e) => verdict(e) === 'keep').length, dur(r.reduce((s, e) => s + total(e), 0) / r.length)];
  })]);

  console.log('\nRecent experiments');
  table([['#', 'track', 'verdict', 'elo', 'llr', 'games', 'nps', 'gain%', 'time', 'longest', 'idea'], ...runs.slice(-Number(o.last)).map((e) => {
    const m = e.metrics ?? {};
    return [e.run, e.track ?? 'pi', verdict(e), signed(m.elo), m.llr ?? '-', m.games ?? '-', nps(m.nps), signed(m.nps_gain_pct, 2), dur(total(e)), e.longestStage ?? e.timing?.longest?.name ?? '-', cut(e.note ?? e.description ?? '', 50)];
  })]);
}

const series = entries.filter((e) => (!origin || e.baseline?.id === origin.id) && Number.isFinite(e.metrics?.nps) && (e.type === 'baseline' || verdict(e) === 'keep'));
if (series.length) {
  console.log('\nnps of the kept engine over time');
  const first = series[0].metrics.nps;
  table([['when', 'run', 'nps', 'vs first', 'bench nodes'], ...series.map((e) => [
    (e.iso ?? '').slice(0, 16).replace('T', ' '), e.run ?? 'base', nps(e.metrics.nps), `${signed(((e.metrics.nps - first) / first) * 100)}%`, e.metrics.bench_nodes ?? '-'])]);
}

const stages = new Map();
for (const e of runs) {
  for (const [name, s] of Object.entries(e.durations ?? {})) {
    const a = stages.get(name) ?? { total: 0, n: 0, max: 0 };
    stages.set(name, { total: a.total + s, n: a.n + 1, max: Math.max(a.max, s) });
  }
}
if (stages.size) {
  console.log('\nSlowest stages');
  const sum = [...stages.values()].reduce((s, a) => s + a.total, 0) || 1;
  table([['stage', 'total', 'share', 'avg', 'max'], ...[...stages].sort((a, b) => b[1].total - a[1].total).slice(0, 6)
    .map(([name, a]) => [name, dur(a.total), `${((a.total / sum) * 100).toFixed(0)}%`, dur(a.total / a.n), dur(a.max)])]);
}
