#!/usr/bin/env node
// Fixed-rule experiment runner: checks -> measure -> decide -> commit or revert -> log.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { parseArgs } from 'node:util';
import {
  LEARNINGS, LOG, ROOT, Refusal, TRAIN_PARAMS, TRACKS, WORK, abs, alive, appendLog, commit, decide, dirtyFiles,
  engine, exec, exists, findBlood, freeze, git, head, inScope, installSignalHandlers, loadConfig, lock, mkdir,
  readJson, readLog, requireBranch, rm, sourceId, sprtFor, tail, verifyBest, writeJson,
} from './lib.mjs';
import { datasetFor, validateParams } from './pipeline.mjs';

const USAGE = `usage: scripts/autoresearch/run_experiment.sh --note "<idea>" [--track strength|speed|train]
         [--keep-on-tie] [--hypothesis "<why>"] [--learning "<takeaway from the previous run>"] [--detach]
       scripts/autoresearch/run_experiment.sh --wait [seconds]   wait for a detached run
       scripts/autoresearch/run_experiment.sh --stop             abort a detached run (edits stay)`;
const SCRIPTS = { strength: '.auto/measure.sh', speed: '.auto/measure-speed.sh', train: '.auto/measure-train.sh' };
const JOB = '.auto/runs/job.json';
const JOB_OUT = '.auto/runs/job.out';
const oneLine = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const secs = (ms) => Math.round(ms) / 1000;

function parse() {
  try {
    return parseArgs({
      options: {
        track: { type: 'string', default: 'strength' }, note: { type: 'string' }, hypothesis: { type: 'string' },
        learning: { type: 'string' }, 'keep-on-tie': { type: 'boolean', default: false },
        detach: { type: 'boolean', default: false }, wait: { type: 'boolean', default: false },
        stop: { type: 'boolean', default: false }, help: { type: 'boolean', short: 'h', default: false },
      },
      allowPositionals: true,
    });
  } catch (err) {
    throw new Refusal(`${err.message}\n${USAGE}`);
  }
}

async function preflight(o) {
  const cfg = loadConfig();
  const note = oneLine(o.note);
  if (!TRACKS.includes(o.track)) throw new Refusal(`unknown track '${o.track}'\n${USAGE}`);
  if (!note) throw new Refusal(`--note is required\n${USAGE}`);
  if (o['keep-on-tie'] && o.track !== 'speed') throw new Refusal('--keep-on-tie is only allowed on the speed track');
  if (exists('.auto/PAUSE')) throw new Refusal('paused; remove .auto/PAUSE to resume');
  const branch = requireBranch(cfg);
  findBlood(cfg);
  const meta = await verifyBest();
  if (sourceId() !== meta.sourceId) throw new Refusal('committed engine source differs from .auto/best; re-run baseline.sh --force');
  const dirty = dirtyFiles();
  const outside = dirty.filter((d) => !inScope(d.file)).map((d) => d.file);
  if (outside.length) throw new Refusal(`dirty files outside the allowed scope:\n  ${outside.join('\n  ')}`);
  const files = dirty.map((d) => d.file);
  if (!files.length) throw new Refusal('no changes to test; edit engine source or blood/train-params.json first');
  if (o.track !== 'train' && files.includes(TRAIN_PARAMS)) throw new Refusal(`${TRAIN_PARAMS} can only change on --track train`);
  for (const f of files) {
    if (fs.lstatSync(abs(f), { throwIfNoEntry: false })?.isSymbolicLink()) throw new Refusal(`symlinks are not allowed: ${f}`);
  }
  let params = null;
  if (o.track === 'train') {
    try { params = validateParams(readJson(TRAIN_PARAMS)); } catch (err) { throw new Refusal(err.message); }
    datasetFor(params.dataset);
  }
  return { cfg, note, branch, meta, files, params, base: head() };
}

// Save the attempt as a patch, then restore only the experiment's files.
function savePatch(files, base, dest) {
  mkdir('.auto/runs');
  const env = { GIT_INDEX_FILE: abs('.auto/runs/index') };
  git(['read-tree', base], { env });
  git(['add', '-A', '--', ...files], { env });
  const patch = git(['diff', '--cached', '--binary', '--no-color', '--no-ext-diff', base, '--', ...files], { env });
  rm('.auto/runs/index');
  fs.writeFileSync(abs(dest), patch);
  return patch;
}

function revert(files, base) {
  for (const f of files) {
    if (git(['cat-file', '-e', `${base}:${f}`], { allowFail: true }).status === 0) {
      git(['restore', `--source=${base}`, '--staged', '--worktree', '--', f]);
    } else {
      git(['rm', '-q', '-f', '--cached', '--ignore-unmatch', '--', f]);
      rm(f);
    }
  }
}

