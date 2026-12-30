#!/usr/bin/env node
// Freeze the committed engine and a net as .auto/best and record the original baseline.
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import {
  BEST, DATASETS, LOG, ORIGINAL, Refusal, WORK, abs, appendLog, commit, dirtyFiles, engine, exec, exists,
  findBlood, freeze, head, installSignalHandlers, killAll, loadConfig, lock, mkdir, readJson, readLog,
  requireBranch, rm, sha256, sourceId, writeJson,
} from './lib.mjs';

const USAGE = `usage: scripts/autoresearch/baseline.sh [--net <file.nnue>] [--force] [--reset-original]
       scripts/autoresearch/baseline.sh --add-dataset <version> --from <file> [--about "<how it was made>"]`;

async function addDataset(version, from, about) {
  if (!/^[\w.-]+$/.test(version) || !from) throw new Refusal(USAGE);
  const all = readJson(DATASETS);
  if (all[version]) throw new Refusal(`dataset '${version}' already exists; register a new version`);
  if (!fs.existsSync(from)) throw new Refusal(`${from} not found`);
  mkdir('.auto/data');
  const dest = `.auto/data/${version}.txt`;
  fs.copyFileSync(from, abs(dest));
  fs.chmodSync(abs(dest), 0o444);
  let rows = 0;
  for await (const chunk of fs.createReadStream(abs(dest))) for (const b of chunk) if (b === 10) rows += 1;
  all[version] = { sha256: await sha256(dest), rows, bytes: fs.statSync(abs(dest)).size, about: about ?? '', registeredAt: new Date().toISOString() };
  writeJson(DATASETS, all);
  commit([DATASETS], `chore(autoresearch): register dataset ${version}`);
  console.log(`registered dataset ${version}: ${rows} rows, sha256 ${all[version].sha256}`);
}

async function main() {
  let o;
  try {
    ({ values: o } = parseArgs({ options: {
      net: { type: 'string' }, force: { type: 'boolean' }, 'reset-original': { type: 'boolean' },
      'add-dataset': { type: 'string' }, from: { type: 'string' }, about: { type: 'string' }, help: { type: 'boolean', short: 'h' },
    } }));
  } catch (err) { throw new Refusal(`${err.message}\n${USAGE}`); }
  if (o.help) return console.log(USAGE);
  const cfg = loadConfig();
  requireBranch(cfg);
  lock();
  const dirty = dirtyFiles();
  if (dirty.length) throw new Refusal(`working tree must be clean:\n  ${dirty.map((d) => d.file).join('\n  ')}`);
  if (o['add-dataset']) return addDataset(o['add-dataset'], o.from && path.resolve(o.from), o.about);

  if (exists(`${BEST}/meta.json`) && !o.force) throw new Refusal('.auto/best already exists; pass --force to replace it');
  findBlood(cfg);
  const candidates = o.net ? [path.resolve(o.net)] : [process.env.MAKRUK_NET, `${BEST}/makruk.nnue`, 'blood/makruk-engine/net/makruk.nnue', 'net/makruk.nnue'].filter(Boolean).map(abs);
  const net = candidates.find((f) => fs.existsSync(f));
  if (!net) throw new Refusal('no network found; pass --net <file.nnue>');
  installSignalHandlers((sig) => { console.log(`interrupted by ${sig}`); process.exit(130); });
  const r = await exec(process.execPath, ['scripts/autoresearch/pipeline.mjs', 'baseline', net], {
    timeout: 86400, env: { AUTORESEARCH_INNER: '1' }, onLine: (l) => console.log(l),
  });
  if (r.code !== 0) throw new Refusal('baseline checks failed; nothing was frozen');
  const { bench } = readJson(`${WORK}/prepared.json`);

  const sha = head();
  const now = new Date().toISOString();
  const prev = exists(`${BEST}/meta.json`) ? readJson(`${BEST}/meta.json`) : null;
  const fresh = o['reset-original'] || !exists(`${ORIGINAL}/meta.json`);
  const state = { commit: sha, sourceId: sourceId(sha), updatedAt: now, bench };
  let original;
  if (fresh) {
    const o2 = await freeze(engine(WORK), { ...state, id: `${sha.slice(0, 8)}-${Date.now()}` }, ORIGINAL);
    original = { id: o2.id, commit: sha, createdAt: now, netSha256: o2.netSha256, nps: bench.nps, benchNodes: bench.nodes };
  } else {
    const o2 = readJson(`${ORIGINAL}/meta.json`);
    original = { id: o2.id, commit: o2.commit, createdAt: o2.updatedAt, netSha256: o2.netSha256, nps: o2.bench.nps, benchNodes: o2.bench.nodes };
  }
  const carried = fresh ? 0 : (prev?.cumulativeElo ?? readLog().filter((e) => e.baseline?.id === original.id).at(-1)?.cumulativeElo ?? 0);
  const meta = await freeze(engine(WORK), { ...state, original, keeps: fresh ? 0 : (prev?.keeps ?? 0), cumulativeElo: carried });
  rm('.auto/runs/pending.json');
  appendLog({ type: 'baseline', timestamp: Date.now(), iso: now, commit: sha.slice(0, 12), track: 'baseline', note: fresh ? 'original baseline' : 'baseline re-frozen', baseline: original, netSha256: meta.netSha256, metrics: { nps: bench.nps, bench_nodes: bench.nodes }, cumulativeElo: carried });
  commit([LOG], `chore(autoresearch): record ${fresh ? 'original ' : ''}baseline`);
  console.log(`baseline frozen in ${BEST} at ${sha.slice(0, 12)} (nps ${bench.nps}, bench nodes ${bench.nodes}, concurrency ${cfg.match.concurrency})`);
}

main().catch((err) => {
  killAll();
  console.error(err instanceof Refusal ? `REFUSED: ${err.message}` : `HARNESS ERROR: ${err.stack}`);
  process.exit(err instanceof Refusal ? 2 : 3);
});
