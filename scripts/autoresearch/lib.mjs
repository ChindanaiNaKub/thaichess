// Shared helpers for the Makruk autoresearch harness.
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const LOG = '.auto/log.jsonl';
export const LEARNINGS = '.auto/learnings.md';
export const DATASETS = '.auto/datasets.json';
export const TRAIN_PARAMS = 'blood/train-params.json';
export const SOURCE_DIRS = ['blood/makruk-core/src/', 'blood/makruk-engine/src/'];
export const BEST = '.auto/best';
export const ORIGINAL = '.auto/original';
export const WORK = '.auto/work';
export const TRACKS = ['strength', 'speed', 'train'];

export const abs = (p) => path.resolve(ROOT, p);
export const exists = (p) => fs.existsSync(abs(p));
export const readJson = (p) => JSON.parse(fs.readFileSync(abs(p), 'utf8'));
export const writeJson = (p, v) => fs.writeFileSync(abs(p), `${JSON.stringify(v, null, 2)}\n`);
export const mkdir = (p) => fs.mkdirSync(abs(p), { recursive: true });
export const rm = (p) => fs.rmSync(abs(p), { recursive: true, force: true });

export class Refusal extends Error {}
export class StageError extends Error {
  constructor(stage, message) {
    super(`${stage}: ${message}`);
    this.stage = stage;
  }
}

// ---------------------------------------------------------------- config

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
function merge(base, over) {
  const out = { ...base };
  for (const [k, v] of Object.entries(over)) out[k] = isObj(v) && isObj(base[k]) ? merge(base[k], v) : v;
  return out;
}

export function defaultConcurrency() {
  let cores = os.availableParallelism();
  if (process.platform === 'darwin') {
    const r = spawnSync('sysctl', ['-n', 'hw.perflevel0.physicalcpu'], { encoding: 'utf8' });
    const perf = Number(r.stdout);
    if (r.status === 0 && perf > 0) cores = perf;
  }
  return Math.max(1, cores - 1);
}

export function loadConfig() {
  let cfg = readJson('.auto/config.json');
  const protectedBranches = cfg.makruk.protectedBranches;
  for (const file of ['.auto/config.local.json', process.env.AUTORESEARCH_CONFIG]) {
    if (file && exists(file)) cfg = merge(cfg, readJson(file));
    else if (file && file === process.env.AUTORESEARCH_CONFIG) throw new Refusal(`AUTORESEARCH_CONFIG not found: ${file}`);
  }
  const c = cfg.makruk;
  c.protectedBranches = [...new Set([...protectedBranches, ...(c.protectedBranches ?? [])])];
  if (c.match.concurrency === 'auto') c.match.concurrency = defaultConcurrency();
  for (const s of [c.sprt, c.speed.nonRegression, { ...c.sprt, ...c.train.sprt }]) {
    if (!(s.elo1 > s.elo0)) throw new Refusal('config: elo1 must be greater than elo0');
    if (!(s.maxGames >= 2)) throw new Refusal('config: maxGames must be at least 2');
  }
  if (!(c.speed.runs >= 1) || !(c.speed.minGainPercent > 0)) throw new Refusal('config: speed.runs and speed.minGainPercent must be positive');
  return c;
}

export const sprtFor = (cfg, track) => (track === 'train' ? { ...cfg.sprt, ...cfg.train.sprt } : cfg.sprt);
export const upperBound = (s) => Math.log((1 - s.beta) / s.alpha);

// ---------------------------------------------------------------- processes

const live = new Set();
export function killAll(signal = 'SIGKILL') {
  for (const child of live) {
    try { process.kill(-child.pid, signal); } catch { /* already gone */ }
  }
}

export function installSignalHandlers(onSignal) {
  for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
    process.on(sig, () => {
      // Give a nested harness process the chance to stop its own children.
      killAll(onSignal ? 'SIGTERM' : 'SIGKILL');
      if (onSignal) onSignal(sig);
      else process.exit(130);
    });
  }
}

export function exec(cmd, args, { cwd = ROOT, timeout = 600, logFile, onLine, env } = {}) {
  return new Promise((resolve) => {
    const child = spawn(cmd, args, { cwd, detached: true, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
    live.add(child);
    let out = '';
    let buf = '';
    let timedOut = false;
    const fd = logFile ? fs.openSync(abs(logFile), 'a') : null;
    const take = (chunk) => {
      const text = chunk.toString();
      out += text;
      if (fd !== null) fs.writeSync(fd, text);
      if (!onLine) return;
      buf += text;
      let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        onLine(buf.slice(0, i));
        buf = buf.slice(i + 1);
      }
    };
    child.stdout.on('data', take);
    child.stderr.on('data', take);
    const timer = setTimeout(() => {
      timedOut = true;
      try { process.kill(-child.pid, 'SIGKILL'); } catch { /* already gone */ }
    }, timeout * 1000);
    let done = false;
    const finish = (code, error) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      if (child.pid) try { process.kill(-child.pid, 'SIGKILL'); } catch { /* already gone */ }
      live.delete(child);
      if (fd !== null) fs.closeSync(fd);
      if (buf && onLine) onLine(buf);
      resolve({ code, out, timedOut, error });
    };
    child.on('error', (err) => finish(127, err.message));
    child.on('close', (code, signal) => finish(code ?? 128, signal ? `killed by ${signal}` : null));
  });
}

