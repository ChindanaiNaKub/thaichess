#!/usr/bin/env node
// Implementation behind .auto/checks.sh and .auto/measure*.sh.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import {
  BEST, DATASETS, Refusal, StageError, TRAIN_PARAMS, WORK, abs, cmdOf, decide, echo, engine, exists, findBlood,
  freeze, git, head, installSignalHandlers, killAll, loadConfig, lock, mkdir, readBest, readJson, rm, sha256,
  sourceId, sprtFor, stage, tail, verifyBest, writeJson,
} from './lib.mjs';

const PERFT = [23, 529, 12012, 273026, 6223994];
const MATCH = 'scripts/makruk-match.mjs';
const cand = engine(WORK);

// ---------------------------------------------------------------- matches

export function parseMatch(out) {
  const total = out.match(/^A (\d+) - (\d+) draws - (\d+) B\s+\((\d+) games\)/m);
  if (!total) return null;
  const [wins, draws, losses, games] = total.slice(1).map(Number);
  const sprt = out.match(/^SPRT: accept (H[01]) \(bounds \S+, llr (-?[\d.]+)\)/m);
  const last = [...out.matchAll(/ llr (-?[\d.]+) elo/g)].at(-1);
  const use = (side) => {
    const u = out.match(new RegExp(`^usage ${side}: (\\d+) ms over (\\d+) moves`, 'm'));
    return u && Number(u[2]) > 0 ? Number(u[1]) / Number(u[2]) : 0;
  };
  return {
    wins, draws, losses, games,
    decision: sprt?.[1] ?? null,
    llr: Number(sprt?.[2] ?? last?.[1] ?? 0),
    forfeitsA: (out.match(/^game \d+: B\(foul\)/gm) ?? []).length,
    forfeitsB: (out.match(/^game \d+: A\(foul\)/gm) ?? []).length,
    msA: use('A'),
    msB: use('B'),
  };
}

export function eloOf({ wins, draws, games }) {
  // Clamp to half a game so a clean sweep still yields a finite number.
  const score = Math.min(Math.max((wins + draws / 2) / games, 0.5 / games), 1 - 0.5 / games);
  return Math.round(-4000 * Math.log10(1 / score - 1)) / 10 || 0;
}

async function play(run, cfg, a, b, { games, movetime, nodes, sprt, log }) {
  const args = [MATCH, '--a', cmdOf(a), '--b', cmdOf(b), '--book', 'fixed', '--games', String(games),
    '--concurrency', String(cfg.match.concurrency), '--variant', '', '--usage'];
  if (nodes) args.push('--nodes', String(nodes));
  else args.push('--movetime', String(movetime));
  if (cfg.match.moveTimeoutMs) args.push('--timeout', String(cfg.match.moveTimeoutMs));
  if (sprt) args.push('--sprt', '--elo0', String(sprt.elo0), '--elo1', String(sprt.elo1), '--alpha', String(sprt.alpha), '--beta', String(sprt.beta));
  mkdir('.auto/runs');
  const logFile = `.auto/runs/${new Date().toISOString().replace(/[:.]/g, '-')}-${log}.log`;
  console.log(`match log: ${logFile}`);
  let n = 0;
  const r = await run(process.execPath, args, {
    logFile,
    onLine: (line) => {
      if (!line.startsWith('game ')) return;
      n += 1;
      if (n % 100 === 0 || line.includes('(foul)')) echo(line);
    },
  });
  echo(tail(r.out, 5));
  const res = parseMatch(r.out);
  if (!res || res.games === 0) run.fail(`no match result in ${logFile}`);
  res.logFile = logFile;
  return res;
}

