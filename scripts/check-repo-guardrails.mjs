import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const repoRoot = fileURLToPath(new URL('..', import.meta.url));

export const STYLE_PATTERN_RULES = [
  { id: 'legacy-border-token', pattern: /border-surface-hover/g, hint: 'use border-border or a semantic border color' },
  { id: 'unbounded-outline-none', pattern: /\boutline-none\b/g, hint: 'keep :focus-visible styling or use a ring utility' },
  { id: 'arbitrary-radius', pattern: /\brounded-[a-z-]*\[/g, hint: 'use rounded-control, rounded-card, rounded-panel, or rounded-full' },
  { id: 'arbitrary-px-font', pattern: /\btext-\[\d+(?:\.\d+)?px\]/g, hint: 'use a rem-based text token' },
  { id: 'arbitrary-px-space', pattern: /\b(?:p|m|px|py|pt|pb|pl|pr|ml|mr|mt|mb|mx|my)-\[\d+(?:\.\d+)?px\]/g, hint: 'use a 4px spacing token' },
  { id: 'raw-eyebrow-tracking', pattern: /tracking-\[0\.18em\]/g, hint: 'use tracking-eyebrow' },
];

function listSourceFiles(dir, predicate, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) listSourceFiles(full, predicate, out);
    else if (entry.isFile() && predicate(full)) out.push(full);
  }
  return out;
}

// Pure counter over { file: content } entries, so tests can probe arbitrary inputs.
export function countStyleViolations(entries) {
  const counts = {};
  for (const [file, content] of Object.entries(entries)) {
    if (file.includes('/test/') || /\.test\.[cm]?[jt]sx?$/.test(file) || file.endsWith('ShareCardExportCanvas.tsx')) continue;
    const fileCounts = {};
    for (const { id, pattern } of STYLE_PATTERN_RULES) {
      const n = [...content.matchAll(new RegExp(pattern.source, 'g'))].length;
      if (n > 0) fileCounts[id] = n;
    }
    if (Object.keys(fileCounts).length > 0) counts[file] = fileCounts;
  }
  return counts;
}

export function findBudgetExcess(currentCounts, budget) {
  const maxCounts = budget.maxCounts ?? {};
  const failures = [];
  for (const [file, rules] of Object.entries(currentCounts)) {
    const allowedForFile = maxCounts[file] ?? {};
    for (const [ruleId, count] of Object.entries(rules)) {
      const max = allowedForFile[ruleId] ?? 0;
      if (count > max) {
        failures.push({ file, ruleId, count, max });
      }
    }
  }
  return failures;
}

export function findTestLayoutErrors(relativeFiles) {
  const errors = [];
  for (const file of relativeFiles) {
    if (file.startsWith('client/src/') && /\.(test|spec)\.(ts|tsx|js|jsx)$/.test(file)) {
      if (/\.spec\./.test(file)) errors.push(`${file}: .spec is reserved for Playwright under client/e2e`);
      else if (!file.startsWith('client/src/test/')) errors.push(`${file}: client unit tests must live under client/src/test/`);
    }
    if (file.startsWith('server/src/') && /\.test\.(ts|tsx)$/.test(file) && !file.startsWith('server/src/test/')) {
      errors.push(`${file}: server tests must live under server/src/test/`);
    }
  }
  return errors;
}