export const tail = (text, n = 15) => text.trim().split('\n').slice(-n).join('\n');

export function echo(text) {
  // Prefix child output so the engine can never forge METRIC lines.
  for (const line of text.trim().split('\n')) if (line) console.log(`  | ${line}`);
}

export async function stage(cfg, name, fn) {
  console.log(`TIMING start ${name} ${Date.now()}`);
  const limit = cfg.timeoutsSeconds[name] ?? 600;
  const deadline = Date.now() + limit * 1000;
  const run = async (cmd, args, opts = {}) => {
    const left = Math.max(0.1, (deadline - Date.now()) / 1000);
    const r = await exec(cmd, args, { timeout: left, ...opts });
    if (r.timedOut) throw new StageError(name, `timed out after ${limit}s`);
    if (r.code !== 0 && !opts.allowFail) {
      echo(tail(r.out, 25));
      throw new StageError(name, `${path.basename(cmd)} exited ${r.code}${r.error ? ` (${r.error})` : ''}`);
    }
    return r;
  };
  run.fail = (msg) => { throw new StageError(name, msg); };
  run.left = () => (deadline - Date.now()) / 1000;
  try {
    return await fn(run);
  } finally {
    console.log(`TIMING end ${name} ${Date.now()}`);
  }
}

// ---------------------------------------------------------------- git

export function git(args, { allowFail = false, env, input } = {}) {
  const r = spawnSync('git', ['--literal-pathspecs', ...args], {
    cwd: ROOT, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, input, env: { ...process.env, ...env },
  });
  if (r.status !== 0 && !allowFail) throw new Error(`git ${args.join(' ')} failed: ${r.stderr.trim()}`);
  return allowFail ? r : r.stdout;
}

export const head = () => git(['rev-parse', 'HEAD']).trim();

export function dirtyFiles() {
  return git(['status', '--porcelain=v1', '-z', '--no-renames', '--untracked-files=all'])
    .split('\0').filter(Boolean).map((e) => ({ xy: e.slice(0, 2), file: e.slice(3) }));
}

export const inScope = (file) => file === TRAIN_PARAMS || SOURCE_DIRS.some((d) => file.startsWith(d));