async function sprtMatch(cfg, name, sprt, { movetime, nodes }) {
  return stage(cfg, name, async (run) => {
    const res = await play(run, cfg, cand, engine(BEST), { games: sprt.maxGames, movetime, nodes, sprt, log: name });
    if (res.forfeitsB > 0) run.fail(`baseline forfeited ${res.forfeitsB} game(s); see ${res.logFile}`);
    const limit = Math.max(movetime, res.msB) * cfg.match.maxTimeRatio + cfg.match.timeSlackMs;
    return {
      elo: eloOf(res), llr: res.llr, games: res.games, wins: res.wins, draws: res.draws, losses: res.losses,
      sprt_h1: res.decision === 'H1' ? 1 : 0, sprt_h0: res.decision === 'H0' ? 1 : 0,
      forfeits: res.forfeitsA, over_budget: !nodes && res.msA > limit ? 1 : 0,
    };
  });
}

// ---------------------------------------------------------------- checks

async function build(cfg) {
  await stage(cfg, 'build', async (run) => {
    mkdir(WORK);
    rm(cand.bin);
    const r = await run(findBlood(cfg), ['build', 'makruk.main', '-o', abs(cand.bin), ...cfg.build.flags], { cwd: abs('blood') });
    echo(tail(r.out, 5));
    if (!exists(cand.bin)) run.fail('compiler produced no binary');
  });
}

async function expect(cfg, name, args, re) {
  await stage(cfg, name, async (run) => {
    const r = await run(abs(cand.bin), args.map(String), { allowFail: true });
    echo(tail(r.out, 5));
    if (r.code !== 0 || !re.test(r.out)) run.fail(`expected ${re.source}, got exit ${r.code}: ${tail(r.out, 1) || r.error || 'no output'}`);
  });
}

async function checks(cfg, opponent) {
  const c = cfg.checks;
  await stage(cfg, 'perft', async (run) => {
    for (const [i, want] of PERFT.entries()) {
      const r = await run(abs(cand.bin), ['--perft', 'startpos', String(i + 1)]);
      const got = Number(r.out.match(/nodes=(\d+)/)?.[1]);
      if (got !== want) run.fail(`perft ${i + 1} = ${got}, expected ${want}`);
      console.log(`perft ${i + 1} = ${got} ok`);
    }
  });
  await expect(cfg, 'selftest-see', ['--selftest-see', c.seeSeed, c.seePositions], /^see mismatches=0$/m);
  await expect(cfg, 'selftest-nnue', ['--selftest-nnue', abs(cand.net), c.nnueSeed, c.nnuePlies], /^nnue mismatches=0\b/m);
  await stage(cfg, 'uci-check', async (run) => {
    const r = await run(process.execPath, ['scripts/makruk-uci-check.mjs', abs(cand.bin), '--net', abs(cand.net)]);
    echo(tail(r.out, 3));
  });
  await stage(cfg, 'smoke', async (run) => {
    const res = await play(run, cfg, cand, opponent, { games: c.smokeGames, movetime: c.smokeMovetimeMs, log: 'smoke' });
    if (res.forfeitsA + res.forfeitsB > 0) run.fail(`${res.forfeitsA + res.forfeitsB} forfeit(s) in smoke games; see ${res.logFile}`);
    if (res.games < c.smokeGames) run.fail(`only ${res.games} of ${c.smokeGames} smoke games finished`);
  });
}

// ---------------------------------------------------------------- bench

