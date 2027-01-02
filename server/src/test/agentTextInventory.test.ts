import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

interface MetaLine {
  type: string;
  base_commit: string;
}

interface FileLine {
  type: 'file';
  path: string;
  bytes_before: number;
  claim_count: number;
}

interface ClaimLine {
  type: 'claim';
  file: string;
  startLine: number;
  endLine: number;
  bucket: string;
  category: string;
  text: string;
}

interface OutcomeRow {
  file: string;
  baseline_bytes: number;
  actual_bytes_after: number;
  actually_exists_after: boolean;
  outcome: string;
}

interface RuleCandidatesRow {
  deleted_paths: string[];
  surviving_root: string;
  surviving_root_bytes: number;
}

function sha256(text: string): string {
  return crypto.createHash('sha256').update(text, 'utf8').digest('hex');
}

// Root of checkout (server vitest runs with cwd <repo>/server).
const repoRoot = path.resolve(__dirname, '../../..');
const auditDir = path.join(repoRoot, 'docs/agent-audit');

// Pre-registered before any candidate turn (anchor computed from frozen claims-inventory-frozen.json at epoch 1798900265):
const PRE_REGISTERED_CANONICAL_LABEL_DIGEST = 'c5253f17a84227835d374f7a8f01d9246bbfa097a8e6ca1c819db3ee54000c62';
const PREREG_OUTCOME_RECORD_SHA256 = 'a92a4a34a63942b22b72ef341f9a3536ae7a2e910420e4e97a2fd9ab51e8074b';
const BASELINE_FILE_HASH_MANIFEST_SHA256 = 'c2a9def412d8332c30f6040dffa49d2e51faf43f66ec11cc732d0a94aff65847';
const BASELINE_COMMIT_SHA = 'd201aa5044e3ba5ee5b1bf83a2add496325983ac';

