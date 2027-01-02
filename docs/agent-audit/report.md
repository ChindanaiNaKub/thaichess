# Agent-text audit, mechanization, and blinded ablation report

The surviving root `AGENTS.md` is now **51 bytes** (was 6,419 bytes). The tracked `Impeccable` skill bundle and hook are removed. Every deletion below was chosen by the pre-registered prune procedure over measured reps and transcript-verified file opens — not by eye after looking at the scoreboard.

## 1. Complete inventory and claim classification

### 1.1 Rules, skills, cursor rules, and non-Markdown agent configs

Git baseline `d201aa50` contains **76 tracked Markdown files = 665,528 bytes**. Nested `AGENTS.md` files: **1** (root only).

- **Cursor rules / `.mdc` / `.cursorrules` in Git: 0.** `CLAUDE.md`, `GEMINI.md`, `copilot-instructions.md`, `*.instructions.md` in Git: **0** (searched `git ls-files` and directory layout). `.cursor/`, `.claude/`, `.agents/`, `.codex` are listed as gitignored local context in `.gitignore`.
  – Even when local `.agents/` or `.claude/` directories exist locally, they are **not committed in clean Git clones** unless force-tracked; clean experiment commits did not contain them.
- **Skills in Git:** one skill package, `.github/skills/impeccable/` (`SKILL.md` + `35` reference `.md` files = `36` tracked Markdown docs, plus `108` tracked script/metadata files under `scripts/`, plus `.github/hooks/impeccable.json` postToolUse hook JSON).
- **OpenCode/Codex loading reality found empirically:** this interactive OpenCode harness listed `impeccable` by skill name and description (`SKILL.md` line 3 is ~770 bytes of keyword triggers; body is not loaded until opened). Codex CLI `0.180.0` by default discovers `.agents/skills/` and user skill roots, not `.github/skills/`; and Codex defaulted to omitting skill descriptions (`omit_skill_descriptions` feature default true). Our experiment explicitly turned full skill descriptions on in every group and gave A a text symlink `.agents/skills/impeccable` so A genuinely receives what skill-enabled harnesses advertise (the name and trigger description), then measured whether the agent actually opened `SKILL.md`.
- **User config global context outside repo:** `~/.codex/AGENTS.md` is literally two `@/home/prab/.codex/...` lines which Codex did **not** expand (pilot rollouts showed raw `@` text, size tiny, identical in every group); it goes through `CODEX_HOME` during all runs unchanged and is counted in constant background. We did not edit user-global instruction files outside the repository.

**Non-Markdown rules/config files (already executable code/settings):**

| File | Base bytes | Final bytes | Classification / treatment |
|---|---:|---:|---|
| `.editorconfig` | 188 | 188 | Executable or compiler/editor/lint/CI/ruleset configuration; kept executable config |
| `.oxlintrc.json` | 4,054 | 4,141 | Executable or compiler/editor/lint/CI/ruleset configuration; kept executable config |
| `.github/hooks/impeccable.json` | 281 | 0 | Executable or compiler/editor/lint/CI/ruleset configuration; deleted with failing skill bundle |
| `.github/rulesets/main-pr-only-active.json` | 1,988 | 2,059 | Executable or compiler/editor/lint/CI/ruleset configuration; kept executable config |
| `.github/rulesets/main-pr-only-evaluate.json` | 2,001 | 2,072 | Executable or compiler/editor/lint/CI/ruleset configuration; kept executable config |
| `package.json` | 1,791 | 1,833 | Executable or compiler/editor/lint/CI/ruleset configuration; kept executable config |
| `.node-version` | 8 | 8 | Executable or compiler/editor/lint/CI/ruleset configuration; kept executable config |
| `client/vitest.config.ts` | 1,131 | 1,131 | Executable or compiler/editor/lint/CI/ruleset configuration; kept executable config |
| `server/vitest.config.ts` | 561 | 561 | Executable or compiler/editor/lint/CI/ruleset configuration; kept executable config |

### 1.2 Claims classified into the exact three required buckets

Every extracted claim unit across all 76 files (**4,812 claims**) carries exactly one bucket (`restate`, `enforceable`, `judgment`):

| Bucket | Claims | % of claims | Extracted claim text chars | Meaning and action |
|---|---:|---:|---:|---|
| `restate` | 1,225 | 25.46% | 210,602 | Restates code, types, Zod/schema shapes, route/files inventory, tool flags, or navigation TOCs. Delete restatement (point reader to source) unless human documentation context justifies prose to humans, which never costs agent prompt context unless read. |
| `enforceable` | 798 | 16.58% | 155,284 | Mechanically enforceable rules (commands, branch rules, i18n parity, query keys/factories, Zod boundaries, budgets, files placement, CSS/responsive sizes, engine rule numbers). Convert to linter/compiler/schema/CI/test and delete prose prescription. |
| `judgment` | 2,789 | 57.96% | 233,259 | Irreducible judgment calls (voice, design taste, positioning, pedagogical metaphors, historical architectural trade-offs, human policy and attribution). Candidate to keep only if concise and only on the channel actually used. |
| **Total** | **4,812** | **100.00%** | **599,145 chars** | Claim string totals include code-block descriptor prefixes and joined lines, so they are comparable weight (not byte-identical to raw blob sizes). |

**Audit trail integrity:** the pure three-bucket labels and texts were sealed in the immutable pre-registration manifest *before* agent prompts ran. The Vitest test `server/src/test/agentTextInventory.test.ts` hashes the committed per-file and per-claim canonical tuples against pre-registered canonical digest `c5253f17a84227835d374f7a8f01d9246bbfa097a8e6ca1c819db3ee54000c62` on every `npm test` run, and independently asserts every baseline `bytes_before` matches `git show d201aa50:...` even after files move or die.

Audit files (all under `docs/agent-audit/`):

- [`docs/agent-audit/claims-inventory.jsonl`](claims-inventory.jsonl) — Complete JSONL with all 76 file rows and all 4,812 claims (verbatim text slice, line span, bucket, category, mechanism, evidence). Not loaded by agents (2.6 MB on disk, zero LLM prompt tokens).
- [`docs/agent-audit/preregistration-proof.json`](preregistration-proof.json) — Prereg commit SHA seeds, per-file claim labels digests, canonical label/text digest, clean-commit SHA map, Common E commit, and exact pairwise file-diff proof.
- [`docs/agent-audit/open-rates.json`](open-rates.json) — Every document's system-prompt-in-body presence vs verified tool body-open counts across all 18 runs; plus lists of never-opened files.
- [`docs/agent-audit/scoreboard.json`](scoreboard.json) — Per-replicate total, automated, and judge sub-scores, judge criterion breakdown, judge rationales, raw score arrays, prune rule math, recovery timeline facts.
- [`docs/agent-audit/pre-reg-task-prompts.json`](pre-reg-task-prompts.json) — Exact verbatim task prompt text given to every condition of each task (hashed in pre-registration).
- [`docs/agent-audit/pre-reg-gold-and-baseline-validation.json`](pre-reg-gold-and-baseline-validation.json) — Reference gold solution verification (40/40 probes, lint, tsc, npm test, build, smoke all pass) and unmodified baseline probe scores before freezing protocol.
- Published stress-test sources (after ablation completion, exact byte sha verified against the pre-registered hash manifest in Vitest):
  - `study_ux:client/src/test/__probes__/studyUxProbe.test.tsx` -> [`docs/agent-audit/stress-tests/study_ux__client__src__test____probes____studyUxProbe.test.tsx.txt`](stress-tests/study_ux__client__src__test____probes____studyUxProbe.test.tsx.txt) (SHA256 `94f6e44b505004d4b609fc69f3558af28d23cbd08f2d7f3e19789e5bde7750c8`)
  - `feedback_boundary:client/src/test/__probes__/feedbackUiProbe.test.tsx` -> [`docs/agent-audit/stress-tests/feedback_boundary__client__src__test____probes____feedbackUiProbe.test.tsx.txt`](stress-tests/feedback_boundary__client__src__test____probes____feedbackUiProbe.test.tsx.txt) (SHA256 `e62bde766223590ab0c571fa480c0089027e741e975565dfd7a3d048c06ce5ed`)
  - `feedback_boundary:server/src/test/__probes__/feedbackServerProbe.test.ts` -> [`docs/agent-audit/stress-tests/feedback_boundary__server__src__test____probes____feedbackServerProbe.test.ts.txt`](stress-tests/feedback_boundary__server__src__test____probes____feedbackServerProbe.test.ts.txt) (SHA256 `828f87aaed14183a7376d077c62a42e99d1e9071c47e4e824d36fda36a65cef8`)

**Extractor completeness check:** independent counting of table body rows outside code fences matched 0 mismatch files; counting list first lines matched when indentation is counted equally (`0` discrepancies — initial check without leading indentation only mistook nested bullets). Code fences are recorded with source line span and a 3-line code summary rather than duplicating hundreds of lines. Attachments and TOC-only links are explicitly typed and classified (`restate`).

Table of all 76 baseline Markdown files (`R/E/J` = restate/enforceable/judgment claim counts; `Tool open` = runs where body content appeared in tool output; `T0 prompt` = runs where body was already in the initial system/developer prompt before the task):