function benchOnce(e, fens, depth, seconds) {
  return new Promise((resolve, reject) => {
    const child = spawn(abs(e.bin), ['--net', abs(e.net)], { stdio: ['pipe', 'pipe', 'ignore'] });
    const kill = () => child.kill('SIGKILL');
    process.once('exit', kill);
    let buf = '';
    let info = null;
    let i = 0;
    let nodes = 0;
    let t0 = 0;
    const sig = [];
    const timer = setTimeout(() => end(new Error('bench timed out')), Math.max(1, seconds) * 1000);
    let finished = false;
    function end(err, value) {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      process.off('exit', kill);
      kill();
      if (err) reject(err); else resolve(value);
    }
    const next = () => child.stdin.write(`position fen ${fens[i]}\ngo depth ${depth}\n`);
    child.on('error', end);
    child.stdin.on('error', end);
    child.on('close', () => end(new Error('engine exited during bench')));
    child.stdout.on('data', (d) => {
      buf += d;
      let k;
      while ((k = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, k).trim();
        buf = buf.slice(k + 1);
        if (line === 'readyok') {
          t0 = performance.now();
          next();
        } else if (line.startsWith('info depth')) info = line;
        else if (line.startsWith('bestmove')) {
          const m = info?.match(/^info depth (\d+) score (\w+ -?\d+) nodes (\d+)/);
          if (!m) return end(new Error(`unreadable bench output: ${info}`));
          nodes += Number(m[3]);
          sig.push(`${m[1]}|${m[2]}|${m[3]}|${line}|${info.split(' pv ')[1] ?? ''}`);
          info = null;
          i += 1;
          if (i < fens.length) next();
          else {
            const secs = (performance.now() - t0) / 1000;
            return end(null, { nodes, nps: nodes / secs, sig: createHash('sha256').update(sig.join('\n')).digest('hex').slice(0, 16) });
          }
        }
      }
    });
    child.stdin.write('setoption name Hash value 64\nucinewgame\nisready\n');
  });
}

const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
};

function benchFens(n) {
  const book = fs.readFileSync(abs('scripts/makruk-book.epd'), 'utf8').split('\n').filter(Boolean);
  return Array.from({ length: n }, (_, i) => book[Math.floor((i * book.length) / n)]);
}

async function bench(cfg, engines) {
  const { positions, depth, warmup, runs } = cfg.speed;
  const fens = benchFens(positions);
  const once = (run, e) => benchOnce(e, fens, depth, run.left()).catch((err) => run.fail(err.message));
  await stage(cfg, 'bench-warmup', async (run) => {
    for (let i = 0; i < warmup; i += 1) for (const e of engines) await once(run, e);
  });
  return stage(cfg, 'bench', async (run) => {
    const samples = engines.map(() => []);
    for (let i = 0; i < runs; i += 1) {
      // Alternate the order so drift affects both engines equally.
      const order = engines.map((_, j) => j);
      if (i % 2) order.reverse();
      for (const j of order) samples[j].push(await once(run, engines[j]));
    }
    return samples.map((s, j) => {
      if (s.some((x) => x.sig !== s[0].sig)) run.fail(`${engines[j].bin} bench is not deterministic`);
      if (!(s[0].nodes > 0)) run.fail('bench reported no nodes');
      const res = { nodes: s[0].nodes, sig: s[0].sig, nps: Math.round(median(s.map((x) => x.nps))) };
      console.log(`bench ${engines[j].bin}: nodes=${res.nodes} median nps=${res.nps} (${runs} runs) sig=${res.sig}`);
      return res;
    });
  });
}

// ---------------------------------------------------------------- training

export function validateParams(p) {
  const known = ['dataset', 'lr', 'epochs', 'wdlBlend', 'quietOnly', 'shuffle', 'splitSeed'];
  const bad = (msg) => { throw new Refusal(`${TRAIN_PARAMS}: ${msg}`); };
  for (const k of Object.keys(p)) if (!known.includes(k)) bad(`unknown key '${k}'`);
  if (typeof p.dataset !== 'string' || !/^[\w.-]+$/.test(p.dataset)) bad('dataset must be a version name');
  if (!(typeof p.lr === 'number' && p.lr > 0 && p.lr < 1)) bad('lr must be between 0 and 1');
  if (!(Number.isInteger(p.epochs) && p.epochs >= 1)) bad('epochs must be a positive integer');
  if (!(typeof p.wdlBlend === 'number' && p.wdlBlend >= 0 && p.wdlBlend <= 1)) bad('wdlBlend must be in 0..1');
  if (typeof p.quietOnly !== 'boolean' || typeof p.shuffle !== 'boolean') bad('quietOnly and shuffle must be booleans');
  if (!(Number.isInteger(p.splitSeed) && p.splitSeed >= 0)) bad('splitSeed must be a non-negative integer');
  return p;
}

