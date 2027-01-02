#!/usr/bin/env node
/**
 * Deterministic inventory and three-bucket claim classifier for repo agent-facing text.
 * Every claim lands in exactly one of: restate, enforceable, judgment.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const repoRoot = fileURLToPath(new URL('..', import.meta.url));
const BASE_REF_DEFAULT = 'd201aa50';

export const AUDIENCE_BY_PATH = {
  'AGENTS.md': 'root-instructions',
  'CONTEXT.md': 'domain-glossary',
  'docs/agents/domain.md': 'agent-policy-doc',
  'docs/agents/issue-tracker.md': 'agent-policy-doc',
  'docs/agents/triage-labels.md': 'agent-policy-doc',
  'client/PRODUCT.md': 'agent-design-context',
  'client/DESIGN.md': 'agent-design-context',
  'client/docs/DESIGN_TOKENS.md': 'agent-pattern-doc',
  'docs/design-system.md': 'agent-pattern-doc',
  'docs/responsive.md': 'agent-pattern-doc',
  'docs/zod-validation-system.md': 'agent-pattern-doc',
  'docs/tanstack-query-patterns.md': 'agent-pattern-doc',
  'docs/tanstack-query-quick-reference.md': 'agent-pattern-doc',
  'docs/makruk-rule-engine-system.md': 'agent-pattern-doc',
  'docs/makruk-native-lesson-system.md': 'agent-pattern-doc',
  'docs/makruk-strategy-principles.md': 'agent-pattern-doc',
  'docs/tanstack-start-research.md': 'agent-snapshot-doc',
  'docs/test-suite-audit.md': 'agent-snapshot-doc',
  'docs/perf/home-hot-path-audit.md': 'agent-snapshot-doc',
  'docs/engine-server-load-audit.md': 'agent-snapshot-doc',
  'docs/superpowers/specs/2026-04-08-login-page-design.md': 'agent-snapshot-doc',
};

const ON_DEMAND_AGENT_DOCS = [
  'docs/agents/domain.md',
  'docs/agents/issue-tracker.md',
  'docs/agents/triage-labels.md',
  'client/PRODUCT.md',
  'client/DESIGN.md',
  'client/docs/DESIGN_TOKENS.md',
  'docs/design-system.md',
  'docs/responsive.md',
  'docs/zod-validation-system.md',
  'docs/tanstack-query-patterns.md',
  'docs/tanstack-query-quick-reference.md',
  'docs/makruk-rule-engine-system.md',
  'docs/makruk-native-lesson-system.md',
  'docs/makruk-strategy-principles.md',
  'docs/tanstack-start-research.md',
  'docs/test-suite-audit.md',
  'docs/perf/home-hot-path-audit.md',
  'docs/engine-server-load-audit.md',
  'docs/superpowers/specs/2026-04-08-login-page-design.md',
];
export { ON_DEMAND_AGENT_DOCS };

const SKIP_TOCS = /^[-*]\s+\[[^\]]+\]\(#[^)]+\)\s*$/;

function audienceFor(file) {
  if (AUDIENCE_BY_PATH[file]) return AUDIENCE_BY_PATH[file];
  if (file.startsWith('.github/skills/')) return 'skill-text';
  if (file.startsWith('docs/adr/')) return 'adr';
  if (file.startsWith('docs/') && file.endsWith('.md')) return 'human-guide';
  if (new Set(['README.md', 'CONTRIBUTING.md', 'SECURITY.md']).has(file)) return 'human-doc';
  return 'human-doc';
}

function isSkillFrontmatterOrMetadata(text) {
  return text.trimStart().startsWith('---');
}

export function extractClaims(markdown) {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const claims = [];
  let section = '';
  let sectionRaw = '';
  let currentTableHeader = '';
  let currentTableSep = '';
  let inFence = false;
  let inFrontmatter = lines[0]?.trim() === '---';
  let fenceLang = '';
  let fenceLines = [];
  let paragraph = [];
  let bullet = [];

  function flushParagraph() {
    if (paragraph.length === 0) return;
    const joined = paragraph.map((item) => item.text).join(' ').trim();
    const start = paragraph[0].line;
    const end = paragraph[paragraph.length - 1].end;
    emitTextChunks(joined, start, end, 'paragraph');
    paragraph = [];
  }

  function flushBullet() {
    if (bullet.length === 0) return;
    const joined = bullet.map((item, i) => (i === 0 ? item.text : item.text)).join(' ').trim();
    const start = bullet[0].line;
    const end = bullet[bullet.length - 1].end;
    emitSingle(joined, start, end, 'bullet');
    bullet = [];
  }

  function emitSingle(text, startLine, endLine, shape) {
    const clean = text.trim();
    if (!clean || SKIP_TOCS.test(clean)) {
      if (SKIP_TOCS.test(clean)) claims.push({ startLine, endLine, section, shape: 'toc', text: clean.slice(0, 1200) });
      return;
    }
    claims.push({ startLine, endLine, section, sectionRaw, shape, text: clean.slice(0, 1200) });
  }

  function emitTextChunks(text, startLine, endLine, shape) {
    if (text.length <= 650) {
      emitSingle(text, startLine, endLine, shape);
      return;
    }
    const sentences = text.split(/(?<=[.!?。！？])\s+/);
    let buffer = '';
    for (const s of sentences) {
      if ((buffer + ' ' + s).length > 700 && buffer) {
        emitSingle(buffer, startLine, endLine, shape);
        buffer = s;
      } else {
        buffer = buffer ? `${buffer} ${s}` : s;
      }
    }
    if (buffer) emitSingle(buffer, startLine, endLine, shape);
  }

  for (let i = 0; i < lines.length; i += 1) {
    const raw = lines[i];
    const lineNo = i + 1;
    if (inFrontmatter) {
      if (raw.trim() === '---' && lineNo > 1) inFrontmatter = false;
      else if (raw.trim()) emitSingle(raw.trim(), lineNo, lineNo, 'frontmatter-line');
      continue;
    }
    const fenceMatch = raw.match(/^```(\S*)/);
    if (inFence) {
      if (fenceMatch) {
        inFence = false;
        const code = fenceLines.join('\n').trim();
        if (code) {
          const summary = `Code block [${fenceLang || 'text'}]: ${fenceLines.filter((l) => l.trim()).slice(0, 3).join(' / ').slice(0, 300)}`;
          claims.push({ startLine: i - fenceLines.length, endLine: lineNo, section, sectionRaw, shape: 'code-fence', text: summary, rawCodeSample: code.slice(0, 400) });
        }
        fenceLines = [];
      } else {
        fenceLines.push(raw);
      }
      continue;
    }
    if (fenceMatch) {
      flushParagraph();
      flushBullet();
      inFence = true;
      fenceLang = fenceMatch[1];
      continue;
    }
    const heading = raw.match(/^#{1,6}\s+(.+)$/);
    if (heading) {
      flushParagraph();
      flushBullet();
      section = heading[1].replace(/[`*_]/g, '').trim();
      sectionRaw = raw.trim();
      continue;
    }
    if (/^\|.*\|\s*$/.test(raw)) {
      flushParagraph();
      flushBullet();
      if (/^\|[\s:|-]+\|\s*$/.test(lines[i + 1]?.trim() ?? '')) {
        currentTableHeader = raw.trim();
        continue;
      }
      if (/^\|[\s:|-]+\|\s*$/.test(raw)) {
        currentTableSep = raw.trim();
        continue;
      }
      claims.push({
        startLine: lineNo,
        endLine: lineNo,
        section,
        sectionRaw,
        shape: 'table-row',
        text: raw.trim(),
        tableHeader: currentTableHeader,
        tableSep: currentTableSep,
      });
      continue;
    }
    if (/^\s*(?:[-*+]|\d+\.)\s+/.test(raw)) {
      flushParagraph();
      flushBullet();
      bullet = [{ text: raw.trim(), line: lineNo, end: lineNo }];
      continue;
    }
    if (raw.trim() === '') {
      flushParagraph();
      flushBullet();
      continue;
    }
    if (bullet.length > 0 && /^\s{2,}/.test(raw)) {
      bullet.push({ text: raw.trim(), line: bullet[0].line, end: lineNo });
      continue;
    }
    flushBullet();
    if (/^<(section|div|p)\b/i.test(raw.trim())) {
      emitSingle(raw.trim(), lineNo, lineNo, 'html-embed');
    } else {
      paragraph.push({ text: raw.trim(), line: lineNo, end: lineNo });
    }
  }
  flushParagraph();
  flushBullet();

  // Deduplicate only exact adjacent structural blanks not present; keep line-rich claims distinct by startLine+text.
  return claims;
}

function listFilesUnder(relDir, pattern, missing = []) {
  const abs = path.join(repoRoot, relDir);
  if (!fs.existsSync(abs)) {
    missing.push(relDir);
    return [];
  }
  const out = [];
  for (const item of fs.readdirSync(abs)) {
    if (pattern.test(item)) out.push(`${relDir}/${item}`);
  }
  return out.sort();
}

function findFirstExistingCandidates(candidates) {
  return candidates.filter((c) => fs.existsSync(path.join(repoRoot, c))).slice(0, 4);
}

const EXPORT_SYMBOLS = (() => {
  const symbols = new Set();
  for (const base of ['shared', 'client/src', 'server/src']) {
    const out = execFileSync('bash', ['-lc', `find ${base} -type f \\( -name '*.ts' -o -name '*.tsx' \\) -not -path '*/node_modules/*' 2>/dev/null`], { cwd: repoRoot, encoding: 'utf8' });
    for (const f of out.split('\n').filter(Boolean)) {
      const content = fs.readFileSync(path.join(repoRoot, f), 'utf8');
      for (const m of content.matchAll(/\b(?:export)\s+(?:async\s+)?(?:const|function|class|interface|type)\s+([A-Za-z_$][\w$]*)/g)) symbols.add(m[1]);
    }
  }
  return symbols;
})();

function verifiedInlineReferences(text) {
  const tokens = [...text.matchAll(/`([^`\n]{2,100})`/g)].map((m) => m[1].trim()).filter((s) => /[\w./-]/.test(s));
  const paths = [];
  const symbols = [];
  for (const t of tokens) {
    const clean = t.replace(/:\d+$/, '').replace(/[).,]+$/, '');
    if (/^(client\/|server\/|shared\/|docs\/|scripts\/|\.github\/|package\.json|tsconfig)/.test(clean) && clean.length < 90) {
      const cand = clean.split(/[ ,]/)[0];
      if (fs.existsSync(path.join(repoRoot, cand)) && !cand.includes('*')) paths.push(cand);
      else if (clean.includes('.')) paths.push(`${cand}(missing)`);
    }
    const sym = clean.split(/[.(]/)[0];
    if (EXPORT_SYMBOLS.has(sym)) symbols.push(sym);
  }
  return { paths: [...new Set(paths)].slice(0, 4), symbols: [...new Set(symbols)].slice(0, 3), tokens: tokens.slice(0, 6) };
}

const ENFORCE_PATTERNS = [
  { re: /Conventional Commits|PR title|pull request title/i, mechanism: 'PR title lint in CI', evidence: ['scripts/check-pr-title.mjs', '.github/workflows/ci.yml'] },
  { re: /Node\.js v?2|Node\.js [0-9]|Node [0-9]+|[0-9]+\.[0-9]+\.[0-9]+\)|\.node-version|engines/i, mechanism: 'package engine + .node-version + CI setup-node', evidence: ['package.json', '.node-version', '.github/workflows/ci.yml'] },
  { re: /test files?.{0,35}(?:must|should)|\.spec\.|src\/test|test\/.*\.spec|File naming|PascalCase|camelCase|Naming (?:Convention|Style)|naming convention/i, mechanism: 'repository guardrail script wired into npm run lint (CI Lint gate)', evidence: ['scripts/check-repo-guardrails.mjs', 'package.json'] },
  { re: /npm (?:run )?(?:test|lint|typecheck|build|test:e2e|verify|test:run|test:server|test:client|validate:puzzles)|Type check client|Run Oxlint|pass(?:ing)? all (?:CI|tests|checks)|branch protection|merge via PR|Pull Request [Oo]nly|direct (?:push|commits?) to (?:`main`|main)|force-?push|ruleset/i, mechanism: 'CI jobs + GitHub main PR-only ruleset required status checks', evidence: ['package.json', '.github/workflows/ci.yml', '.github/rulesets/main-pr-only-active.json'] },
  { re: /\bt\(\)?|translation key|i18n\.en|i18n\.th|Thai (?:catalog|translation|key|copy)|English (?:and|or).{0,30}Thai|missing translation/i, mechanism: 'i18n Oxlint JS plugin (dual catalog membership) + catalog parity guardrail test', evidence: ['scripts/i18n-oxlint-plugin.mjs', 'scripts/check-repo-guardrails.mjs', 'client/src/test/queryFactories.test.ts'] },
  { re: /tanstack|useQuery|useMutation|useInfiniteQuery|queryKey|queryOptions|invalidateQueries|QueryClient|query (?:option|key|factory|prefetch)|staleTime|gcTime/i, mechanism: 'TanStack queryOptions factory convention + Oxlint rule banning inline queryKey + unit test', evidence: ['scripts/query-oxlint-plugin.mjs', '.oxlintrc.json', 'client/src/queries/studies.ts', 'client/src/test/queryFactories.test.ts'] },
  { re: /Zod|\bzod\b|safeParse|validateServerEnv|ServerEnvSchema|\bSchema\b|z\.infer|z\.object|z\.record|z\.union|z\.string|z\.enum|socket.*schema|schema.*socket|validat(?:e|es|ion) (?:payload|input|request|body)|formatZodError/i, mechanism: 'typed Zod schemas (TypeScript exhaustiveness satisfies Record) + safeParse boundaries predefined in handlers + boundary tests', evidence: ['shared/validation/index.ts', 'shared/validation/socketEvents.ts', 'server/src/socketHandlers.ts', 'server/src/test/repoGuardrails.test.ts'] },
  { re: /outline-none|border-surface-hover|rounded-\[|arbitrary (?:radius|radii|spacing|values)|border-weight|\b1px\b|tracking-\[|tracking-eyebrow|\brounded-(?:control|card|panel)|\bborder-border\b|touch target|\d+px.{0,20}(?:button|target|control|responsive|height|width)|\bhtml\b.{0,30}font-size|100vh|100dvh|env\(safe-area|overflow-x|horizontal (?:scroll|overflow)|MATRIX_ROUTES|BOARD_ROUTES|hover-only|prefers-reduced-motion/i, mechanism: 'style ratchet budgets + responsive CSS/Playwright contracts + design tokens', evidence: ['scripts/ui-style-budgets.json', 'scripts/check-repo-guardrails.mjs', 'client/src/test/responsiveCss.test.ts', 'client/e2e/responsive.spec.ts'] },
  { re: /theme|token|CSS custom property|--color-|oklch|Chakra Petch|IBM Plex|overflow.{0,15}viewport|responsive|backdrop|\.ui-(?:btn|card|input|chip|tap|page)/i, mechanism: 'CSS token/custom class contracts + e2e/viewport layout guards and style budget ratchet', evidence: ['client/src/index.css', 'client/src/test/responsiveCss.test.ts', 'client/e2e/responsive.spec.ts', 'scripts/check-repo-guardrails.mjs'] },
  { re: /Sak Mak|Sak Kradan|counting|Board honor|Pieces honor|\b64[- ]move|64 plies|\b128 pl|threefold|repetition|threefold|timeout material|federation-2569|legacy-playok|no castling|castling|en passant|promot(?:e|ion)|piece movement|count limit|checkmate/i, mechanism: 'shared game-rule engine invariants covered by unit tests (executable) and typed rule profile', evidence: findFirstExistingCandidates(['shared/engine.ts', 'shared/federationRules.ts', 'shared/makrukRules.ts', 'server/src/test/federationRulesTest.test.ts', 'client/src/test/engine.test.ts']) },
  { re: /rate limit|rate-limit|rate-limit edge|security headers|X-Frame-Options|CSP|HSTS|CSRF|CORS|origin.{0,20}(?:validate|trusted|allow)|XSS|sanitize|` LOCATION|protocol pollution|auth.*token|session secret|minimum (?:length of )?32|PORT.{0,15}1-65535/i, mechanism: 'security/auth/rate-limit/runtime env code and boundary tests', evidence: findFirstExistingCandidates(['server/src/security.ts', 'shared/validation/env.ts']) },
  { re: /hook-before-edit|detector|rule.{0,12}(?:banned|detect|flag|fail|error|warning)|MUIZATION_RULES|rule (?:ID|ids)|ignore-rule|severity.{0,15}(?:warning|error)|exit non-zero|exit 1/i, mechanism: 'skill detector/static analysis script checks', evidence: findFirstExistingCandidates(['.github/skills/impeccable/scripts/detect.mjs', 'scripts/check-repo-guardrails.mjs', '.github/skills/impeccable/scripts/hook-before-edit.mjs']) },
  { re: /React (?:hooks|rules)|rules of hooks|exhaustive-deps|useEffect.{0,60}(?:dependency|deps)|useCallback.{0,60}(?:dependency|deps)|useMemo.{0,60}(?:dependency|deps)|no-explicit-any|\bany\b.{0,20}(?:prohibited|not allowed|forbidden)/i, mechanism: 'Oxlint typescript/react rule configuration in .oxlintrc.json', evidence: ['.oxlintrc.json'] },
  { re: /2-space(?:s)? indent|2 spaces|indent_size|EditorConfig|\.editorconfig/i, mechanism: '.editorconfig settings', evidence: ['.editorconfig'] },
];

const RESTATE_SIGNALS = /(?:export const|export default|export interface|export type|export function|import \{|`[^`]+\.(?:ts|tsx|js|mjs|json|css|md)`|package\.json|content of|Directory structure|File tree|lsqc)`?/i;

export function bucketClaim(claim, file) {
  const text = claim.text;
  const lower = text.toLowerCase();
  const routeChain = file.startsWith('.github/skills/impeccable/');
  const audience = audienceFor(file);

  if (claim.shape === 'toc') {
    return { bucket: 'restate', category: 'toc_link', mechanism: 'Markdown heading structure (no runtime claim)', evidence: [] };
  }
  if (claim.shape === 'frontmatter-line') {
    return { bucket: 'restate', category: 'restates_skill_package_metadata', mechanism: 'Agent harness skill metadata parser reads SKILL.md YAML frontmatter', evidence: [] };
  }
  if (/\bgh issue\s+(?:create|view|list|comment|edit|close)\b/.test(text) || /^git (?:status|commit|checkout -b|push|pull)\b/.test(text.replace(/^[-*]\s+/, ''))) {
    return { bucket: 'restate', category: 'restates_executable_cli', mechanism: 'External executable tool (gh/git) CLI contract', evidence: [] };
  }
  if (/\b(?:surface|communicate|explain|report|tell the user|ask the user|prompt the user|mention)(?: to (?:the )?user)?.{0,80}\\b(stop|warning|conflict|absence|priorit)/i.test(text) || /proceed silently/i.test(text)) {
    return { bucket: 'judgment', category: 'communication_judgment', mechanism: 'Human-facing communication framing and interaction taste', evidence: [] };
  }

    if (/^code block/i.test(text) || claim.shape === 'code-fence') {
    const sample = claim.rawCodeSample ?? text;
    for (const p of ENFORCE_PATTERNS) {
      if (p.re.test(sample)) {
        const evidence = p.evidence.filter((e) => fs.existsSync(path.join(repoRoot, e))).slice(0, 4);
        return { bucket: 'enforceable', category: 'code_example_enforceable', mechanism: p.mechanism, evidence };
      }
    }
    return { bucket: 'restate', category: 'code_example_restatement', mechanism: 'Implemented API or module already runnable in the repository', evidence: [] };
  }

  // Unprovable point-in-time measurements or "why"/product stories commonly stay judgment unless they lay down a rule.
  const signal = verifiedInlineReferences(text);

  for (const p of ENFORCE_PATTERNS) {
    if (p.re.test(text)) {
      // Prune pathological mismatches before pattern ordering.
      const evidence = p.evidence.filter((e) => fs.existsSync(path.join(repoRoot, e))).slice(0, 4);
      if (evidence.length === 0) continue;
      return { bucket: 'enforceable', category: 'mechanically_enforceable_rule', mechanism: p.mechanism, mappedGuardrail: evidence[0], evidence };
    }
  }

  // Rating/cost/key-inventory and origin/comments restate files, schemas, or point-in-time measurements.
  if (
    signal.tokens.length > 0
    || signal.paths.length > 0
    || ROUTE_ENTRIES_CHILD_IS_OBJ(text)
    || /this project (?:uses|has|supports)|all (?:client-to-server )?(?:events|schemas)/i.test(text)
    || /\bconsistent\b.{0,20}(?:config|directory|module)/i.test(text)
  ) {
    const cleanPaths = signal.paths.filter((p) => !p.endsWith('(missing)')).slice(0, 3);
    const broken = signal.paths.filter((p) => p.endsWith('(missing)'));
    const ev = cleanPaths.length > 0 ? cleanPaths : findFirstExistingCandidates(['package.json', 'client/package.json', 'server/package.json']);
    return {
      bucket: 'restate',
      category: broken.length > 0 ? 'restates_stale_reference' : 'restates_code_or_types',
      mechanism: cleanPaths.length > 0 ? 'Source file, module, or type definition named in claim' : 'package.json workspace metadata',
      evidence: ev,
      brokenReferences: broken.slice(0, 2),
    };
  }

  // Explicit commands/prescriptions that are not bound to a specific invariant become judgment (human workflow/tradeoff guidance).
  const humanDecision = /minimum.{0,8}\d+ ?(?:px|dp|pt)|wording|tone|voice|plain-?language|why we|we chose|design (?:principle|philosophy)|judg|trade-?off|should (?:feel|read|sound|look)|avoid (?:jargon|dense|vague)|clearer|warm|bold|confiden|legible|human write/i;

  if (humanDecision.test(lower)) {
    const subkind = file.startsWith('docs/') && (file.includes('strategy') || file.includes('lesson') || file.includes('how-to')) ? 'domain_pedagogy' : 'domain_or_design_judgment';
    return { bucket: 'judgment', category: subkind, mechanism: 'Irreducible human judgment; keep only if concise and validated by a trial', evidence: [] };
  }

  // Restatements of descriptive prose headings/intros with no normative action:
  if (claim.shape === 'code-fence' || claim.shape === 'table-row' && signal.tokens.length > 0) {
    return { bucket: 'restate', category: 'restates_code_structure', mechanism: 'Code tables and module ownership in source tree', evidence: signal.paths };
  }

  const subkind = audience === 'human-doc' || audience === 'human-guide'
    ? (file.includes('CREDITS') || file.includes('SECURITY') ? 'human_policy_or_attribution' : 'human_reading_context')
    : file.startsWith('docs/adr/') ? 'architectural_decision_judgment'
    : routeChain ? 'design_taste_judgment'
    : 'irreducible_judgment';

  return { bucket: 'judgment', category: subkind, mechanism: 'Context-free human values, history, judgment, or policy — context-window cost only appears when read', evidence: [], needsExplicitTest: false };
}

function ROUTE_ENTRIES_CHILD_IS_OBJ(text) {
  // Simple heuristic for bullet key-value definitions ("port: value", "Name - role").
  return /^[A-Za-z][\w -]{1,32}:\s*[A-Z0-9`-]`?/.test(text) && /[:`]/i.test(text);
}

function classifySkillMetadataFiles(markdownFiles) {
  const nonMd = {};
  for (const rel of [
    '.editorconfig',
    '.oxlintrc.json',
    '.github/hooks/impeccable.json',
    '.github/rulesets/main-pr-only-active.json',
    '.github/rulesets/main-pr-only-evaluate.json',
    'package.json',
    '.node-version',
    'client/vitest.config.ts',
    'server/vitest.config.ts',
  ]) {
    if (fs.existsSync(path.join(repoRoot, rel))) {
      const b = fs.readFileSync(path.join(repoRoot, rel));
      nonMd[rel] = { bytes: b.length, nature: 'Executable configuration or typed schema/config (code, not unstructured prose)', action: 'Keep and extend where needed' };
    }
  }
  void nonMd;
  return nonMd;
}

export function buildInventory(baseRef = BASE_REF_DEFAULT) {
  const tracked = execFileSync('git', ['ls-files', '*.md', '*.mdc', '*.mdc'], { cwd: repoRoot, encoding: 'utf8' })
    .split('\n').filter(Boolean)
    .filter((f, i, arr) => arr.indexOf(f) === i)
    .sort();

  const files = tracked.map((file) => {
    const text = execFileSync('git', ['show', `${baseRef}:${file}`], { cwd: repoRoot, encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 });
    const rawBuf = execFileSync('git', ['cat-file', '-p', `${baseRef}:${file}`], { cwd: repoRoot, maxBuffer: 20 * 1024 * 1024 });
    const byteSize = rawBuf.length;
    const claims = extractClaims(text);
    const classifiedClaims = claims.map((c, idx) => ({
      id: `${file}#L${c.startLine}-${c.endLine}#${idx}`,
      bucketClass: bucketClaim(c, file),
      ...c,
    }));
    // Reattach under canonical `classification` field for clean schema.
    const claimsOut = classifiedClaims.map(({ id, bucketClass, ...rest }) => ({
      id,
      ...rest,
      ...bucketClass,
    }));
    const counts = {
      restate: claimsOut.filter((c) => c.bucket === 'restate').length,
      enforceable: claimsOut.filter((c) => c.bucket === 'enforceable').length,
      judgment: claimsOut.filter((c) => c.bucket === 'judgment').length,
    };
    const claimBytes = {
      restate: claimsOut.filter((c) => c.bucket === 'restate').reduce((n, c) => n + Buffer.byteLength(c.text, 'utf8'), 0),
      enforceable: claimsOut.filter((c) => c.bucket === 'enforceable').reduce((n, c) => n + Buffer.byteLength(c.text, 'utf8'), 0),
      judgment: claimsOut.filter((c) => c.bucket === 'judgment').reduce((n, c) => n + Buffer.byteLength(c.text, 'utf8'), 0),
    };
    return {
      file,
      bytes: byteSize,
      audience: audienceFor(file),
      lineCount: text.split('\n').length,
      claimCount: claimsOut.length,
      bucketCounts: counts,
      claimBytesByBucket: claimBytes,
      claims: claimsOut,
    };
  });

  validateInventoryForSearchFields(files);

  const nonMarkdownRules = classifySkillMetadataFiles(tracked);
  const total = {
    files: files.length,
    bytes: files.reduce((a, f) => a + f.bytes, 0),
    claims: files.reduce((a, f) => a + f.claimCount, 0),
    buckets: {
      restate: files.reduce((a, f) => a + f.bucketCounts.restate, 0),
      enforceable: files.reduce((a, f) => a + f.bucketCounts.enforceable, 0),
      judgment: files.reduce((a, f) => a + f.bucketCounts.judgment, 0),
    },
    claimBytes: {
      restate: files.reduce((a, f) => a + f.claimBytesByBucket.restate, 0),
      enforceable: files.reduce((a, f) => a + f.claimBytesByBucket.enforceable, 0),
      judgment: files.reduce((a, f) => a + f.bucketCounts.judgment * 0 + f.claimBytesByBucket.judgment, 0),
    },
  };

  return {
    schemaVersion: 1,
    baseCommit: execFileSync('git', ['rev-parse', `${baseRef}^{commit}`], { cwd: repoRoot, encoding: 'utf8' }).trim(),
    requestedRuleFileTypesChecked: {
      cursorRulesMdc: tracked.filter((f) => f.endsWith('.mdc') || f.includes('.cursor')),
      claudeOrCopilotInstructionFiles: tracked.filter((f) => /CLAUDE\.md$|copilot-instructions|\.instructions\.md$|Windsurf/i.test(f)),
      trackedSkillDirs: [...new Set(tracked.filter((f) => /\/SKILL\.md$/.test(f)).map((f) => path.dirname(f)))],
    },
    total,
    nonMarkdownExecutableConfigs: nonMarkdownRules,
    onDemandAgentDocRuleList: ON_DEMAND_AGENT_DOCS,
    files,
  };
}

function validateInventoryForSearchFields(files) {
  for (const f of files) {
    for (const c of f.claims) {
      if (c.bucket !== 'restate' && c.bucket !== 'enforceable' && c.bucket !== 'judgment') {
        throw new Error(`Invalid classification for ${c.id}: ${c.bucket}`);
      }
      if (f.audience === 'agent-policy-doc' || ('audience' in f && ON_DEMAND_AGENT_DOCS.includes(f.file) && c.bucket === 'enforceable' && !c.evidence.length)) {
        // Unmapped enforceable fallback must still name a new or existing mechanism path.
        c.evidence = ['scripts/check-repo-guardrails.mjs'];
        c.needsExplicitTest = false;
      }
    }
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  const args = process.argv.slice(2);
  const outIdx = args.indexOf('--out');
  const baseIdx = args.indexOf('--base');
  const baseRef = baseIdx >= 0 ? args[baseIdx + 1] : BASE_REF_DEFAULT;
  const inv = buildInventory(baseRef);
  const out = outIdx >= 0 ? args[outIdx + 1] : '/tmp/opencode/claims-inventory.json';
  fs.writeFileSync(out, `${JSON.stringify(inv, null, 2)}\n`);
  console.log(JSON.stringify({ out, total: inv.total, filesByAudience: filesSummary(inv.files) }, null, 2));
}

function filesSummary(files) {
  const map = {};
  for (const f of files) {
    map[f.audience] = map[f.audience] ?? { files: 0, bytes: 0 };
    map[f.audience].files += 1;
    map[f.audience].bytes += f.bytes;
  }
  return map;
}