async function phase(script, ctx, spans, metrics) {
  const open = new Map();
  const start = Date.now();
  const r = await exec('bash', [script], {
    timeout: 7 * 86400,
    logFile: ctx.out,
    env: { AUTORESEARCH_INNER: '1', AUTORESEARCH_TRACK: ctx.track },
    onLine: (line) => {
      console.log(line);
      const t = line.match(/^TIMING (start|end) (\S+) (\d+)$/);
      if (t?.[1] === 'start') open.set(t[2], Number(t[3]));
      if (t?.[1] === 'end' && open.has(t[2])) {
        spans.push({ name: t[2], startedAt: open.get(t[2]), endedAt: Number(t[3]), source: 'custom' });
        open.delete(t[2]);
      }
      const m = line.match(/^METRIC ([\w.]+)=(\S+)$/);
      if (m && metrics && Number.isFinite(Number(m[2]))) metrics[m[1]] = Number(m[2]);
    },
  });
  const end = Date.now();
  for (const [name, startedAt] of open) spans.push({ name, startedAt, endedAt: end, source: 'custom' });
  const why = r.out.match(/^(?:CHECKS FAIL|ERROR) (.*)$/m)?.[1] ?? `${script} exited ${r.code}: ${oneLine(tail(r.out, 3))}`;
  return { ok: r.code === 0, why, seconds: secs(end - start) };
}

function assertUnchanged(ctx) {
  const branch = git(['symbolic-ref', '--quiet', '--short', 'HEAD'], { allowFail: true }).stdout.trim();
  if (branch !== ctx.branch || head() !== ctx.base) throw new Refusal('HEAD moved during the run; leaving the tree untouched');
  const now = dirtyFiles().map((d) => d.file).sort().join('\n');
  if (now !== [...ctx.files].sort().join('\n') || savePatch(ctx.files, ctx.base, '.auto/runs/check.patch') !== ctx.patch) {
    throw new Refusal(`working tree changed during the run; leaving it untouched (attempt saved in ${ctx.patchFile})`);
  }
  rm('.auto/runs/check.patch');
}

async function runExperiment(o) {
  lock();
  const ctx = { ...(await preflight(o)), track: o.track };
  const { cfg, meta, track, note } = ctx;
  installSignalHandlers((sig) => {
    console.log(`\nINTERRUPTED by ${sig}; edits kept, nothing logged. Re-run the same command to resume.`);
    process.exit(130);
  });
  const prior = readLog().filter((e) => typeof e.run === 'number');
  const run = Math.max(0, ...prior.map((e) => e.run)) + 1;
  const tag = `${String(run).padStart(4, '0')}-${Date.now()}`;
  ctx.patchFile = `.auto/runs/${tag}.patch`;
  ctx.out = `.auto/runs/${tag}.out`;
  ctx.patch = savePatch(ctx.files, ctx.base, ctx.patchFile);

  const started = Date.now();
  const spans = [];
  const metrics = {};
  console.log(`experiment #${run} [${track}] ${note}`);
  const checked = await phase('.auto/checks.sh', ctx, spans, null);
  let measured = { seconds: 0 };
  let d;
  if (!checked.ok) d = { verdict: 'checks_failed', reason: checked.why };
  else {
    measured = await phase(SCRIPTS[track], ctx, spans, metrics);
    d = measured.ok ? decide(track, metrics, cfg, { keepOnTie: o['keep-on-tie'] }) : { verdict: 'crash', reason: measured.why };
  }
  assertUnchanged(ctx);

  const durations = {};
  for (const s of spans) durations[s.name] = secs((durations[s.name] ?? 0) * 1000 + (s.endedAt - s.startedAt));
  const top = Object.entries(durations).sort((a, b) => b[1] - a[1])[0];
  const longest = top ? { name: top[0], seconds: top[1] } : undefined;
  const summary = Object.entries(metrics).map(([k, v]) => `${k}=${v}`).join(' ');

  let sha = ctx.base;
  let cumulativeElo = meta.cumulativeElo;
  if (d.verdict === 'keep') {
    try {
      sha = commit(ctx.files, `autoresearch(${track}): ${note.slice(0, 72)}\n\nResult: ${JSON.stringify({ status: 'keep', ...metrics })}\n\nAutoresearch-Run: ${run}\nAutoresearch-Track: ${track}\nAutoresearch-Reason: ${d.reason}`);
    } catch (err) {
      d = { verdict: 'crash', reason: oneLine(err.message) };
    }
  }
  if (d.verdict === 'keep') {
    cumulativeElo = Math.round((cumulativeElo + (metrics.elo ?? 0)) * 10) / 10;
    await freeze(engine(WORK), { ...meta, commit: sha, sourceId: sourceId(sha), keeps: meta.keeps + 1, cumulativeElo, updatedAt: new Date().toISOString() });
    rm(ctx.patchFile);
  } else {
    revert(ctx.files, ctx.base);
  }

  const now = Date.now();
  const primary = track === 'speed' ? 'nps' : 'elo';
  const learning = oneLine(o.learning);
  const hypothesis = oneLine(o.hypothesis);
  const entry = {
    run,
    timestamp: now,
    iso: new Date(now).toISOString(),
    commit: sha.slice(0, 12),
    baseCommit: ctx.base.slice(0, 12),
    track,
    note,
    description: note,
    verdict: d.verdict,
    status: d.verdict,
    reason: d.reason,
    metric: metrics[primary] ?? 0,
    metricName: primary,
    metricUnit: '',
    direction: 'higher',
    metrics,
    cumulativeElo,
    baseline: meta.original,
    files: ctx.files,
    keepOnTie: o['keep-on-tie'],
    settings: { match: cfg.match, sprt: track === 'speed' ? { ...cfg.sprt, ...cfg.speed.nonRegression } : sprtFor(cfg, track), ...(ctx.params ? { train: ctx.params } : {}) },
    durations,
    totalSeconds: secs(now - started),
    longestStage: longest?.name ?? null,
    timing: { runSeconds: measured.seconds, checksSeconds: checked.seconds, spans, ...(longest ? { longest } : {}) },
    confidence: null,
    asi: { ...(hypothesis ? { hypothesis } : {}), ...(learning ? { prev_learning: learning } : {}) },
    ...(d.verdict === 'keep' ? {} : { patch: ctx.patchFile }),
    output: ctx.out,
  };
  appendLog(entry);
  const lines = [];
  if (learning) lines.push(`- (before #${run}) ${learning}`);
  lines.push(`- #${run} [${track}] **${d.verdict}**: ${note}. ${d.reason}.${summary ? ` (${summary})` : ''}`);
  fs.appendFileSync(abs(LEARNINGS), `${lines.join('\n')}\n`);
  commit([LOG, LEARNINGS], `chore(autoresearch): log #${run} ${d.verdict} [${track}]`);

  console.log(`\nRESULT #${run} ${d.verdict}: ${d.reason}`);
  if (summary) console.log(`metrics: ${summary}`);
  console.log(`time: ${entry.totalSeconds}s${longest ? `, longest: ${longest.name} ${longest.seconds}s` : ''}`);
  if (d.verdict === 'keep') console.log(`committed ${sha.slice(0, 12)}; .auto/best promoted; cumulative Elo ${cumulativeElo}`);
  else console.log(`code reverted; attempt saved: git apply ${ctx.patchFile}`);
  console.log(`full output: ${ctx.out}`);
  const every = cfg.compaction.hintEvery;
  if (every && run % every === 0) {
    console.log(`COMPACT: ${run} runs logged. Compact or restart context now; resume from .auto/prompt.md, .auto/learnings.md and the last ${cfg.compaction.keepRecentRuns} lines of .auto/log.jsonl.`);
  }
  return d.verdict === 'keep' || d.verdict === 'discard' ? 0 : 1;
}