export function datasetFor(version) {
  const entry = readJson(DATASETS)[version];
  if (!entry) throw new Refusal(`dataset '${version}' is not registered in ${DATASETS}; see docs/autoresearch.md`);
  const file = `.auto/data/${version}.txt`;
  if (!exists(file)) throw new Refusal(`dataset file ${file} is missing`);
  return { ...entry, file };
}

async function train(cfg) {
  const p = validateParams(readJson(TRAIN_PARAMS));
  const ds = datasetFor(p.dataset);
  await stage(cfg, 'dataset', async (run) => {
    if (await sha256(ds.file) !== ds.sha256) run.fail(`${ds.file} does not match the sha256 registered for '${p.dataset}'`);
  });
  return stage(cfg, 'train', async (run) => {
    rm(cand.net);
    const lr = p.lr.toFixed(10).replace(/0+$/, '');
    const r = await run(abs(cand.bin), ['--train-nnue', abs(ds.file), String(p.epochs), lr, abs(cand.net),
      String(p.wdlBlend), p.quietOnly ? '1' : '0', p.shuffle ? '1' : '0', String(p.splitSeed)]);
    echo(tail(r.out, 5));
    if (!exists(cand.net)) run.fail('trainer wrote no network');
    const num = (k) => Number(r.out.match(new RegExp(`\\b${k}=(-?[\\d.]+)`))?.[1]);
    if (!(num('samples') > 0)) run.fail('trainer loaded no samples');
    return { train_samples: num('samples'), train_loss: num('train_loss'), val_loss: num('val_loss') };
  });
}

// ---------------------------------------------------------------- entry points

async function prepare(cfg, track, opponent) {
  rm(WORK);
  mkdir(WORK);
  await build(cfg);
  let extra = {};
  if (track === 'train') extra = await train(cfg);
  else fs.copyFileSync(abs(engine(BEST).net), abs(cand.net));
  await checks(cfg, opponent);
  writeJson(`${WORK}/prepared.json`, { track, extra });
  console.log('CHECKS PASS');
}

async function measure(cfg, track) {
  const { extra } = readJson(`${WORK}/prepared.json`);
  const limits = { movetime: cfg.match.movetimeMs, nodes: cfg.match.nodes };
  if (track !== 'speed') return { ...(await sprtMatch(cfg, 'sprt', sprtFor(cfg, track), limits)), ...extra };
  const [base, now] = await bench(cfg, [engine(BEST), cand]);
  const gain = ((now.nps - base.nps) / base.nps) * 100;
  const same = base.sig === now.sig;
  const m = { nps: now.nps, bench_nodes: now.nodes, base_nps: base.nps, base_bench_nodes: base.nodes, nps_gain_pct: Math.round(gain * 100) / 100, bench_same: same ? 1 : 0 };
  if (!same && gain >= cfg.speed.minGainPercent) {
    const nr = { ...cfg.sprt, ...cfg.speed.nonRegression };
    // Always timed: fixed nodes would hide the speed gain being tested.
    Object.assign(m, await sprtMatch(cfg, 'nonregression', nr, { movetime: nr.movetimeMs, nodes: null }));
  }
  return m;
}

// Native pi-autoresearch commits kept code itself, so adopt a newer HEAD here.
async function syncNative() {
  const meta = await verifyBest();
  if (sourceId() === meta.sourceId) return meta;
  const pending = exists('.auto/runs/pending.json') ? readJson('.auto/runs/pending.json') : null;
  if (!pending || pending.sourceId !== sourceId() || !exists(pending.bin)) {
    throw new Refusal('committed engine source differs from .auto/best; re-run baseline.sh --force');
  }
  const next = await freeze(pending, { ...meta, commit: head(), sourceId: pending.sourceId, keeps: meta.keeps + 1, cumulativeElo: meta.cumulativeElo + pending.elo });
  console.log(`promoted previously kept candidate (${next.keeps} keeps)`);
  return next;
}