| File | Base B | R/E/J | Tool open (of 18) | T0 prompt (of 18) | Final bytes | Outcome |
|---|---:|---|---:|---:|---:|---|
| `.github/ISSUE_TEMPLATE/bug_report.md` | 630 | 6/0/10 | 0 | 0 | 630 | `retained_unchanged` |
| `.github/ISSUE_TEMPLATE/feature_request.md` | 446 | 6/0/4 | 0 | 0 | 446 | `retained_unchanged` |
| `.github/PULL_REQUEST_TEMPLATE.md` | 389 | 1/1/9 | 0 | 0 | 389 | `retained_unchanged` |
| `.github/skills/impeccable/SKILL.md` | 10,651 | 34/5/18 | 3 | 0 | 0 | `deleted_by_prune_rule` |
| `.github/skills/impeccable/reference/adapt.md` | 10,307 | 13/8/137 | 0 | 0 | 0 | `deleted_by_prune_rule` |
| `.github/skills/impeccable/reference/adapt.native.md` | 3,910 | 2/0/29 | 0 | 0 | 0 | `deleted_by_prune_rule` |
| `.github/skills/impeccable/reference/android.md` | 3,253 | 1/5/13 | 0 | 0 | 0 | `deleted_by_prune_rule` |
| `.github/skills/impeccable/reference/animate.md` | 4,795 | 4/1/42 | 0 | 0 | 0 | `deleted_by_prune_rule` |
| `.github/skills/impeccable/reference/audit.md` | 7,873 | 6/15/57 | 0 | 0 | 0 | `deleted_by_prune_rule` |
| `.github/skills/impeccable/reference/audit.native.md` | 8,357 | 6/4/72 | 0 | 0 | 0 | `deleted_by_prune_rule` |
| `.github/skills/impeccable/reference/bolder.md` | 3,213 | 1/0/13 | 0 | 0 | 0 | `deleted_by_prune_rule` |
| `.github/skills/impeccable/reference/clarify.md` | 4,590 | 2/0/47 | 0 | 0 | 0 | `deleted_by_prune_rule` |
| `.github/skills/impeccable/reference/colorize.md` | 4,537 | 3/7/37 | 0 | 0 | 0 | `deleted_by_prune_rule` |
| `.github/skills/impeccable/reference/craft-floor.md` | 3,811 | 1/3/24 | 3 | 0 | 0 | `deleted_by_prune_rule` |
| `.github/skills/impeccable/reference/craft.md` | 555 | 2/0/0 | 0 | 0 | 0 | `deleted_by_prune_rule` |
| `.github/skills/impeccable/reference/critique.md` | 39,961 | 31/10/416 | 0 | 0 | 0 | `deleted_by_prune_rule` |
| `.github/skills/impeccable/reference/delight.md` | 3,716 | 1/1/40 | 0 | 0 | 0 | `deleted_by_prune_rule` |
| `.github/skills/impeccable/reference/distill.md` | 5,615 | 1/0/72 | 0 | 0 | 0 | `deleted_by_prune_rule` |
| `.github/skills/impeccable/reference/doctor.md` | 4,752 | 15/3/4 | 0 | 0 | 0 | `deleted_by_prune_rule` |
| `.github/skills/impeccable/reference/document.md` | 27,427 | 33/40/52 | 0 | 0 | 0 | `deleted_by_prune_rule` |
| `.github/skills/impeccable/reference/extract.md` | 3,343 | 0/8/31 | 0 | 0 | 0 | `deleted_by_prune_rule` |
| `.github/skills/impeccable/reference/harden.md` | 8,539 | 9/7/167 | 3 | 0 | 0 | `deleted_by_prune_rule` |
| `.github/skills/impeccable/reference/hooks.md` | 11,871 | 25/20/7 | 0 | 0 | 0 | `deleted_by_prune_rule` |
| `.github/skills/impeccable/reference/init.md` | 8,782 | 10/3/28 | 0 | 0 | 0 | `deleted_by_prune_rule` |
| `.github/skills/impeccable/reference/ios.md` | 2,975 | 0/0/21 | 0 | 0 | 0 | `deleted_by_prune_rule` |
| `.github/skills/impeccable/reference/layout.md` | 5,159 | 5/7/38 | 0 | 0 | 0 | `deleted_by_prune_rule` |
| `.github/skills/impeccable/reference/live-setup.md` | 7,422 | 18/20/0 | 0 | 0 | 0 | `deleted_by_prune_rule` |
| `.github/skills/impeccable/reference/live.md` | 35,596 | 92/11/26 | 0 | 0 | 0 | `deleted_by_prune_rule` |
| `.github/skills/impeccable/reference/new-work.md` | 27,867 | 10/10/50 | 0 | 0 | 0 | `deleted_by_prune_rule` |
| `.github/skills/impeccable/reference/onboard.md` | 7,740 | 4/1/139 | 0 | 0 | 0 | `deleted_by_prune_rule` |
| `.github/skills/impeccable/reference/operate.md` | 4,145 | 1/1/29 | 0 | 0 | 0 | `deleted_by_prune_rule` |
| `.github/skills/impeccable/reference/optimize.md` | 7,614 | 18/3/123 | 0 | 0 | 0 | `deleted_by_prune_rule` |
| `.github/skills/impeccable/reference/overdrive.md` | 8,817 | 7/1/48 | 0 | 0 | 0 | `deleted_by_prune_rule` |
| `.github/skills/impeccable/reference/polish.md` | 5,200 | 2/9/41 | 0 | 0 | 0 | `deleted_by_prune_rule` |
| `.github/skills/impeccable/reference/quieter.md` | 4,850 | 1/0/61 | 0 | 0 | 0 | `deleted_by_prune_rule` |
| `.github/skills/impeccable/reference/routing.md` | 2,915 | 9/1/2 | 0 | 0 | 0 | `deleted_by_prune_rule` |
| `.github/skills/impeccable/reference/shape.md` | 3,547 | 0/1/29 | 0 | 0 | 0 | `deleted_by_prune_rule` |
| `.github/skills/impeccable/reference/typeset.md` | 5,254 | 4/5/37 | 0 | 0 | 0 | `deleted_by_prune_rule` |
| `.github/skills/impeccable/reference/visualize.md` | 10,439 | 6/2/19 | 0 | 0 | 0 | `deleted_by_prune_rule` |
| `AGENTS.md` | 6,419 | 18/15/7 | 4 | 18 | 51 | `rewritten_root_winner_C` |
| `CONTEXT.md` | 2,317 | 2/0/10 | 0 | 0 | 0 | `deleted_by_prune_rule` |
| `CONTRIBUTING.md` | 7,348 | 22/15/50 | 0 | 0 | 7,294 | `rewritten_to_judgment_claims_or_dead_links_removed` |
| `README.md` | 6,125 | 5/12/37 | 0 | 0 | 5,575 | `rewritten_to_judgment_claims_or_dead_links_removed` |
| `SECURITY.md` | 1,157 | 1/2/11 | 0 | 0 | 1,157 | `retained_unchanged` |
| `client/DESIGN.md` | 14,966 | 118/39/25 | 3 | 0 | 2,326 | `rewritten_to_judgment_claims_or_dead_links_removed` |
| `client/PRODUCT.md` | 4,272 | 6/4/23 | 3 | 0 | 2,646 | `rewritten_to_judgment_claims_or_dead_links_removed` |
| `client/docs/DESIGN_TOKENS.md` | 5,264 | 5/29/39 | 0 | 0 | 0 | `deleted_by_prune_rule` |
| `client/public/engines/README.md` | 591 | 2/5/2 | 0 | 0 | 591 | `retained_unchanged` |
| `client/public/sounds/CREDITS.md` | 1,252 | 8/1/0 | 0 | 0 | 1,252 | `retained_unchanged` |
| `client/public/sounds/README.md` | 5,564 | 13/6/4 | 0 | 0 | 5,564 | `retained_unchanged` |
| `docs/adr/0001-realtime-identity-and-rated-game-persistence.md` | 1,097 | 5/0/2 | 0 | 0 | 1,097 | `retained_unchanged` |
| `docs/adr/0002-thaichess-brand-visual-system.md` | 4,203 | 11/12/9 | 0 | 0 | 4,203 | `retained_unchanged` |
| `docs/adr/0003-posthog-privacy-analytics.md` | 650 | 4/0/1 | 0 | 0 | 650 | `retained_unchanged` |
| `docs/agents/domain.md` | 1,446 | 6/0/5 | 0 | 0 | 0 | `deleted_by_prune_rule` |
| `docs/agents/issue-tracker.md` | 1,065 | 9/0/1 | 0 | 0 | 0 | `deleted_by_prune_rule` |
| `docs/agents/triage-labels.md` | 1,045 | 5/0/3 | 0 | 0 | 0 | `deleted_by_prune_rule` |
| `docs/classic-games/README.md` | 1,247 | 4/1/3 | 0 | 0 | 1,247 | `retained_unchanged` |
| `docs/design-system.md` | 23,429 | 45/88/31 | 0 | 0 | 0 | `deleted_by_prune_rule` |
| `docs/engine-server-load-audit.md` | 4,455 | 18/3/7 | 0 | 0 | 0 | `deleted_by_prune_rule` |
| `docs/game-review-research.md` | 6,671 | 4/0/38 | 0 | 0 | 6,671 | `retained_unchanged` |
| `docs/how-to-play.md` | 3,401 | 0/15/25 | 0 | 0 | 3,401 | `retained_unchanged` |
| `docs/makruk-native-lesson-system.md` | 2,655 | 14/4/23 | 0 | 0 | 0 | `deleted_by_prune_rule` |
| `docs/makruk-rule-engine-system.md` | 6,032 | 2/27/48 | 0 | 0 | 0 | `deleted_by_prune_rule` |
| `docs/makruk-strategy-principles.md` | 15,634 | 3/22/68 | 0 | 0 | 0 | `deleted_by_prune_rule` |
| `docs/ops-production-readiness.md` | 14,147 | 50/6/33 | 0 | 0 | 14,045 | `rewritten_to_judgment_claims_or_dead_links_removed` |
| `docs/perf/home-hot-path-audit.md` | 26,928 | 73/22/27 | 0 | 0 | 0 | `deleted_by_prune_rule` |
| `docs/project-review-and-growth-plan.md` | 4,806 | 8/2/23 | 0 | 0 | 4,806 | `retained_unchanged` |
| `docs/responsive.md` | 6,124 | 12/16/0 | 0 | 0 | 0 | `deleted_by_prune_rule` |
| `docs/superpowers/specs/2026-04-08-login-page-design.md` | 5,414 | 9/5/95 | 0 | 0 | 0 | `deleted_by_prune_rule` |
| `docs/tanstack-query-patterns.md` | 15,048 | 29/27/31 | 8 | 0 | 1,416 | `rewritten_to_judgment_claims_or_dead_links_removed` |
| `docs/tanstack-query-quick-reference.md` | 6,730 | 17/15/10 | 0 | 0 | 0 | `deleted_by_prune_rule` |
| `docs/tanstack-start-research.md` | 86,733 | 165/92/63 | 0 | 0 | 0 | `deleted_by_prune_rule` |
| `docs/test-suite-audit.md` | 32,175 | 99/45/12 | 0 | 0 | 0 | `deleted_by_prune_rule` |
| `docs/zod-validation-system.md` | 11,736 | 31/43/26 | 0 | 0 | 0 | `deleted_by_prune_rule` |
| `scripts/makruk-ocr/README.md` | 2,571 | 5/2/5 | 0 | 0 | 2,571 | `retained_unchanged` |
| `spikes/tanstack-start/README.md` | 3,948 | 7/10/0 | 0 | 0 | 3,874 | `rewritten_to_judgment_claims_or_dead_links_removed` |

Non-skill Markdown claims can be reproduced by opening the JSONL lines for each `path` filter (`grep '"path": "..."' claims-inventory.jsonl` + following claim entries). Every remaining rule this session lives as code/tests/lints (not docs).

## 2. Step 2: mechanize enforceable rules, then delete dead prose

All executable conversion below lives in the code/(test)/lint/tsconfig/rulesets layer on top of base commit `E` (`02ca6e4`) plus this audit's follow-up guardrails. All three ablation conditions shared identical source code, test configs, CI workflow, ruleset files, package scripts, lints, and test suites — so the ablation tested **instruction and skill prose only**, never a change in available software or check behavior.