async function main() {
  const { values: o, positionals } = parse();
  if (o.help) return console.log(USAGE) ?? 0;
  const job = exists(JOB) ? readJson(JOB) : null;
  if (o.stop) {
    if (!job || !alive(job.pid)) throw new Refusal('no detached run is active');
    process.kill(job.pid, 'SIGTERM');
    console.log(`stopping run ${job.pid}`);
    return 0;
  }
  if (o.wait) {
    if (!job) throw new Refusal('no detached run found');
    const until = Date.now() + Number(positionals[0] ?? 540) * 1000;
    while (alive(job.pid) && Date.now() < until) await new Promise((r) => setTimeout(r, 1000));
    const out = fs.readFileSync(abs(JOB_OUT), 'utf8');
    if (alive(job.pid)) {
      console.log(`${tail(out, 8)}\nSTILL RUNNING after ${Math.round((Date.now() - job.started) / 1000)}s; call --wait again`);
      return 75;
    }
    console.log(tail(out, 40));
    return readJson(JOB).code ?? 1;
  }
  if (o.detach) {
    if (job && alive(job.pid)) throw new Refusal('a detached run is already active');
    await preflight(o);
    mkdir('.auto/runs');
    const fd = fs.openSync(abs(JOB_OUT), 'w');
    const child = spawn(process.execPath, [process.argv[1], ...process.argv.slice(2).filter((a) => a !== '--detach')], {
      cwd: ROOT, detached: true, stdio: ['ignore', fd, fd], env: { ...process.env, AUTORESEARCH_JOB: '1' },
    });
    writeJson(JOB, { pid: child.pid, started: Date.now() });
    child.unref();
    console.log(`started detached run (pid ${child.pid}); follow with: scripts/autoresearch/run_experiment.sh --wait`);
    return 0;
  }
  if (positionals.length) throw new Refusal(`unexpected argument '${positionals[0]}'\n${USAGE}`);
  return runExperiment(o);
}

const code = await main().catch((err) => {
  console.error(err instanceof Refusal ? `REFUSED: ${err.message}` : `HARNESS ERROR: ${err.stack}`);
  return err instanceof Refusal ? 2 : 3;
});
if (process.env.AUTORESEARCH_JOB) writeJson(JOB, { pid: process.pid, code });
process.exit(code);