export function requireBranch(cfg) {
  const r = git(['symbolic-ref', '--quiet', '--short', 'HEAD'], { allowFail: true });
  if (r.status !== 0) throw new Refusal('detached HEAD; switch to a feature branch first');
  const branch = r.stdout.trim();
  const def = git(['symbolic-ref', '--quiet', '--short', 'refs/remotes/origin/HEAD'], { allowFail: true }).stdout.trim().replace(/^origin\//, '');
  if (branch === def || cfg.protectedBranches.includes(branch)) {
    throw new Refusal(`refusing to run on protected branch '${branch}'; create one with: git switch -c autoresearch/run1`);
  }
  for (const marker of ['MERGE_HEAD', 'CHERRY_PICK_HEAD', 'REVERT_HEAD', 'rebase-merge', 'rebase-apply']) {
    if (exists(git(['rev-parse', '--git-path', marker]).trim())) throw new Refusal(`git operation in progress (${marker})`);
  }
  return branch;
}

// Identity of the committed engine source and training params.
export function sourceId(rev = 'HEAD') {
  const tree = git(['ls-tree', '-r', rev, '--', ...SOURCE_DIRS, TRAIN_PARAMS]);
  return createHash('sha256').update(tree).digest('hex').slice(0, 16);
}

export function commit(files, message) {
  git(['add', '-A', '--', ...files]);
  git(['commit', '-q', '-m', message, '--', ...files]);
  return head();
}

// ---------------------------------------------------------------- files and log

export function sha256(file) {
  return new Promise((resolve, reject) => {
    const h = createHash('sha256');
    fs.createReadStream(abs(file)).on('data', (d) => h.update(d)).on('error', reject).on('end', () => resolve(h.digest('hex')));
  });
}

export function readLog(file = LOG) {
  if (!exists(file)) return [];
  return fs.readFileSync(abs(file), 'utf8').split('\n').filter((l) => l.trim()).map((l) => {
    try { return JSON.parse(l); } catch { return null; }
  }).filter(Boolean);
}

export const appendLog = (entry) => fs.appendFileSync(abs(LOG), `${JSON.stringify(entry)}\n`);

export const engine = (dir) => ({ bin: `${dir}/makruk`, net: `${dir}/makruk.nnue` });
export const cmdOf = (e) => `${e.bin} --net ${e.net}`;

export function readBest() {
  if (!exists(`${BEST}/meta.json`)) throw new Refusal('no baseline in .auto/best; run scripts/autoresearch/baseline.sh --net <file> first');
  return readJson(`${BEST}/meta.json`);
}

export async function freeze(from, meta, dest = BEST) {
  const tmp = `${dest}.new`;
  rm(tmp);
  mkdir(tmp);
  fs.copyFileSync(abs(from.bin), abs(`${tmp}/makruk`));
  fs.chmodSync(abs(`${tmp}/makruk`), 0o755);
  fs.copyFileSync(abs(from.net), abs(`${tmp}/makruk.nnue`));
  const full = { ...meta, binSha256: await sha256(`${tmp}/makruk`), netSha256: await sha256(`${tmp}/makruk.nnue`) };
  writeJson(`${tmp}/meta.json`, full);
  mkdir('.auto/nets');
  fs.copyFileSync(abs(from.net), abs(`.auto/nets/${full.netSha256}.nnue`));
  const old = `${dest}.old`;
  rm(old);
  if (exists(dest)) fs.renameSync(abs(dest), abs(old));
  fs.renameSync(abs(tmp), abs(dest));
  rm(old);
  return full;
}

export async function verifyBest() {
  const meta = readBest();
  const e = engine(BEST);
  if (!exists(e.bin) || !exists(e.net) || await sha256(e.bin) !== meta.binSha256 || await sha256(e.net) !== meta.netSha256) {
    throw new Refusal('.auto/best was modified outside the harness; re-run baseline.sh --force');
  }
  return meta;
}

export function lock() {
  const file = abs('.auto/run.lock');
  for (let i = 0; i < 2; i += 1) {
    try {
      fs.writeFileSync(file, String(process.pid), { flag: 'wx' });
      process.on('exit', () => { if (fs.existsSync(file) && fs.readFileSync(file, 'utf8') === String(process.pid)) fs.rmSync(file); });
      return;
    } catch {
      const pid = Number(fs.readFileSync(file, 'utf8'));
      if (alive(pid)) throw new Refusal(`another harness run is active (pid ${pid})`);
      fs.rmSync(file, { force: true });
    }
  }
  throw new Refusal('could not take .auto/run.lock');
}

export function alive(pid) {
  if (!pid) return false;
  try { process.kill(pid, 0); return true; } catch (err) { return err.code === 'EPERM'; }
}

export function findBlood(cfg) {
  const candidates = [process.env.BLOOD, cfg.build.blood, path.join(os.homedir(), '.blood/bin/blood')].filter(Boolean);
  for (const c of candidates) {
    const r = spawnSync(c, ['--version'], { encoding: 'utf8' });
    if (!r.error) return c;
  }
  throw new Refusal('blood compiler not found; put it on PATH or set BLOOD=/path/to/blood');
}

// ---------------------------------------------------------------- fixed decision rule

export function sprtAccepted(m, sprt) {
  return m.sprt_h1 === 1 && Number.isFinite(m.llr) && m.llr >= upperBound(sprt) - 0.005;
}

export function requiredMetrics(track) {
  return track === 'speed' ? ['nps', 'bench_nodes', 'base_nps', 'bench_same'] : ['elo', 'llr', 'games', 'sprt_h1'];
}

export function decide(track, m, cfg, { keepOnTie = false } = {}) {
  const missing = requiredMetrics(track).filter((k) => !Number.isFinite(m[k]));
  if (missing.length) return { verdict: 'crash', reason: `missing metrics: ${missing.join(', ')}` };
  if (m.forfeits > 0) return { verdict: 'discard', reason: `candidate forfeited ${m.forfeits} game(s)` };
  if (m.over_budget === 1) return { verdict: 'discard', reason: 'candidate exceeded the time budget per move' };
  if (track !== 'speed') {
    const s = sprtFor(cfg, track);
    if (sprtAccepted(m, s)) return { verdict: 'keep', reason: `SPRT accepted H1 (llr ${m.llr})` };
    if (m.sprt_h0 === 1) return { verdict: 'discard', reason: `SPRT accepted H0 (llr ${m.llr})` };
    return { verdict: 'discard', reason: `SPRT inconclusive after ${m.games} games (llr ${m.llr})` };
  }
  const gain = ((m.nps - m.base_nps) / m.base_nps) * 100;
  const g = `${gain >= 0 ? '+' : ''}${gain.toFixed(2)}% nps`;
  const same = m.bench_same === 1;
  if (gain < cfg.speed.minGainPercent) {
    if (keepOnTie && same && gain >= -cfg.speed.tieTolerancePercent) return { verdict: 'keep', reason: `tie kept (${g}, identical bench)` };
    return { verdict: 'discard', reason: `${g} is below +${cfg.speed.minGainPercent}%` };
  }
  if (same) return { verdict: 'keep', reason: `${g}, identical bench` };
  const nr = { ...cfg.sprt, ...cfg.speed.nonRegression };
  if (sprtAccepted(m, nr)) return { verdict: 'keep', reason: `${g}, non-regression SPRT passed` };
  if (nr.minLlrAtCap !== null && m.sprt_h0 === 0 && m.games >= nr.maxGames && m.llr >= nr.minLlrAtCap) {
    return { verdict: 'keep', reason: `${g}, no regression at game cap (llr ${m.llr})` };
  }
  return { verdict: 'discard', reason: `${g} but bench changed and non-regression was not shown` };
}