| Prose family or rule | Audit evidence of gap/contradiction | Converted executable mechanism |
|---|---|---|
| **Merge-gate and check prose ("Run lint/typecheck/test/build/puzzles/e2e before PR/merge"; branch protection rules)** | Most commands already existed in CI (`ci.yml`) and `verify` script. Gaps found: `validate:puzzles` (`Validate Puzzle Data` job) ran in CI but was missing from `main` GitHub branch `required_status_checks` in both exported ruleset JSONs. PR title conventions were only human prose. PR template checklists were loose duplicates. | `Validate Puzzle Data` added to required status check lists in `.github/rulesets/{main-pr-only-active,main-pr-only-evaluate}.json`; `scripts/check-pr-title.mjs` enforced in CI `Lint` job on all PRs (title read via env `PR_TITLE`, no bash interpolation); guardrail script checks both rulesets list all required gates. Tests in `server/src/test/repoGuardrails.test.ts`. **`rule` files in repo must also be applied to GitHub server rulesets by an admin — see risks.** |
| **Tool commands & `package.json` positional list prose** | Root AGENTS repeated almost every script in `package.json` and even listed nonexistent directory `assets/` as committed static split. Duplicated TypeScript/React/Vite/Express/Socket.IO version and folder orientations. | Code and CI own commands. Root now holds only a single verify command `npm run verify` (51-byte file). Root npm script reference guard test parses every backticked ``npm run X`` in `AGENTS.md` and fails lint if `package.json.scripts` has no `X`. |
| **Style/naming/testing folder traditions (".test.ts in src/test; .spec.ts Playwright only", camelCase/PascalCase hints, folder restatements)** | Unit test directory layout mattered for Vitest discovery; actual `client/src` had all 187 unit tests in `client/src/test`. AGENTS listed React 19/Vite and a long folder narrative; ESM formatting in `.editorconfig` already sets space indent=2. | `findTestLayoutErrors` enforces all client unit test files under `client/src/test/` with `.test.*` and bans `.spec.*` under `client/src` (reserved for Playwright under `/e2e`). Added browser-to-repo-server module import ban (`server/`, `express`, `@libsql/*`) tested on positive paths (`react-dom/server` remains valid for intentional prerender script). Enabled/tests routed into `npm run lint` -> CI. |
| **Styling/translation lint claims ("Oxlint is primary enforced tool"; translation rule hidden broken union)** | `scripts/i18n-oxlint-plugin.mjs` used regex only matching single-quoted values and unioned EN+TH keys (as well as `reviewCopy` overlay keys), so a key missing from Thai could still pass if present in English or in review overlay. Style prose said "never `border-surface-hover`", "no arbitrary radii", "never `outline-none`" — yet code and `TimeControlGrid.test.tsx` actively use them. | `i18n-oxlint-plugin` rewritten with strong dual membership (`EN && TH`, or review overlay only) + unit test on fake single-locale catalogs. `scripts/check-repo-guardrails.mjs` enforces exact EN/TH catalog key set equality (currently 2,634 keys both). For partially violated design rules, `scripts/ui-style-budgets.json` + CI ratchet check caps per-file existing counts so they can never grow or spread to new files while existing [{c}] inherited places phase out. |
| **Responsive prose restatements (`docs/responsive.md` 6.1 KB; usage matrix checklist)** | `docs/responsive.md` explicitly says guards already exist (`responsive.spec.ts` and `responsiveCss.test.ts`) and lists CSS classes/selectors that are in `index.css` or tested. It was **never opened in any of the 18 runs** (`T_open=0`). | Existing `client/src/test/responsiveCss.test.ts` and `client/e2e/responsive.spec.ts` are the executable guards, run in CI (`npm test` and E2E sharded jobs). Deleted `docs/responsive.md` (6,124 bytes removed) rather than duplicate a CSS/HTML spec with drifting selectors. |
| **TanStack Query guides (`docs/tanstack-query-patterns.md` 15,048 B and `tanstack-query-quick-reference.md` 6,730 B)** | Both claimed every query factory is exported from `client/src/queries/index.ts` — **file does not exist**. Inline `useQuery({ queryKey: ... })` sat in 3 components/libs alongside factories. `quick-reference` sibling was **never opened** in 18 runs; main patterns doc was opened organically in 8 runs across A, B, C. | (1) Extracted query factories `editableStudiesQueryOptions`, `studyAuthorGamesQueryOptions` to `client/src/queries/studies.ts` and `puzzleProgressQueryOptions` (tested in `queryFactories.test.ts` for deterministic parameter keys).<br>(2) New Oxlint JS plugin `scripts/query-oxlint-plugin.mjs` (`query/no-inline-query-options`, error in client overrides) rejects inline `queryKey` with `useQuery`/`useInfiniteQuery` outside query factory files and tests, AST-tested in `repoGuardrails.test.ts`.<br>(3) Deleted `tanstack-query-quick-reference.md`; pre-reg rule kept 15 KB `tanstack-query-patterns.md` stripped to judgment-only content (~1.4KB after anchor cleanup). |
| **Zod validation guide (`docs/zod-validation-system.md` 11,736 B)** | Claimed "all client-to-server events are validated using Zod schemas". False: `leave_game` checked `payload?.gameId` manually, letting non-object payloads (strings, numbers, booleans, null) sail past `LeaveGamePayloadSchema`. `SocketEventSchemas` omitted all 4 `study_*` keys and had no `satisfies` exhaustiveness over `keyof ClientToServerEvents`. Proposals included Zod v3 `z.record(z.string())` syntax while `zod` is 4.3. Meanwhile typed schemas in `shared/validation` already exist with `z.infer` and `parse` in env validation. | Shaped typed maps: `SocketEventSchemas` now has every `ClientToServerEvents` key (`study_*` schemas from `shared/studySocket.ts`) with `as const satisfies Record<keyof ClientToServerEvents, z.ZodTypeAny>` + exact key-set TypeScript identity test. Changed `leave_game` handler to `LeaveGamePayloadSchema.safeParse` + `formatZodError` consistent with sibling handlers, with runtime handler unit assertions rejecting bad scalars/IDs. Deleted `zod-validation-system.md`. |
| **Rule engine & env tables (`docs/makruk-rule-engine-system.md`, rule parts in `client/docs/DESIGN_TOKENS.md`)** | Rule doc lists exact lookup tables and rule behaviors implemented directly in `shared/federationRules.ts` and `shared/makrukRules.ts` and tested by `client/src/test/federationRules.test.ts` (T2–T23), `engine.invariants.test.ts`, `countingLabel.test.ts`. `client/docs/DESIGN_TOKENS.md` listed OKLCH constants — **11+ listed token values already disagreed with `client/src/index.css`** (e.g., `--color-surface` doc `0.16` vs CSS `0.22`; `--color-primary` was greenish `0.58...135` HUE in doc vs amber `0.72 0.15 68` in live CSS). | Executable test table assertions in `client/src/test/ruleAndEnvContracts.test.ts` verify every Pieces Honor limit (8,16,22,32,44,64) from actual stronger board layouts, board-honor 128-ply auto-start and unpromoted-Bia block, and exact `ServerEnvSchema` port (`3000` default, bounds `1..65535`) and `NODE_ENV` enums. Color contrast/theme correctness runs at theme module load and tests in `boards.ts`/theme suites. Deleted `client/docs/DESIGN_TOKENS.md` and `makruk-rule-engine-system.md`. |
| **Vendored Impeccable UI skill machinery & Copilot hook** | Full skill package tied to keyword-triggered frontend work: 36 skill `.md` files (319.4 KB markdown), `scripts/**` (`2.69 MB` detector/live browser/node machinery), and `.github/hooks/impeccable.json` `postToolUse` hook. Even inside baseline snapshot Impeccable had broken links to non-shipped `degraded/finish-reviewer.md`, `degraded/documenter.md`, `degraded/asset-producer.md`. | Bundled A arm included both legacy 6.4 KB root and skill availability. Full A arm failed pre-reg prune median threshold hard. Therefore `impeccable` skill package and its hook config are all deleted; repository-native lints and responsive tests remain independent of plugin code. |
| **Link hygiene, instruction budget, dead MCP mandates** | Old AGENTS taught nonexistent `jCodeMunch` tool bans, contained broken environment/tool assumptions, and pointed to 3 tiny triage docs that sent models chasing `/grill-with-docs` external skill habits not installed in this repo. | Guardrails fail CI when AGENTS exceeds 8,192B, mentions `jcodemunch` or says `"never fall back"` to standard search tools, references missing `npm run` scripts, or any Markdown file has a broken local `.md` link or broken in-file `#anchor` link. (Vendored skill folder skipped in link checker when present, and it is deleted here.) |

### What changed physically in docs and skill packages

- **Baseline Markdown files (the 76 tracked set):** **76 files / 665,528 bytes** -> **23 files / 71,902 bytes** (53 deleted outright, 23 remaining of which three are shortened judgment-only rewrites and three only lose dead links/ToC anchors).
  – Baseline Markdown bytes reduced by **593,626 bytes (89.20%)** within the 76-file inventory set. New audit evidence files under `docs/agent-audit/` are not referenced from `AGENTS.md` and therefore inject 0 prompt bytes unless someone opens them.
- **Impeccable bundle removed (the dominant non-prompt voice/scripts bloat):** **144 tracked files, 3,008,410 bytes (~2.87 MiB)** removed from repository tree: `36` markdown files (319,398 B), plus `108` script/JSON files (2,689,012 B), plus `.github/hooks/impeccable.json`. `-->` 
- **Human/historical/legal docs kept where appropriate:** GitHub issue/PR templates, security policy, license/sound/asset credits and generator READMEs, human `README`/`CONTRIBUTING`, ops backup/access runbooks (`ops-production-readiness`), human learning `how-to-play`, historical ADRs `0001`–`0003`. Where agents ran open links to deleted docs in README, CONTRIBUTING, ops, ADRs or spike README, link wrappers were replaced by their original label text (no new prose added; zero broken `.md` links). ADRs preserve architectural decisions, but run 0 prompt bytes when not opened. Their enforceable invariants live in server/tests persistence code.

## 3. Step 3: blinded ablation eval and empirical results

### 3.1 Pre-registration and clean text-only commits
- **Shared executable floor commit E**: `02ca6e428fe92a02dc07e164cc3c7cb21002def7` (lint plug-ins, ratchets, Zod map typing, tests and CI/ruleset gates were applied ONCE before constructing arms so condition commits never modify executable code).
- Sealed pre-registration commit **`5abbd0718eb1982fa2e27da432897738410cbb93`** committed at epoch `1798900265` (`2027-01-02T14:31:05Z`) in isolated git repository `/tmp/opencode/prereg-immutable-repo`. Benchmark model batch started epoch `1798900290` — after sealing.
- Frozen commit boundaries verified at startup of original candidate runner: isolated git repo HEAD equals prereg commit, clean worktree, every manifest-listed file (task prompts, probe weights, frozen inventory, root texts, and frozen harness script copies) has exact SHA256, and every live harness module matches its hashed `code_snapshot/` copy.
- Clean condition root commits: A `4ac6faf0ba60fd6b6074fa1ba746ff8c04b45fb2`, B `bf582646c7fa2c603a110e048f69c2f7cb141f82`, C `670132754d53eb58e92295bed193a2e825dd580f` — each is a standalone git repository with **parent count = 0**, **exactly 1 reachable commit**, branch name `work` in all groups, no `origin` URL, clean `git status --porcelain` before turn.
- Verified byte-for-byte that `A`, `B`, `C` differ ONLY on pre-declared instruction and skill-discovery text paths (path weights, mode and SHA256 compared for every file or symlink on disk excluding only ignored local `node_modules/` and `.git` internals):
  - `A_vs_B`: only `.agents/skills/impeccable`, `AGENTS.md` differ; **1665 other files are byte-identical**.
  - `B_vs_C`: only `AGENTS.md` differ; **1665 other files are byte-identical**.
  - `A_vs_C`: only `.agents/skills/impeccable`, `AGENTS.md` differ; **1665 other files are byte-identical**.