describe('pre-registered agent-text inventory integrity and post-prune outcomes', () => {
  const rawLines = fs.readFileSync(path.join(auditDir, 'claims-inventory.jsonl'), 'utf8').trim().split('\n').map((line) => JSON.parse(line) as unknown);
  const meta = rawLines[0] as MetaLine;
  const files = rawLines.slice(1).filter((row): row is FileLine => (row as { type?: string }).type === 'file');
  const claims = rawLines.filter((row): row is ClaimLine => (row as { type?: string }).type === 'claim');
  const rawOutcomeRecord = fs.readFileSync(path.join(auditDir, 'post-prune-outcomes.json'), 'utf8');
  const outcomesPayload = JSON.parse(rawOutcomeRecord) as { file_stats: OutcomeRow[]; prune_plan_summary: RuleCandidatesRow };
  const outcomesByFile = new Map(outcomesPayload.file_stats.map((row) => [row.file, row]));
  const userCleanup = JSON.parse(fs.readFileSync(path.join(auditDir, 'user-approved-cleanup.json'), 'utf8')) as {
    deleted_files: Record<string, { bytes_at_user_cleanup: number }>;
    modified_files: Record<string, { bytes_after: number }>;
  };

  it('accounts for every baseline Markdown file and claim, never changing frozen bucket labels post-hoc', () => {
    expect(meta.base_commit.startsWith('d201aa50')).toBe(true);
    expect(files.length).toBe(76);
    expect(claims.length).toBe(4812);

    const perFile = new Map<string, ClaimLine[]>();
    for (const c of claims) {
      expect(['restate', 'enforceable', 'judgment']).toContain(c.bucket);
      expect(c.text.length).toBeGreaterThan(0);
      const list = perFile.get(c.file) ?? [];
      list.push(c);
      perFile.set(c.file, list);
    }
    const fileDigests: Record<string, string> = {};
    for (const f of files) {
      expect(perFile.get(f.path)?.length ?? 0).toBe(f.claim_count);
      const tuples = (perFile.get(f.path) ?? []).map((c) => [c.startLine, c.endLine, c.bucket, c.category, c.text]);
      fileDigests[f.path] = sha256(JSON.stringify(tuples));
    }
    const keys = Object.keys(fileDigests).sort();
    const canonicalTop = sha256(JSON.stringify(keys.map((key) => fileDigests[key])));
    expect(canonicalTop).toBe(PRE_REGISTERED_CANONICAL_LABEL_DIGEST);
  });

  it('keeps baseline byte sizes pinned to original git commit while reporting real post-prune outcomes', () => {
    // CI checks out shallow refs and squash merges do not retain d201aa50 ancestry, so pin
    // SHA256+size digests from that commit instead of requiring `git show d201aa50:` to work.
    const rawBaselineManifest = fs.readFileSync(path.join(auditDir, 'baseline-file-sha256.json'), 'utf8');
    expect(sha256(rawBaselineManifest), 'baseline file hash manifest must stay immutable').toBe(BASELINE_FILE_HASH_MANIFEST_SHA256);
    const baselineManifest = JSON.parse(rawBaselineManifest) as {
      base_commit: string;
      files: Record<string, { bytes: number; sha256: string }>;
    };
    expect(baselineManifest.base_commit).toBe(BASELINE_COMMIT_SHA);
    expect(meta.base_commit).toBe(BASELINE_COMMIT_SHA);

    const seenPaths = new Set<string>();
    for (const f of files) {
      seenPaths.add(f.path);
      const baselineEntry = baselineManifest.files[f.path];
      expect(baselineEntry, f.path).toBeDefined();
      if (!baselineEntry) continue;
      expect(baselineEntry.bytes, f.path).toBe(f.bytes_before);

      const outcome = outcomesByFile.get(f.path);
      expect(outcome, f.path).toBeDefined();
      if (!outcome) continue;
      expect(outcome.baseline_bytes, f.path).toBe(f.bytes_before);
      const exists = fs.existsSync(path.join(repoRoot, f.path));
      const actualBytes = exists ? fs.statSync(path.join(repoRoot, f.path)).size : 0;
      if (userCleanup.deleted_files[f.path]) {
        expect(outcome.actual_bytes_after, f.path).toBe(userCleanup.deleted_files[f.path].bytes_at_user_cleanup);
        expect(exists, `${f.path} removed by authorized follow-up should be gone`).toBe(false);
        expect(actualBytes).toBe(0);
        expect(userCleanup.deleted_files[f.path].bytes_at_user_cleanup).toBe(outcome.actual_bytes_after);
        continue;
      }
      if (userCleanup.modified_files[f.path]) {
        expect(exists, f.path).toBe(true);
        expect(actualBytes, f.path).toBe(userCleanup.modified_files[f.path].bytes_after);
        continue;
      }
      expect(outcome.actually_exists_after, f.path).toBe(exists);
      expect(actualBytes, f.path).toBe(outcome.actual_bytes_after);
      if (outcome.outcome === 'deleted_by_prune_rule') {
        expect(exists, `${f.path} must actually be deleted`).toBe(false);
      } else {
        expect(exists, `${f.path} must actually exist`).toBe(true);
        if (exists && outcome.outcome === 'retained_unchanged') {
          expect(actualBytes, f.path).toBe(baselineEntry.bytes);
          const currentText = fs.readFileSync(path.join(repoRoot, f.path), 'utf8');
          expect(sha256(currentText), `${f.path} unchanged content must match d201aa50 SHA256`).toBe(baselineEntry.sha256);
        }
      }
    }
    expect(Object.keys(baselineManifest.files)).toHaveLength(76);
    expect(seenPaths.size).toBe(76);
    expect(fs.existsSync(path.join(repoRoot, 'AGENTS.md'))).toBe(true);
    const agentsSize = fs.statSync(path.join(repoRoot, 'AGENTS.md')).size;
    expect(agentsSize).toBeGreaterThan(0);
    expect(agentsSize).toBeLessThanOrEqual(512);
    expect(sha256(rawOutcomeRecord), 'ablation outcome record must stay immutable for audit trace').toBe(PREREG_OUTCOME_RECORD_SHA256);
    expect(outcomesPayload.prune_plan_summary.deleted_paths.length).toBeGreaterThan(0);
  });

  it('publishes exact byte-identical copies of the pre-registered hidden stress probes for audit reuse', () => {
    const map = JSON.parse(fs.readFileSync(path.join(auditDir, 'stress-tests-map.json'), 'utf8')) as Record<string, { published_path: string; sha256: string }>;
    const hashes: string[] = [];
    for (const entry of Object.values(map)) {
      expect(entry.published_path.startsWith('docs/agent-audit/stress-tests/')).toBe(true);
      const raw = fs.readFileSync(path.join(repoRoot, entry.published_path));
      expect(sha256(raw.toString('utf8'))).toBe(entry.sha256);
      hashes.push(entry.sha256);
    }
    hashes.sort();
    expect(sha256(JSON.stringify(hashes))).toBe('8b6da3c467ddc8a8efe3ff39ef1730166dbf9a5b58ef562253af06c840d7462a');
  });

  it('keeps claim extraction well-formed on bullet, code-fence and paragraph units', () => {
    const auditApi = require('../../../scripts/audit-agent-text.mjs') as {
      extractClaims: (text: string) => Array<{ text: string; shape: string }>;
      bucketClaim: (claim: { text: string; shape?: string }, file: string) => { bucket: string };
    };
    const sample = '# Rules\n\n- Run `npm run lint` before finishing PRs.\n- Never serve purple sauce.\n\nUse `CreateGamePayloadSchema` now.\n```ts\nconst x = MySchema.safeParse(input);\n```\n';
    const got = auditApi.extractClaims(sample);
    expect(got.length).toBe(4);
    expect(got.every((c) => !c.text.includes('[object Object]'))).toBe(true);
    for (const c of got) {
      const b = auditApi.bucketClaim(c, 'AGENTS.md');
      expect(['restate', 'enforceable', 'judgment']).toContain(b.bucket);
    }
  });
});
