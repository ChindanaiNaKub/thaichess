# Agent-text cleanup: the short version

## What is already done

- Root `AGENTS.md` is **51 bytes**: it tells agents only to run `npm run verify`.
- Impeccable (144 skill and hook files) and every `jCodeMunch` rule are **removed**.
- Your extra permission closed the gaps: we also deleted the 5 leftover stale/orphan files — `client/PRODUCT.md`, `client/DESIGN.md`, `docs/tanstack-query-patterns.md`, `docs/game-review-research.md`, and `docs/project-review-and-growth-plan.md`.
- Result: **18 of the original 76 Markdown files remain** (**58 deleted**, 76.3%). This repo's source tree now has **19 Markdown files totalling 110634 bytes** (including this short summary). Most of those bytes are human runbooks, credits, security policy, and ADRs. Normal agent root input is only **51 bytes**.
- Root `AGENTS.md` now has a hard CI ceiling of **512 bytes**. Rules that tell agents to use nonexistent `jCodeMunch` or forbid normal search fail lint.

## Trial result (weights and rules frozen before work started)

| Tested set | Pooled median score (0–100, n=6) | Skill listed in system prompt |
|---|---:|---|
| A — old full instructions + design skill | 83.0 | `impeccable` |
| B — domain-only rules | 89.5 | none |
| C — tiny verify-only root | **95.0** | none |

Agents opened only **6 of the 75 other original Markdown files** in all 18 runs. Two A runs refused to code because `jCodeMunch` was required by `AGENTS.md` and not available as a tool. `npm run verify` passed before and after the ablation with the same repo gates.

## What you decide and do

1. **Keep and merge this branch via a PR.** Code, tests, stale-doc deletions, and root-cap guards are already in place and verified.
2. **Sync live GitHub ruleset `14182704` as admin.** Without this, `Validate Puzzle Data` still does NOT block merge on live GitHub (though CI itself runs it). Run:

```bash
jq '{bypass_actors,conditions,enforcement,name,rules,target}' .github/rulesets/main-pr-only-active.json | \
  gh api -X PUT repos/ChindanaiNaKub/markrukthai/rulesets/14182704 --input -
```

## Proof (files on disk, never injected into prompts)

The longer first draft report is kept in git history (`git show b6360620:docs/agent-audit/report.md` from commit `b6360620`). Small machine evidence stays here:

- [scoreboard.json](./scoreboard.json) — all 18 scores, sub-scores, and judge notes.
- [open-rates.json](./open-rates.json) — per-file system-prompt vs tool-open counts.
- [claims-inventory.jsonl](./claims-inventory.jsonl) — all 4,812 frozen claim labels.
- [post-prune-outcomes.json](./post-prune-outcomes.json) — immutable ablation outcome snapshot (SHA256-tested in Vitest).
- [user-approved-cleanup.json](./user-approved-cleanup.json) — your follow-up deletions kept as a separate delta, never mixed into prereg results.