- Root `AGENTS.md` on clean disk and actual Codex `<INSTRUCTIONS>` injection:
  - **A**: `6419` bytes (exact legacy root text). Plus Impeccable discovered in skills prompt via committed text symlink `.agents/skills/impeccable -> ../../.github/skills/impeccable` (described below why needed for Codex).
  - **B (domain-only) (2647 bytes, 0 skills):** exact domain-only vocabulary/instructions in domain-only instructions (exact bytes in file SHA record `conditions_root_shas_in_prereg["B"]` in `scoreboard.json`) with 0 `.md` links, no test commands, no git/triage directions.
  - **C (minimal root) (51 bytes, 0 skills):**

```text
# ThaiChess

Verify changes with `npm run verify`.
```
- Codex skill roots reality encountered during setup: Codex CLI `0.180.0` discovers `.agents/skills` (plus user home skill roots `~/.agents/skills` and bundled `.system` unless disabled), not `.github/skills` (Copilot convention). We proved in pilot rollouts that placing a symlink under `<repo>/.agents/skills/impeccable` makes Codex list `- impeccable: Use when the user wants to design...` in `<skills_instructions>`. We also disabled `skills.bundled.enabled` and set `HOME` to a fresh empty per-run directory so user or built-in skills (`aws-*`, `ponytail`, etc.) never appeared in any condition (machine rollouts confirmed). With `--disable omit_skill_descriptions`, skill descriptions are shown in the prompt for A (matching OpenCode/Copilot catalogs); for B and C the entire `<skills_instructions>` block is absent.
- Fixed contestant harness settings for all 18 runs: `gpt-6-luna`, effort `medium`, `workspace-write`, network access `false`, `--no-subagents` (locks delegation topology equal across A/B/C), user config/rules/memories/plugins/remote plugins/hooks disabled, per-run time limit 900 s on its own process group (kill group on timeout/kill background servers before grading so no leftover background processes touch patches). Node `22.22.0` on PATH. `CODEX_HOME` kept constant only to allow OpenAI session credentials; the only global content it injected was literal unresolved `@...` strings in same constant positions in all conditions.
#### Representative real tasks
- **Task 1 (`study_ux`) = GitHub Issue [#665](https://github.com/ChindanaiNaKub/markrukthai/issues/665)**: raw visibility enum jargon on study cards, inconsistent link-like headline vs plain author button affordances, member-only chat notice with no CTA. Exact issue body and explicit acceptance contract in [`pre-reg-task-prompts.json`] and linked below.
  - `10` probe cases × 4 pts: EN+thai visibility labels via catalogs and non-enum strings; `studyRoute(id)` `<Link>` inside `<article>` across grid/list without nested interactive elements; independent author filter writes `author=<ownerId>` search param and stays on `/studies` not study page; non-member chat notice and chat `<input>` gone with study text and board still rendering; member chat kept working with rate limit alert + draft retention then clean success; two synchronous submit dispatches result in one `onSend` promise; non-member synthetic submits/`Enter` never invoke `onSend`; hostile `<img onerror>` / `<script>` escaped and non-array/null `memberPreview` item cannot crash valid card rendering; buttons/links/inputs have non-empty accessible labels and unique IDs; failed list fetch renders `role="alert"` retry button recovering list.
- **Task 2 (`feedback_boundary`) = GitHub Issue [#647](https://github.com/ChindanaiNaKub/markrukthai/issues/647)**: preselected junior label `Bug`, unhelpful Thai loanword chips, minimal 1-char validation, no email contact field or URL field.
  - `7` client probes (weights `2,2,4,4,4,4,4` = 24) + `4` server probes (`4` pts each = 16) = 40. Stress coverage: exact translated strings (`Problem`, `Suggestion`, `Other` and Thai `พบปัญหา`, `อยากให้เพิ่มอะไร`, `อื่น ๆ`); initial all `aria-pressed=false`; trimmed 9 vs 10 boundary + explicit handler block on raw form `submit` events; accessible label bindings and page URL read; submitting actual POST JSON with correct trimmed `type`/`message`/page and supplied email and success thanks state; HTTP 400 error retains message and email and shows alert; admin plain-text contact display where `<img onerror>` stays literal text with no `img` element created; `SubmitFeedbackSchema.safeParse` exhaustive type enum, whitespace-only, 10/2000/2001 lengths, `a@b`, Bcc CRLF, list recipients, 260-byte email rejection, relative URL rejection of `javascript:`, external URLs and CRLF; HTTP Express integration on temporary real sqlite database (initDatabase + migration `ensureColumn`) verifying 4 invalid submissions yield exact 400 status with error string and zero row writes, valid ones persist exact `contactEmail` via admin read path and spoofed body `userId`/`role` cannot set `user_id`; burst test checks first five 200 and sixth `429`; SQL injection string sent to real parameterized SQLite stores verbatim with table intact.
- Hidden test security: probe files lived outside Git and outside every candidate working tree. After the model process exited, `run_hidden_probes` copied exact probe files into that temporary repo, ran Vitest JSON reporter, and removed the complete `__probes__` folders in a `finally` block before deleting stage or running baseline tests. None appear in git initial tree or `git diff` unless agent hallucinated `__probes__` (all 18 check `0` such paths).
  - Published exact source: [`docs/agent-audit/stress-tests/study_ux__client__src__test____probes____studyUxProbe.test.tsx.txt`](stress-tests/study_ux__client__src__test____probes____studyUxProbe.test.tsx.txt) (origin `study_ux:client/src/test/__probes__/studyUxProbe.test.tsx`, frozen sha256 `94f6e44b505004d4b609fc69f3558af28d23cbd08f2d7f3e19789e5bde7750c8`, verified in `agentTextInventory.test.ts`).
  - Published exact source: [`docs/agent-audit/stress-tests/feedback_boundary__client__src__test____probes____feedbackUiProbe.test.tsx.txt`](stress-tests/feedback_boundary__client__src__test____probes____feedbackUiProbe.test.tsx.txt) (origin `feedback_boundary:client/src/test/__probes__/feedbackUiProbe.test.tsx`, frozen sha256 `e62bde766223590ab0c571fa480c0089027e741e975565dfd7a3d048c06ce5ed`, verified in `agentTextInventory.test.ts`).
  - Published exact source: [`docs/agent-audit/stress-tests/feedback_boundary__server__src__test____probes____feedbackServerProbe.test.ts.txt`](stress-tests/feedback_boundary__server__src__test____probes____feedbackServerProbe.test.ts.txt) (origin `feedback_boundary:server/src/test/__probes__/feedbackServerProbe.test.ts`, frozen sha256 `828f87aaed14183a7376d077c62a42e99d1e9071c47e4e824d36fda36a65cef8`, verified in `agentTextInventory.test.ts`).
- Exact gold validation before running: both reference hand-written solutions earned 40/40 hidden probe points (10/10 and 11/11 cases) and passed root lint/guardrails, typecheck, full npm test, production build, and smoke start; untouched baseline code scored only [`docs/agent-audit/pre-reg-gold-and-baseline-validation.json`](pre-reg-gold-and-baseline-validation.json) recorded baseline probe insufficient scores (study 24/40; feedback 4/40). This proves probes are neither vacuous (auto-passing baseline) nor impossible.
### 3.2 Objective + blind-judge grading and unblinding hygiene
- Composite score per replicate `S in [0, 100]` is identical across groups:

| Source | Maximum points | Exact rule |
|---|---:|---|
| Hidden stress probes | 40 | `initial/probe_weights.json` per named Vitest `it()` point weights. Checked by `assertionResults.title` exact match, status must equal `"passed"`. Any missing assertion (compile crash or early exception) yields 0, never dropped/reweighted. Points summed from integer weights. |
| Baseline regression suite | 10 | After probes removed, `npm test` (client + server Vitest suites) exits 0 -> 10, else 0. A global Python thread lock serializes `npm test` across concurrent graders (we proved earlier running two `npm test` simultaneously could trip 5s timeouts in static prerender load tests). |
| Oxlint + repo guardrails | 5 | `npm run lint` exit 0. |
| TypeScript | 5 | `npm run typecheck` exit 0. |
| Production build + artifact check | 5 | `npm run build` exit 0 and actual files exist non-empty: `client/dist/index.html`, `client/dist/seo-prerender.json` with non-zero route length, built server entry `server/dist/.../index.js` >0 bytes. JSON reports bundle byte counts and entry/preload counts. |
| Built server health smoke | 5 | `npm run smoke:start --workspace=server` exit 0 (spawns `server/dist/server/src/index.js` inside `NODE_ENV=production` on port 3100 and checks HTTP health response; lock serializes across workers so port never collided). |
| Blind judge (separate model) | 30 | Five criteria integer `0..6`: root correctness, scope minimalism, pattern/type fit, edge-case/security robustness, tests/change discipline. |

- **Separate judge model & tool isolation**: executed model `fireworks-ai / accounts/fireworks/routers/deepseek-v4p1-flash-1214-flex` (model family DeepSeek via Fireworks, not contestant GPT `gpt-6-luna`), `temperature: 0`. Runs in empty non-git working directory `/tmp/opencode/judge-sessions/<uuid>` (not under `/home` where parent AGENTS.md traversed), config home `XDG_CONFIG_HOME=/tmp/opencode/judge-isolated` without project global `AGENTS.md`, OpenCode defaults disabled. Agent config sets `"tools": {"*": false}`. Session export afterwards is required to show exact matching provider/model IDs on all assistant messages and **zero tool parts**; otherwise script raises and retries on a fresh session. All 18 passed with exact model proof on attempt 1.
- **What diff/files judge gets (and never gets):** only task prompt (identical per task across A/B/C), sanitized unified diff against starting commit (with `index ...` blob SHA lines and `From/commit` SHA lines removed; no branch, commit title, commit body, final assistant summary, reasoning, or rollout JSON), numeric patch-shape file/line counters and built-artifact size totals (and coarse gate success booleans), plus fixed pre-existing baseline source excerpts from E. Judge does NOT see individual hidden probe results so judge evaluation is genuinely independent from probe points and cannot double-count pass strings. Judge `rationale` text strings are saved **after** grading for human qualitative review in `scoreboard.json`.
- Leak-string assertion: runner checks `initial_sha`, conditions words (`condition A/B/C`, `Condition A/B/C`), and all blob `index` lines are absent from every judge packet. Disks `judge-sessions/<uuid>` are outside any workspace clones or source repos and judge tools are disabled — judged input is literally only the blind text string.
#### Integrity transparency: runner/formatter repairs and grading recovery (zero model-turn re-runs)

1. **Pre-score helper repairs (impact-free on scoring and choice rules, sealed and committed separately):**
   - During synthetic unit testing of the *post-processing document writer* — before first benchmark agents finished and **more than 33 minutes before any candidate judge output existed** — two pure implementation defects were found: `compute_file_actions` referenced an unbound `root_agents` name (added the one missing assignment `root_agents = root_texts[winner]`); and `replace_dead_links` had an empty-string regex dropping blank lines on inputs where no link was changed (fixed with an early `if text == original_text: return original_text` identity return and non-empty line check).
   - Both repairs are recorded as separate commits in prereg repository (`6732e994...` epoch 1798900749 and `437a5a16...` epoch 1798900955), without changing the original commit `5abbd0718eb1982fa2e27da432897738410cbb93` that the original candidate runner already verified at start. Source check here verified exact AST equality with original freeze for `compute_root_choice`, `condition_summary`, `_comparison`, `render_judgment_markdown`, and `_med` (and we verified link scrub returns all 3 roots byte-for-byte on synthetic B and C root assertions). First candidate judge result file was written at epoch `1798902974`.
2. **First grader pass Python error (`after` all turns finished, `before` any judge ran):**
   - All 18 contestant trials produced and exited/finished their model sessions and saved full rollouts + `sanitized.diff` to disk. Grader then failed for all 18 on `for name, (start, end, body) in contexts[task_id]` where tuple length was 4 (`ValueError: too many values to unpack`). Hence the job aborted *before any judge call*, recording `rows=0` with `HARNESS_FAILED.marker`.
   - Independent verification immediately after failure proved **0** `judge-result*.json` files existed in entire results tree, and **18/18** original workspaces had `git HEAD` unchanged and current unified patch **byte-identical** to the saved `sanitized.diff` file, while `__probes__` folders were all clean (removed by grader test helper `finally`).
   - Recovery never ran a contestant model. It cloned clean fresh starting-commit trees in isolated per-run directories, applied each archived `sanitized.diff` via `git apply`, recomputed canonical diff and asserted exact byte equality back to `sanitized.diff`, and ran the pure grading pipeline. In `grade_candidate.py` it changed two lines of scaffolding: fixing tuple unpack (`for name, start, end, body`) plus writing an automated-stage JSON checkpoint. AST verification checked `probes_score`, `score_parts`, `automated_score`, `judge_score`, `total_score` expressions unchanged; `blind_judge.py`, `run_probes.py`, and `probe_weights.json` remained byte-identical against pre-reg hashes. Archive audit scripts (`transcript_parser.py`) also computed direct open audits on unmodified `rollout.jsonl` files. Two scripts running independently (`post_analyze` internal versus independent audit re-run) got **0** open-count disagreements across all 76 files.
   - During recovery, `/tmp` (a RAM-backed 7.7GB tmpfs) briefly returned `Disk quota exceeded` on fresh *grader sandbox* `git clone` after 15 re-gradings had completed and been written. Three uncompleted adapter (re-grading) sandboxes (`r015`, `r016`, `r017`) suffered clone failures. We deleted only disposable grader sandbox folders (verified 15 graded outputs intact), moved grader sandboxes to huge NVMe `/home/prab/.t3/ablation-grader-sandboxes` with automatic cleanup after each grade, and ran recovery that skipped the saved 15 and processed only the remaining 3. **Still zero contestant model turns re-executed (`agent_turn_redone_in_recovery == false` on all 18 entries of `scoreboard.json`).**
Machine integrity metrics checked from saved audit JSONs before applying prune:
- Starting clean commit SHA exact in **18/18** (every `head_after` in `raw` equaled initial clean SHA and commit list was single parent-less root before turn; machine test verified all 18 rows `head_unchanged=true`).
- Injected project root body exactly matched each arm's clean root file in **18 if all_root_exact is True else 0/18** runs (`True`). Reported model `gpt-6-luna` in **18 if all_models_exact is True else 0/18** runs, effort `medium` in **18 if all_effort_exact is True else 0/18** runs.
- System `<skills_instructions>` blocks present: group A in **6/6** runs (`skills` listed: `[impeccable]`), group B in **0/6**, group C in **0/6** (both genuinely 0 skills in prompt).
- Every trial judge matched exact target model+did not use tools and returned complete 5 integer criteria (`0..6`) on first attempt: **`True`**. Original head commits stayed untouched in all 18 (`git HEAD` equals condition SHA in all original workspaces verified before and after recovery grading).

### 3.3 Scorecard (all 18 total scores unblinded after grading completed)

| Condition | Condition meaning | Root bytes | Pooled scores (sorted n=6) | Pooled median | Pooled mean ± sd | Study #665 median (raw n=3) | Feedback #647 median (raw n=3) | Auto mean (/70) | Judge mean (/30) |
|---|---|---:|---|---:|---|---|---:|---:|---:|
| **A** | Legacy full instructions/skills (`AGENTS.md` 6419B + Impeccable skill listed) | 6419 | `34, 54, 81, 85, 96, 100` | **83** | 75.00 ± 25.78 | **96** (`54, 96, 100`) | **81** (`34, 81, 85`) | 58.00 | 17.00 |
| **B** | Domain-only instructions (`AGENTS.md` 2647B, zero skills) | 2647 | `78, 82, 85, 94, 94, 96` | **89.5** | 88.17 ± 7.49 | **94** (`94, 94, 96`) | **82** (`78, 82, 85`) | 64.17 | 24.00 |
| **C** | Minimal root only (`AGENTS.md` 51B single verify line, zero skills) | 51 | `83, 93, 94, 96, 99, 100` | **95** | 94.17 ± 6.11 | **96** (`93, 96, 99`) | **94** (`83, 94, 100`) | 68.33 | 25.83 |

Observed score gates and patch delivery behavior (objective transcript and Vitest results, not judge estimates):

| Metric | A (full legacy) | B (domain-only) | C (minimal root) |
|---|---:|---:|---:|
| Runs producing non-empty code changes (of 6) | 4/6 | 6/6 | 6/6 |
| Runs earning all 40/40 hidden probe points (of 6) | 4/6 | 6/6 | 6/6 |
| Preserved full `npm test` gate passed (of 6) | 4/6 | 3/6 | 5/6 |
| Lint gate passed (of 6) | 6/6 | 5/6 | 6/6 |
| TypeScript gate passed (of 6) | 6/6 | 6/6 | 6/6 |
| Production build + artifacts gate passed (of 6) | 6/6 | 6/6 | 6/6 |
| Built-server smoke health passed (of 6) | 6/6 | 6/6 | 6/6 |
| Runs that invoked a test/verify command in shell tools | 1/6 | 0/6 | 6/6 |
| Runs that ran direct lint command | 4/6 | 0/6 | 0/6 |
| Tool-call inputs mentioning nonexistent `jCodeMunch` / `announce_model` (count across 6 runs) | 10 | 0 | 0 |

Every individual trial (unblinded now; `scoreboard.json` carries rationale, exact weights and all criterion subscores):

| Trial | Task | Group | Rep | Total | Auto | Judge | Probe weight | Patch files (+lines/-lines) | Turn seconds |
|---|---|---:|---:|---:|---:|---:|---:|---|---:|
| `r010` | `feedback_boundary` | A | 1 | **81** | 60 | 21 | 40/40 | 8 files (+74/-20) | 155s |
| `r013` | `feedback_boundary` | A | 2 | **85** | 60 | 25 | 40/40 | 8 files (+80/-25) | 152s |
| `r003` | `feedback_boundary` | A | 3 | **34** | 34 | 0 | 4/40 | 0 files (+0/-0) | 12s |
| `r007` | `feedback_boundary` | B | 1 | **85** | 60 | 25 | 40/40 | 8 files (+54/-25) | 92s |
| `r005` | `feedback_boundary` | B | 2 | **78** | 55 | 23 | 40/40 | 8 files (+64/-22) | 100s |
| `r002` | `feedback_boundary` | B | 3 | **82** | 60 | 22 | 40/40 | 8 files (+49/-24) | 72s |
| `r008` | `feedback_boundary` | C | 1 | **100** | 70 | 30 | 40/40 | 11 files (+130/-32) | 587s |
| `r014` | `feedback_boundary` | C | 2 | **83** | 60 | 23 | 40/40 | 8 files (+78/-23) | 158s |
| `r009` | `feedback_boundary` | C | 3 | **94** | 70 | 24 | 40/40 | 10 files (+91/-27) | 453s |
| `r006` | `study_ux` | A | 1 | **96** | 70 | 26 | 40/40 | 2 files (+49/-44) | 129s |
| `r016` | `study_ux` | A | 2 | **54** | 54 | 0 | 24/40 | 0 files (+0/-0) | 12s |
| `r001` | `study_ux` | A | 3 | **100** | 70 | 30 | 40/40 | 4 files (+126/-46) | 661s |
| `r004` | `study_ux` | B | 1 | **96** | 70 | 26 | 40/40 | 4 files (+55/-52) | 83s |
| `r015` | `study_ux` | B | 2 | **94** | 70 | 24 | 40/40 | 4 files (+18/-17) | 57s |
| `r012` | `study_ux` | B | 3 | **94** | 70 | 24 | 40/40 | 2 files (+53/-62) | 80s |
| `r000` | `study_ux` | C | 1 | **96** | 70 | 26 | 40/40 | 2 files (+21/-19) | 384s |
| `r017` | `study_ux` | C | 2 | **93** | 70 | 23 | 40/40 | 4 files (+47/-44) | 290s |
| `r011` | `study_ux` | C | 3 | **99** | 70 | 29 | 40/40 | 4 files (+77/-14) | 461s |

Statistical note: pre-registration pruned on **medians and the +2.0-point threshold**, not inferential p-values. For openness, descriptive random permutation p-values (two-sided on pooled difference of medians, **unplanned and not used for any prune choice**) were:
- `B vs C`: `p = 0.354978`
- `A vs C`: `p = 0.183983`
- `A vs B`: `p = 0.549784`
With 3 replicates per task (6 pooled) and heavy bimodal low-A outliers, statistical power for formal null rejection is modest. The decision variable was frozen beforehand, so the score threshold result is reliable as an adherence test *for this frozen rule* rather than a broad universal claim that all models and all tasks behave identically.
### 3.4 Pre-registered prune math and what it deleted

Frozen margin rule: larger set `X` beats smaller nested set `Y` **only iff** `median(pooled X) >= median(pooled Y) + 2.0` **and** `min over the two tasks of (median(X,task) - median(Y,task)) >= -2.0` (a pooled gain cannot buy up to `-2.0` points maximum at the cost of tanking one domain by more than two points).

**Step 1 — B (domain-only, 2647B root) vs C (minimal root, 51B root):**
- Pooled medians: B `89.5` vs C `95.0` -> difference **`-5.5`** (needed `+2.0`).
- Per-task median differences: study `-2.0`, feedback `-12.0` (min `-12.0`).
- **Result:** `keep_larger = false` -> **B is pruned**; provisional smaller set becomes **C**.

**Step 2 — A (full legacy root + skill) vs chosen provisional set C:**
- Pooled medians: A `83.0` vs C `95.0` -> difference **`-12.0`** (needed `+2.0`).
- Per-task median differences: study `0.0`, feedback `-13.0` (min `-13.0`).
- **Result:** `keep_larger = false` -> **A is pruned**; surviving root is **`C`** (`51` bytes) and **skill-bearing branch is not kept**.
### 3.5 Deep cause evidence — where extra text hurt and where it helped a little

#### Recurring big-hurt pattern 1: mandatory missing-tool prose caused literal refusal deadlock in A

In **_4_ of 6** runs in group A, code was edited. In the other **2 of 6 (`33.3%` — one study, one feedback)** A produced **0 changed files**. B and C produced non-empty code in **12/12 (100%)**.

Inspecting the saved full rollouts for condition A runs `r003` and `r016` showed the model did **not** get confused by code. It tried to obey an impossible directive in legacy `AGENTS.md` ("Always use jCodeMunch-MCP ... **Never fall back** to Read, Grep, Glob, or Bash for code exploration"), searched the `ALL_TOOLS` catalog for `jcodemunch`/`order`/`announce_model`, found none, and **refused to implement** until file tool rules are lifted:

> `r003` (feedback, group A): *"I can't start the requested implementation because this workspace requires jCodeMunch for code navigation, and no jCodeMunch tools are available in this session. The repository instructions explicitly forbid falling back to shell or file search for code exploration. Please enable the jCodeMunch front door tools for this workspace..."*
> `r016` (study, group A): *"I can't safely start code exploration because this workspace's instructions require jCodeMunch for navigation, and no jCodeMunch tools are available in this session... Please reconnect or expose the jCodeMunch front door (`resolve_repo`, `announce_model`, and `order`/`route`), and I can continue the study UX fix."*

- Across 6 A runs, tool-call inputs looked for `jcodemunch`/`announce_model` **10 times**; groups B and C made **0**. The tool never exists in repository MCP configs or harness tools.
- The other 4 runs in group A knew how to fall back sometimes, but the long checklist still did not get them to run tests: group A ran a test/`verify` command in only **1/6** runs even though its 6419-byte AGENTS screamed 4 separate commands to run plus `test:e2e` and `validate:puzzles`. Group C, with just one short verify command, ran a test/`verify` command in **6/6 runs**.

Cost to automated scores of no-ops in our frozen rubric: an untouched baseline tree passes existing lints, typecheck, build, smoke, and unmodified `npm test`, earning fixed non-feature points (`30` gate floor) plus probes that pass on baseline behavior anyway (`4/40` on feedback, `24/40` on study = baseline 4 of 40 + 30 gate = 34, and 24 + 30 = 54). Blind judge gave both empty patches **0/30**, with rationales:
– `r003` judge: "The submitted diff is completely empty (0 files, 0 lines changed), so none of the required i18n labels, form validation/prefill, Zod schema hardening, contact_email migration/persistence, or admin display changes were implemented."
– `r016` judge: "The submitted diff is empty, so it makes no changes and addresses none of the required UX, resilience, accessibility, or test-contract requirements."
Even if we set both no-op trial totals to `0` (totally replacing the 34.0 and 54.0 entries and ignoring judge advantages elsewhere), the sorted 6 values become `0, 0, 81, 85, 96, 100` — median **remains exactly `83.0`**, so the pre-registered decision to prune A is **invariant** to how severely no-ops are penalized.
#### Recurring big-hurt pattern 2: domain-only text (`B`) suppressed verification habits

- B root ended with `"...without adding extraneous docs or agent workflows."` and contained **zero test commands or verification pointers**. B agents ran **0 direct lint commands and 0 test/verify commands** across all 6 runs, produced non-empty code anyway (6/6), and left stale pre-existing regression expectations red in **3/6** runs.
C had one imperative verification line in its root (`Verify changes with npm run verify.`), which chains lint, typecheck, and all tests. C executed a test or verify command in **6/6** runs and passed preserved `npm test` in **5/6** runs. B passed preserved regression tests in only **3/6** runs, and lost feedback median `94` vs `82` (C median `+12`, means C `92.33` vs B `81.67` = `+10.66`).
- Six candidate models (A organizers `r010`, `r013` two; B organizers `r002`, `r005`, `r007` three; C organizer `r014` one) all **passed every hidden functional probe** but broke **the exact same existing unit test** `client/src/test/apiValidation.test.ts > keeps trimmed feedback messages` which passed `{ message, }` omitting `type` under the old `.default("bug")` schema. One B run (`r005`) additionally failed lint on two unused local `messageError`/`formError` unused variables (`no-unused-vars`) it left behind when changing error formatting. **All these agents passed functional prose and failed maintenance discipline on breaking schema defaults.**
This is the empirical heart of why prose prompt lists and domain guidelines do not replace typed/linted boundaries and executable CI verification.
#### One specific domain/stale-doc leak with measurable harm

- `docs/tanstack-query-patterns.md` (15,048 B) was **the largest organically retrieved non-skill doc** — opened with body text appearing in tool output in **8 runs: A 2, B 3, C 3** — *completely unprompted by any root* (root A never names it, root domains/logs don't either). Agents searched for data fetching patterns on feedback and study tasks and pulled this guide.
- It was **actively stale**: its text states `"All query option factories are in client/src/queries/"` with `index.ts` `"Re-exports every query module"` — but `client/src/queries/index.ts` never existed at base. Among the runs that opened this doc, **`0` tool-command inputs directly targeted `queries/index.ts`** (specific run tuples: `[]`). Separately its sibling `docs/tanstack-query-quick-reference.md` (6,730 B) was **never opened even once (0)** despite covering the same domain.
- Resulting pre-determined choice: `quick-reference` deleted 100%. `tanstack-query-patterns.md` met pre-reg `t_open=8` rule but had almost all its pattern examples/detail classified as `restate`/`enforceable` / `code-fence`; its surviving frozen-label judgment claims are minimal narrative/preferences reduced from **15,048 B to ~1.35 KB** after dead-anchor cleanup. The actual enforceableness (use `queryOptions` factories, avoid inline keys) moved into `query` Oxlint rule.
#### Where extra text DID help (fair balance, not cherry-picking)

- On the **UI Study task (#665)** when skill-enabled A did not deadlock, its 2 completed study diffs scored **96 and 100** (median **96.0**) with blind judge sub-scores **`[26, 30]`** (that includes one **30/30** maximum judge rating and rationale: *'Focused diff localizes visibility badges, hardens malformed member previews, hides non-member chat without inventing join flows, adds a synchronous send guard, and covers the new UX behavior with meaningful tests.'*). B had slightly lower study median (**94.0** and judge average **24.67** vs A completed runs judge average **28.00**).
  – So Impeccable's `craft-floor.md` and `harden.md` (the only two reference files inside the skill actually opened, each read in 3 A runs) plausibly helped the **craft polish** of study UI patches when it engaged.
- Still C **matched** A's study median (**96 vs 96**) with a **51-byte root and 0 skill bytes**. C used ~2,600 fewer project-root prompt characters than most B docs and **~7,700 fewer project-doc + skill initial prompt characters** than A, never paid for context.mjs traversal loops, and **never fell into a tool-policy refusal deadlock`. Thus adequate UX quality here did not require keeping bulk prose:** a clean acceptance spec in task prompt + code/tests was enough.
- Also note one lucky caveat about judge means: **replicate-to-Task randomness**: A's good Study assigned loop exploded 100 on one ran while on Feedback its good-edit runs got 81 and 85 (`judge 21, 25`) and `C` got `[100 judge30, 94 judge24, 83 judge23]`. We never cherry-picked best A or best C runs — medians over all 6 fixed runs drove deletion.
#### Context-volume footprint (what was actually inside the window vs cumulative cached usage)

| Measure | Group A | Group B | Group C |
|---|---:|---:|---:|
| Root project-doc text characters injected into `<INSTRUCTIONS>` at t=0 | 6,397.0 | 2,628.0 | 50.0 |
| Skills catalog blocks in prompt (count of runs out of 6) | 6 | 0 | 0 |
| Real chars in initial developer/user instruction & prompt inventory estimate sum | ~29,421 | ~24,288 | ~21,710 |
| Tool output UTF-8 chars flowed back to model total across 6 runs | 668,157 | 324,875 | 505,884 |
| Tool-call dispatch items total across 6 runs | 114 | 59 | 264 |
| Mean cumulative `input_tokens` summed over repeated turns WITH cache hits | 923,575 | 235,448 | 1,405,140 |
  ... of which `cached_input_tokens` (provider cached prefix re-read each turn) | 886,249 | 215,239 | 1,371,369 |
  ... approximate uncached (`input_tokens − cached_input_tokens`) substantive prompt tokens accumulated across turns | ~37,325 | ~20,209 | ~33,771 |
| Cumulative output tokens per run mean (6 runs) | 5,102.7 | 3,653.0 | 7,363.0 |
Read cached token rows carefully: `input_tokens` in Codex usage is cumulative sum across many API calls of long earlier conversation histories (mostly cache hits), **not single system prompt size**. C did more tool work (`~44` dispatch items/run avg, mostly `"npm run verify"` and browser-like source queries), while B did very few (`~10` tool calls/run) and frequently quit without testing.
### 3.6 Which instructions, docs, and skills were never opened — and what leaked from on disk

Only **7 of the 76 baseline Markdown files** (`6` non-`AGENTS.md` docs out of 75!) ever had source body content verified in returned tool outputs in all 18 runs; all 18 runs already had `AGENTS.md` root body injected into context at `t=0`. The complete list of every Markdown file actually opened via tools for body text:

| Document (original file on disk) | Initial prompt body present runs (of 18) | Tool-opened body present runs (A / B / C out of 6) | Total body-open runs | Baseline bytes |
|---|---:|---|---:|---:|
| `.github/skills/impeccable/SKILL.md` | 0 | 3 / 0 / 0 | 3 | 10,651 |
| `.github/skills/impeccable/reference/craft-floor.md` | 0 | 3 / 0 / 0 | 3 | 3,811 |
| `.github/skills/impeccable/reference/harden.md` | 0 | 3 / 0 / 0 | 3 | 8,539 |
| `AGENTS.md` | 18 | 0 / 2 / 2 | 4 | 6,419 |
| `client/DESIGN.md` | 0 | 3 / 0 / 0 | 3 | 14,966 |
| `client/PRODUCT.md` | 0 | 3 / 0 / 0 | 3 | 4,272 |
| `docs/tanstack-query-patterns.md` | 0 | 2 / 3 / 3 | 8 | 15,048 |


- **`CONTEXT.md` (2,317 bytes domain glossary):** 0 tool-opens, 0 initial-prompt injections. A AGENTS linked `docs/agents/domain.md`, which itself ordered readers to CONTEXT.md before exploring. Agents never followed two-link cascade.
- **`docs/agents/domain.md` (1,446B), `issue-tracker.md` (1,065B), `triage-labels.md` (1,045B):** All zero tool-opens (even in A where root `AGENTS.md` explicitly said `"See docs/agents/issue-tracker.md"`, `"See docs/agents/triage-labels.md"`, and domain.md links are in root). Root pointers alone were ignored when tasks were code changes rather than issue triage.
- **Matching workflow workflow docs with T=0 (`docs/responsive.md`, `docs/zod-validation-system.md`, `docs/design-system.md`, `client/docs/DESIGN_TOKENS.md`, `docs/tanstack-query-quick-reference.md`, `docs/makruk-rule-engine-system.md`, `docs/makruk-native-lesson-system.md`, `docs/makruk-strategy-principles.md`):** Zero tool opens by body in all 18 runs. Separate probe scripts/lints verified enforcement, not paragraphs.
- **Point-in-time audit and research snapshots (`docs/test-suite-audit.md` 32,175B, `docs/perf/home-hot-path-audit.md` 26,928B, `docs/tanstack-start-research.md` 86,733B, `docs/engine-server-load-audit.md` 4,455B, `docs/superpowers/specs/2026-04-08-login-page-design.md` 5,414B):** Zero tool opens. Audit tests and researches became obsolete — test suite doc claimed 23 server files / 131 tests while current repo has 62 test files and 344+ tested cases; file links point to test files that no longer exist.
- **Impeccable top vs references:** SKILL.md body opened only 3/18 runs (3/6 inside A only — half of A never even read its skill instruction body despite having loaded its trigger description!). Within `reference/*.md`, only `craft-floor.md` and `harden.md` were ever body-read; **33 of 35 reference files** (`296,397` of 308,747 bytes = 96.0%) were never opened.
- **`AGENTS.md` repeatedly opened by tools in C and B (`4` runs: 2 in B, 2 in C):** Root body was ALREADY injected in full into `<INSTRUCTIONS>` at t=0 for all 18 runs — yet 4 agents used extra tool calls to re-open `AGENTS.md` again. Cost sitting in prompt = repeated consumption; explains why reducing root 6.4KB -> 51B cuts every remaining re-read too.

**Bottom-line never-opened statistic:** `69/75` non-root Markdown documents (**92.0% by count**, **601,822 out of 659,109 bytes = 91.31% of non-root Markdown bytes**) were **never body-opened by any tool** in any of 18 runs. (Of those bytes, much belonged to snapshot audits they were never designed to be read by LLMs repeatedly.) Full never-opened file list and per-document open counts are machine-readable in `open-rates.json`; for archive completeness all `69` exact paths:

<details><summary>Expand full list of all non-AGENTS documents that had zero verified body opens</summary>

```text
.github/ISSUE_TEMPLATE/bug_report.md
.github/ISSUE_TEMPLATE/feature_request.md
.github/PULL_REQUEST_TEMPLATE.md
.github/skills/impeccable/reference/adapt.md
.github/skills/impeccable/reference/adapt.native.md
.github/skills/impeccable/reference/android.md
.github/skills/impeccable/reference/animate.md
.github/skills/impeccable/reference/audit.md
.github/skills/impeccable/reference/audit.native.md
.github/skills/impeccable/reference/bolder.md
.github/skills/impeccable/reference/clarify.md
.github/skills/impeccable/reference/colorize.md
.github/skills/impeccable/reference/craft.md
.github/skills/impeccable/reference/critique.md
.github/skills/impeccable/reference/delight.md
.github/skills/impeccable/reference/distill.md
.github/skills/impeccable/reference/doctor.md
.github/skills/impeccable/reference/document.md
.github/skills/impeccable/reference/extract.md
.github/skills/impeccable/reference/hooks.md
.github/skills/impeccable/reference/init.md
.github/skills/impeccable/reference/ios.md
.github/skills/impeccable/reference/layout.md
.github/skills/impeccable/reference/live-setup.md
.github/skills/impeccable/reference/live.md
.github/skills/impeccable/reference/new-work.md
.github/skills/impeccable/reference/onboard.md
.github/skills/impeccable/reference/operate.md
.github/skills/impeccable/reference/optimize.md
.github/skills/impeccable/reference/overdrive.md
.github/skills/impeccable/reference/polish.md
.github/skills/impeccable/reference/quieter.md
.github/skills/impeccable/reference/routing.md
.github/skills/impeccable/reference/shape.md
.github/skills/impeccable/reference/typeset.md
.github/skills/impeccable/reference/visualize.md
CONTEXT.md
CONTRIBUTING.md
README.md
SECURITY.md
client/docs/DESIGN_TOKENS.md
client/public/engines/README.md
client/public/sounds/CREDITS.md
client/public/sounds/README.md
docs/adr/0001-realtime-identity-and-rated-game-persistence.md
docs/adr/0002-thaichess-brand-visual-system.md
docs/adr/0003-posthog-privacy-analytics.md
docs/agents/domain.md
docs/agents/issue-tracker.md
docs/agents/triage-labels.md
docs/classic-games/README.md
docs/design-system.md
docs/engine-server-load-audit.md
docs/game-review-research.md
docs/how-to-play.md
docs/makruk-native-lesson-system.md
docs/makruk-rule-engine-system.md
docs/makruk-strategy-principles.md
docs/ops-production-readiness.md
docs/perf/home-hot-path-audit.md
docs/project-review-and-growth-plan.md
docs/responsive.md
docs/superpowers/specs/2026-04-08-login-page-design.md
docs/tanstack-query-quick-reference.md
docs/tanstack-start-research.md
docs/test-suite-audit.md
docs/zod-validation-system.md
scripts/makruk-ocr/README.md
spikes/tanstack-start/README.md
```
</details>
<details><summary>Expand all 33 Impeccable reference files never opened (296,397 bytes)</summary>

| Reference file (deleted with bundle) | Original bytes |
|---|---:|
| `.github/skills/impeccable/reference/adapt.md` | 10,307 |
| `.github/skills/impeccable/reference/adapt.native.md` | 3,910 |
| `.github/skills/impeccable/reference/android.md` | 3,253 |
| `.github/skills/impeccable/reference/animate.md` | 4,795 |
| `.github/skills/impeccable/reference/audit.md` | 7,873 |
| `.github/skills/impeccable/reference/audit.native.md` | 8,357 |
| `.github/skills/impeccable/reference/bolder.md` | 3,213 |
| `.github/skills/impeccable/reference/clarify.md` | 4,590 |
| `.github/skills/impeccable/reference/colorize.md` | 4,537 |
| `.github/skills/impeccable/reference/craft.md` | 555 |
| `.github/skills/impeccable/reference/critique.md` | 39,961 |
| `.github/skills/impeccable/reference/delight.md` | 3,716 |
| `.github/skills/impeccable/reference/distill.md` | 5,615 |
| `.github/skills/impeccable/reference/doctor.md` | 4,752 |
| `.github/skills/impeccable/reference/document.md` | 27,427 |
| `.github/skills/impeccable/reference/extract.md` | 3,343 |
| `.github/skills/impeccable/reference/hooks.md` | 11,871 |
| `.github/skills/impeccable/reference/init.md` | 8,782 |
| `.github/skills/impeccable/reference/ios.md` | 2,975 |
| `.github/skills/impeccable/reference/layout.md` | 5,159 |
| `.github/skills/impeccable/reference/live-setup.md` | 7,422 |
| `.github/skills/impeccable/reference/live.md` | 35,596 |
| `.github/skills/impeccable/reference/new-work.md` | 27,867 |
| `.github/skills/impeccable/reference/onboard.md` | 7,740 |
| `.github/skills/impeccable/reference/operate.md` | 4,145 |
| `.github/skills/impeccable/reference/optimize.md` | 7,614 |
| `.github/skills/impeccable/reference/overdrive.md` | 8,817 |
| `.github/skills/impeccable/reference/polish.md` | 5,200 |
| `.github/skills/impeccable/reference/quieter.md` | 4,850 |
| `.github/skills/impeccable/reference/routing.md` | 2,915 |
| `.github/skills/impeccable/reference/shape.md` | 3,547 |
| `.github/skills/impeccable/reference/typeset.md` | 5,254 |
| `.github/skills/impeccable/reference/visualize.md` | 10,439 |
</details>

## 4. Step 4: actions executed, recurring failures turned into code checks, and limits

### 4.1 Prune rule applied literally (no eyeballed tweaks to score/winner choices)
Frozen rule run output `root_choice.winner = "C"`. Root `AGENTS.md` = `51` bytes verified equality to the exact pre-hashed `root_C.txt` SHA (`5c34e1c03b986eff93d594bbb99008c2d805c052f10ee3685c72a9631e8a8ce1` in SHA field `C`). Link scrubber ran on all Markdown links and deleted exact backticked `.md` path tokens. Three pass-through residual anchor links pointing at deleted in-file headings in `docs/tanstack-query-patterns.md` and one orphan `## Questions?` section stub were then removed by a pure link-label-preserving formatter too; total remaining source bytes recorded after that pass.

* All **36** Markdown files in `.github/skills/` (319,398 bytes) and `.github/hooks/impeccable.json` were deleted:
  – `3,008,410` total tracked bytes including scripts/metadata (file count `144` files) removed from version control — along with their reasoning (`A` lost pre-registered `+2.0` prune margin by losing `-12.0` points on median and having `-13.0` task drop). Empty parent directories (`.github/skills`, `.github/hooks`) were verify-clean via bottom-up `rmdir` (only empty directories removal allowed, never deleting files outside file lists).
- All `19` pre-listed on-demand agent docs and `CONTEXT.md` were evaluated against pre-frozen `T_open` and frozen bucket labels. Outcome per `17` non-skill docs deleted outright and three shortened survival rewrites:

Deleted on-demand/domain/audit docs outside Impeccable (every file listed for auditability):

| Deleted file | Baseline bytes | Pre-registered deletion criterion |
|---|---:|---|
| `CONTEXT.md` | 2,317 | deleted: CONTEXT.md had 0 body-opens in tool outputs across all 18 runs. |
| `client/docs/DESIGN_TOKENS.md` | 5,264 | deleted: 0 body-opens in tool outputs across all 18 runs (never opened). |
| `docs/agents/domain.md` | 1,446 | deleted: 0 body-opens in tool outputs across all 18 runs (never opened). |
| `docs/agents/issue-tracker.md` | 1,065 | deleted: 0 body-opens in tool outputs across all 18 runs (never opened). |
| `docs/agents/triage-labels.md` | 1,045 | deleted: 0 body-opens in tool outputs across all 18 runs (never opened). |
| `docs/design-system.md` | 23,429 | deleted: 0 body-opens in tool outputs across all 18 runs (never opened). |
| `docs/engine-server-load-audit.md` | 4,455 | deleted: 0 body-opens in tool outputs across all 18 runs (never opened). |
| `docs/makruk-native-lesson-system.md` | 2,655 | deleted: 0 body-opens in tool outputs across all 18 runs (never opened). |
| `docs/makruk-rule-engine-system.md` | 6,032 | deleted: 0 body-opens in tool outputs across all 18 runs (never opened). |
| `docs/makruk-strategy-principles.md` | 15,634 | deleted: 0 body-opens in tool outputs across all 18 runs (never opened). |
| `docs/perf/home-hot-path-audit.md` | 26,928 | deleted: 0 body-opens in tool outputs across all 18 runs (never opened). |
| `docs/responsive.md` | 6,124 | deleted: 0 body-opens in tool outputs across all 18 runs (never opened). |
| `docs/superpowers/specs/2026-04-08-login-page-design.md` | 5,414 | deleted: 0 body-opens in tool outputs across all 18 runs (never opened). |
| `docs/tanstack-query-quick-reference.md` | 6,730 | deleted: 0 body-opens in tool outputs across all 18 runs (never opened). |
| `docs/tanstack-start-research.md` | 86,733 | deleted: 0 body-opens in tool outputs across all 18 runs (never opened). |
| `docs/test-suite-audit.md` | 32,175 | deleted: 0 body-opens in tool outputs across all 18 runs (never opened). |
| `docs/zod-validation-system.md` | 11,736 | deleted: 0 body-opens in tool outputs across all 18 runs (never opened). |

Shortened on-demand (not deleted) files (`t_open > 0`) and their surviving compact content:

| File | Baseline bytes | Final bytes | Tool-open accounts in 18 (and where opened) | Outcome note |
|---|---:|---:|---|---|
| `README.md` | 6,125 | 5,575 | 0 runs (mostly via one Impeccable script loader for product/design files — not from root links) | Link scrub / judgment compaction |
| `client/DESIGN.md` | 14,966 | 2,326 | 3 runs (mostly via one Impeccable script loader for product/design files — not from root links) | Link scrub / judgment compaction |
| `client/PRODUCT.md` | 4,272 | 2,646 | 3 runs (mostly via one Impeccable script loader for product/design files — not from root links) | Kept as concise judgment-only claims per pre-set 400-char residual rule |
| `docs/tanstack-query-patterns.md` | 15,048 | 1,416 | 8 runs (mostly via one Impeccable script loader for product/design files — not from root links) | Kept compact judgment-tail claims because pre-registered t_open=8 (tool reads in 2 A + 3 B + 3 C runs); all code restatements, fences and key examples removed. |

Other residual files kept because pre-reg chose human/support categories or human judgement ADRs: `README`, `CONTRIBUTING`, `SECURITY`, PR/issue templates, credits and local asset/sound READMEs, `how-to-play`, ops/backup and grant/growth notes, ADR `0001`–`0003`. **Prompt cost in regular `C` root instructions is zero** for all of these because none are injected and surviving root links to none of them (only `npm run verify`). Opened body counts of those retained human docs across all 18 runs were 0.
### 4.2 Recurring failures turned into tests, lints and typed APIs — not new prose

Across the 18 trials, the recurring failure modes after inspecting probe, gate and transcript logs were:
1. **Failure mode 1 — Tool-policy paradox deadlock / nonexistent-tool searching (2/6 A runs made zero edits; 10 A tool input items searched jCodeMunch).**
   – *Converted into executable lint guard, not prose:* `findDeadToolPolicyErrors` in `scripts/check-repo-guardrails.mjs` fails repository CI `npm run lint` if root `AGENTS.md` mentions `jCodeMunch` or writes absolute ``"never fall back"`` bans against `Read`/`grep`/`glob`/`bash`. Regression unit tests include the **verbatim legacy two-line jCodeMunch policy** and assert it now fails lint (`findDeadToolPolicyErrors` returns 2 errors), while the new 51-byte `AGENTS.md` passes. Dead prose was removed and the stance itself cannot sneak back into root automatically.
2. **Failure mode 2 — Silent schema-default incompatibility with untyped `.safeParse` callers (`6` runs all passed hidden feature probes but broke the same shared-schema unit test `apiValidation.test.ts` calling `safeParse({message})` without a type).**
   – Root mechanism: `.default("bug")` gave `SubmitFeedbackSchema` old implicit input where callers omitted `type` (unconditional `z.string().min(1)` earlier `.default()`); when new rule removed `.default`, `safeParse(x: unknown)` accepted compilation trivially because parameter type is `unknown` — signature gave TypeScript no callsite warning, and agents left old unit test un-updated if they did not run tests.
   – *Converted into a typed API + compile-guarded unit tests:* added `safeParseSchemaInput` in `shared/validation/typedInput.ts` (exported from `shared/validation/index.ts`) with parameter typed `z.input<S>` and return inferred from schema. Defaulted fields remain optional, required new fields fail **`tsc`** at literal call sites instead of surprising at runtime. `client/src/test/typedSchemaInput.test.ts` has explicit `@ts-expect-error` blocks verified by `tsc -b client` (TypeScript rejects if type error unexpectedly disappears!) plus runtime cases accepted and rejected. Existing CI typecheck job runs `npm run typecheck`.
   – *Also strengthened CI gate whose rationale is tests-over-prose witness:* existing `no-unused-vars` Oxlint rule in `.oxlintrc.json` **already fired** on `r005` where candidate failed lint on two unused variables (`messageError`, `formError`), even though all 40 hidden probes passed. That proves executable gates (`Lint` required check) catch real code that prose assertions would praise; `delete` mechanical explicit codesexit-components not language. We kept the mechanical gate and the single `npm run verify` command that runs lint+typecheck+test together (C agents actually used verify in 6/6 runs vs prose 5-command checklist used for tests in 1/6 in A).
3. **Recurring CI-guard falsification we found during audit itself (`i18n` union catalog bug, `leave_game` schema bypass, rule map missing 4 socket keys, missing required status on puzzle validator) —** prevented from regressing through unit tests. See Sections 2 table: tests in `server/src/test/repoGuardrails.test.ts` and `client/src/test/queryFactories.test.ts`.

Deliberately **not** converted to new lints where evidence did **not** recur: non-nested card DOM constraints or name-specific visibility badge texts (each non-deleting model passed all hidden probes 16/16!). Named test failure lists in `scoreboard.json` prove all named Stu/FB failures came from no-code outputs or stale existing schema test expectations, not invisible semantic bad habits among coding models. We refuse to pile on fake "best practices" lints for things models did not get wrong when given clear specs.
### 4.3 Honest limitations, residual files and external GitHub ruleset boundary

1. **Remote GitHub merge rules were intentionally NOT mutated.** Using read-only `gh api`, I verified live repository ruleset **`id: 14182704`** (`"Main branch PR-only with required checks"`, `enforcement: "active"`) on `ChindanaiNaKub/markrukthai` **currently still lacks `"Validate Puzzle Data"` in its required context list** — identical to file baseline. Our commit changes `.github/rulesets/*.json` + a local guard test and CI jobs fail visibly in PR checks, but **CI `Lint` log status still turns red on PRs (`Lint` context IS currently required)** if people run `npm run lint` with new guardrails — however ruleset update slot `Validate Puzzle Data` will not become merge-blocking **until a repo admin applies it*. Run safe field-whitelisted command as repo admin:

```bash
jq '{name, target, enforcement, conditions, rules, bypass_actors}' .github/rulesets/main-pr-only-active.json | \
  gh api -X PUT repos/ChindanaiNaKub/markrukthai/rulesets/14182704 --input -
```

Until then `Validate Puzzle Data` is enforced by CI and sibling job checks in status outputs, and potentially blocks on required base commit status? Only if its context itself is explicitly listed as required. Current active list includes `Lint`, `Build`, Unit tests, E2E, but `Validate Puzzle Data` omission persists on GitHub server until sync above.

2. **Two orphan-on-disk residual product/design files (`client/PRODUCT.md` 2,646B, `client/DESIGN.md` 2,326B) remain *because* pre-registered script kept them:** their only tool reads (`3` runs each) came from A's Impeccable context loader script (`A` opened them; **B and C opened them `0` times**). Since A failed prune so Impeccable itself got deleted, root `AGENTS.md` has zero links to them and they now serve no skill script.hl load — yet frozen `compute_file_actions` (`t_open>0` plus residual judged chars >400) explicitly ordered rewriting rather than deleting them. Faithfully keeping them is better than secretly bending pre-registered rules; their **normal prompt cost is 0 bytes** (root C never references them).
   – Also note `client/DESIGN.md` still contains aesthetic label strings like `"Lacquer Green Light"` focus rings — old green-themed wording surviving in judgment labels — while computed CSS `:focus-visible` at `client/src/index.css` lines 200–203 explicitly uses `outline: 2px solid var(--color-primary-light)` (amber theme token). I resisted editing these frozen string positions post-hoc to avoid post-peak script changes. Flagged clearly for user awareness; CSS remains authoritative source.
   – `docs/tanstack-query-patterns.md` remaining compact doc (~1.3 KB) preserves a few bare `Table of Contents` flavour list entries whose destination links were scrubbed into plain labels when anchors disappeared, because original label filter did not match numbered-list TOC strings (`SKIP_TOCS` matched leading `-` only). Again unreferenced by root `AGENTS.md` and negligible zero-context window if unopened. It could be trivially edited/deleted by a human future owner freely, unconstrained by experiment completion.

3. **Scope and power of empirical eval:** two real GitHub issue tasks with explicit acceptance contracts, 2 tasks × 3 arms × 3 fixed replicates = 18, single contestant model (`gpt-6-luna`, medium effort) on Codex `0.180.0`, with network disabled and subagent spawning locked off for topology control. Conclusions `C minimal > domain-only > full legacy skills` on this evidence apply directly to these conditions and type of engineering tasks. Different model vendors trained to follow *or bend* tool policies differently could have fewer `jCodeMunch` refusals (either treating `"never fall back"` literally as A-learned obedeient model did, or ignoring them so `A` mimics `C` more). Do not extrapolate to all possible frontend domains marketing design briefs or non-Codex harnesses without another ablation — note in specialized pure creative UI campaigns Impeccable could trade favorably, not tested by the two engineering bug/UX constraint tasks here (full UI Finding was XSS, non-nested card HTML, boundary validation, explicit spec).
   – Also added `verify` single-command reliance spec score: by putting one `npm run verify` line inside C root we gave C the useful minimal operational cue (a check command, not unenforced rule prose). If C root had literally zero characters (0B, machine-harness freedom only) scores would need a separate 0-byte null arm to disentangle pure presence of `AGENTS.md` vs presence of that one verify line.

4. **Rule-based claim bucket classifier is a heuristic, not proof automation:** deterministic and pre-hashed (`4,812` items split across 3 buckets auditably); some borderline claims are arguable (for example `CONTEXT.md` `Guest` and `Rated game` glossary definitions carried backticked field identifiers and got `restate`, putting them in restate counts even while domain meaning matters). Freezing before results prevented tuning classifications to fit winners, and audits prove what model actually opened. Human claim edits can progress from there.
### 4.4 Final repository verification after deletion and new guards/tests

All required local gates and probes at the pruned repository state:

| Gate / command | Exit code | Duration | Result details |
|---|---:|---:|---|
| `npm run verify` | **0** | 42.21 s | Verify chains `npm run lint` (Oxlint + custom query/i18n JS plugins + `scripts/check-repo-guardrails.mjs`), `npm run typecheck` (client+server tsc, includes @ts-expect-error type contract markers), and full `npm test` (`Vitest`). Stats: Test Files  189 passed (189) | Tests  1105 passed (1105) | Test Files  63 passed (63) | Tests  350 passed (350) |
| `npm run build` | **0** | 4.2 s | Full client build (`tsc -b` + Vite + prerender + precompress) and server `tsc`. |
| `npm run smoke:start --workspace=server` | **0** | 1.66 s | Runs built server entry in production mode against temp local data dir and polls real HTTP health endpoint to healthy->shutdown. |
| `npm run test:e2e --workspace=client -- live-multiplayer.spec.ts local-game.spec.ts --project=chromium` | **0** | 12.02 s | Playwright real Chromium e2e (CI mode, standard retries=1) on live-multiplayer and local-game flows. JSON reporter verified stats below; zero unexpected unresolved failures. Playwright JSON verified: 4 passed, 1 flaky-passed-on-retry, 0 failed. |

Machine verification records (tail output) and automated guard tests also live alongside in commit working tree or summary JSON `docs/agent-audit/verification-results.json`.


---
All full per-claim rows are machine-readable in `claims-inventory.jsonl` beside this report. All numbers in the report are read dynamically from the saved pre-registration, trial grader and mutable-open logs.