async function main() {
  const [cmd, arg] = process.argv.slice(2);
  const cfg = loadConfig();
  const inner = process.env.AUTORESEARCH_INNER === '1';
  const track = process.env.AUTORESEARCH_TRACK || arg || 'strength';
  installSignalHandlers();

  if (cmd === 'baseline') {
    rm(WORK);
    mkdir(WORK);
    fs.copyFileSync(arg, abs(cand.net));
    await build(cfg);
    await checks(cfg, cand);
    const [b] = await bench(cfg, [cand]);
    writeJson(`${WORK}/prepared.json`, { bench: b });
    return;
  }
  if (cmd === 'checks') {
    readBest();
    const prior = !inner && exists(`${WORK}/prepared.json`) ? readJson(`${WORK}/prepared.json`) : {};
    if (prior.failed) {
      rm(`${WORK}/prepared.json`);
      console.log(`CHECKS FAIL ${prior.failed}`);
      process.exit(1);
    }
    if (prior.native) {
      rm(`${WORK}/prepared.json`);
      console.log('CHECKS PASS (already run before measurement)');
      return;
    }
    await prepare(cfg, track, engine(BEST));
    return;
  }
  if (cmd !== 'measure') throw new Refusal(`unknown command ${cmd}`);

  let meta = readBest();
  if (!inner) {
    lock();
    meta = await syncNative();
    try {
      await prepare(cfg, track, engine(BEST));
    } catch (err) {
      if (!(err instanceof StageError)) throw err;
      // Let pi's own checks.sh pass record this as checks_failed.
      console.log(`CHECKS FAIL ${err.message}`);
      writeJson(`${WORK}/prepared.json`, { failed: err.message });
      console.log(`METRIC progress=${meta.keeps}`);
      console.log('VERDICT checks_failed');
      return;
    }
    writeJson(`${WORK}/prepared.json`, { ...readJson(`${WORK}/prepared.json`), native: true });
  }
  const m = await measure(cfg, track);
  const d = decide(track, m, cfg);
  if (!inner) {
    m.progress = meta.keeps + (d.verdict === 'keep' ? 1 : 0);
    rm('.auto/runs/pending.json');
    if (d.verdict === 'keep') {
      const dir = '.auto/runs/pending';
      mkdir(dir);
      fs.copyFileSync(abs(cand.bin), abs(`${dir}/makruk`));
      fs.chmodSync(abs(`${dir}/makruk`), 0o755);
      fs.copyFileSync(abs(cand.net), abs(`${dir}/makruk.nnue`));
      const env = { GIT_INDEX_FILE: abs(`${WORK}/index`) };
      git(['read-tree', 'HEAD'], { env });
      git(['add', '-A', '--', 'blood/makruk-core/src', 'blood/makruk-engine/src', TRAIN_PARAMS], { env });
      const tree = git(['write-tree'], { env }).trim();
      writeJson('.auto/runs/pending.json', { ...engine(dir), sourceId: sourceId(tree), elo: m.elo ?? 0 });
    }
  }
  for (const [k, v] of Object.entries(m)) if (Number.isFinite(v)) console.log(`METRIC ${k}=${v}`);
  console.log(`VERDICT ${d.verdict} ${d.reason}`);
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(new URL(import.meta.url))) {
  main().catch((err) => {
    killAll();
    const label = process.argv[2] === 'measure' ? 'ERROR' : 'CHECKS FAIL';
    console.log(`${label} ${String(err.message).replace(/\n/g, ' ')}`);
    if (!(err instanceof StageError) && !(err instanceof Refusal)) console.error(err.stack);
    process.exit(1);
  });
}