export function findServerBoundaryImportErrors(entries, absoluteRoot = '/repo') {
  const errors = [];
  for (const [file, content] of Object.entries(entries)) {
    if (/\.test\.[cm]?[jt]sx?$/.test(file)) continue;
    const absFile = path.posix.resolve(absoluteRoot, file);
    for (const match of content.matchAll(/(?:\bfrom\s*|\bimport\s*\(\s*|\brequire\(\s*)['"]([^'"]+)['"]/g)) {
      const spec = match[1];
      const resolved = path.posix.resolve(path.posix.dirname(absFile), spec);
      const serverRoot = path.posix.join(absoluteRoot, 'server');
      const isRepoServerPath = spec === 'server' || spec.startsWith('server/') || resolved === serverRoot || resolved.startsWith(`${serverRoot}/`);
      if (isRepoServerPath || spec === 'express' || spec.startsWith('express/') || spec.startsWith('@libsql/')) {
        errors.push(`${file}: browser code must not import server-only module "${spec}"`);
      }
    }
  }
  return errors;
}

export function extractCatalogKeys(source) {
  const keys = new Set();
  for (const match of source.matchAll(/^\s*(?:'([^']+)'|"([^"]+)")\s*:\s*['"]/gm)) {
    keys.add(match[1] ?? match[2]);
  }
  return keys;
}

export function findCatalogParityErrors(enKeys, thKeys) {
  const errors = [];
  for (const key of enKeys) if (!thKeys.has(key)) errors.push(`Key "${key}" exists in English but not Thai.`);
  for (const key of thKeys) if (!enKeys.has(key)) errors.push(`Key "${key}" exists in Thai but not English.`);
  return errors.sort();
}

export function findRulesetCheckErrors(activeJson, evaluateJson) {
  const requiredJobChecks = ['Lint', 'Build', 'Validate Puzzle Data', 'Unit Tests - Server'];
  for (let i = 1; i <= 6; i += 1) {
    requiredJobChecks.push(`Unit Tests - Client (${i}/6)`, `End To End Tests (${i}/6)`);
  }
  const errors = [];
  for (const [name, json] of [['active', activeJson], ['evaluate', evaluateJson]]) {
    const rule = (json.rules ?? []).find((r) => r.type === 'required_status_checks');
    const contexts = rule?.parameters?.required_status_checks?.map((c) => c.context) ?? [];
    for (const expected of requiredJobChecks) {
      if (!contexts.includes(expected)) errors.push(`${name} branch ruleset is missing required check "${expected}"`);
    }
  }
  return errors;
}

export function runRepositoryGuardrails(root = repoRoot) {
  const errors = [];
  const budgetPath = path.join(root, 'scripts/ui-style-budgets.json');
  const budget = JSON.parse(fs.readFileSync(budgetPath, 'utf8'));

  const styleFiles = listSourceFiles(path.join(root, 'client/src'), (f) => /\.(tsx?|jsx?)$/.test(f));
  const styleEntries = Object.fromEntries(styleFiles.map((f) => [path.relative(root, f).split(path.sep).join('/'), fs.readFileSync(f, 'utf8')]));
  const styleCounts = countStyleViolations(styleEntries);
  for (const failure of findBudgetExcess(styleCounts, budget)) {
    const rule = STYLE_PATTERN_RULES.find((r) => r.id === failure.ruleId);
    errors.push(`Style budget exceeded in ${failure.file} (${failure.ruleId}: ${failure.count}, baseline max ${failure.max}); ${rule?.hint ?? 'use shared tokens'}.`);
  }

  const trackedSources = [];
  for (const dir of ['client/src', 'server/src']) {
    for (const file of listSourceFiles(path.join(root, dir), (f) => /\.(tsx?|jsx?)$/.test(f))) {
      trackedSources.push(path.relative(root, file).split(path.sep).join('/'));
    }
  }
  errors.push(...findTestLayoutErrors(trackedSources));

  for (const name of ['client/src/lib/i18n.en.ts', 'client/src/lib/i18n.th.ts']) {
    // Ensure readable before key extraction.
    fs.accessSync(path.join(root, name));
  }
  const enKeys = extractCatalogKeys(fs.readFileSync(path.join(root, 'client/src/lib/i18n.en.ts'), 'utf8'));
  const thKeys = extractCatalogKeys(fs.readFileSync(path.join(root, 'client/src/lib/i18n.th.ts'), 'utf8'));
  errors.push(...findCatalogParityErrors(enKeys, thKeys));

  const nonTestClientEntries = Object.fromEntries(styleFiles
    .filter((f) => !f.includes('/test/'))
    .map((f) => [path.relative(root, f).split(path.sep).join('/'), fs.readFileSync(f, 'utf8')]));
  errors.push(...findServerBoundaryImportErrors(nonTestClientEntries));

  errors.push(...findRulesetCheckErrors(
    JSON.parse(fs.readFileSync(path.join(root, '.github/rulesets/main-pr-only-active.json'), 'utf8')),
    JSON.parse(fs.readFileSync(path.join(root, '.github/rulesets/main-pr-only-evaluate.json'), 'utf8')),
  ));

  return { errors, fileCount: trackedSources.length };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  const result = runRepositoryGuardrails();
  if (result.errors.length > 0) {
    for (const error of result.errors) console.error(`- ${error}`);
    process.exit(1);
  }
  console.log(`Repository guardrails passed (${result.fileCount} source files checked).`);
}
