import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { describe, expect, it, vi } from 'vitest';
import type { ClientToServerEvents } from '../../../shared/types';
import { SocketEventSchemas } from '../../../shared/validation';
import { createSocketConnectionHandler, type SocketHandlerDeps } from '../socketHandlers';
import { GameManager } from '../gameManager';
import { MatchmakingQueue } from '../matchmaking';
import { OnlinePresence } from '../presence';
import { SocketRateLimiter } from '../security';
import { MonitoringStore } from '../monitoring';

interface GuardrailsApi {
  countStyleViolations: (entries: Record<string, string>) => Record<string, Record<string, number>>;
  findBudgetExcess: (counts: Record<string, Record<string, number>>, budget: { maxCounts: Record<string, Record<string, number>> }) => unknown[];
  findTestLayoutErrors: (files: string[]) => string[];
  findServerBoundaryImportErrors: (entries: Record<string, string>) => string[];
  extractCatalogKeys: (text: string) => Set<string>;
  findRulesetCheckErrors: (a: unknown, b: unknown) => string[];
  runRepositoryGuardrails: (root?: string) => { errors: string[] };
  findBrokenLocalMarkdownLinks: (entries: Record<string, string>, existsRelPath: (rel: string) => boolean) => string[];
  findRootInstructionErrors: (agText: string, availableScripts: Set<string>, maxBytes?: number) => string[];
  findBrandSpellingErrors: (enSource: string) => string[];
  findBrokenSelfAnchorLinks: (entries: Record<string, string>) => string[];
  findDeadToolPolicyErrors: (agText: string) => string[];
}

interface PrTitleApi {
  isConventionalPrTitle: (title: unknown) => boolean;
}

interface I18nPluginApi {
  isKnownCatalogKey: (key: string, catalogs: { en: Set<string>; th: Set<string>; reviewOverlay: Set<string> }) => boolean;
  extractCatalogKeys: (text: string) => Set<string>;
}

interface OxlintContext {
  filename: string;
  report: (payload: unknown) => void;
}
interface QueryPluginApi {
  rules: Record<string, { create: (context: OxlintContext) => { CallExpression: (node: unknown) => void } }>;
}

const guardrails = require('../../../scripts/check-repo-guardrails.mjs') as GuardrailsApi;
const prTitle = require('../../../scripts/check-pr-title.mjs') as PrTitleApi;
const i18n = require('../../../scripts/i18n-oxlint-plugin.mjs') as I18nPluginApi;
const queryPlugin = require('../../../scripts/query-oxlint-plugin.mjs') as QueryPluginApi;
const defaultQueryPlugin = (queryPlugin as unknown as { default: QueryPluginApi }).default;

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;
type Expect<T extends true> = T;
type _SocketSchemaCoverage = Expect<Equal<keyof ClientToServerEvents, keyof typeof SocketEventSchemas>>;

const repoRoot = path.resolve(__dirname, '../../..');

type Handler = (payload?: unknown) => unknown;

function makeLeaveTracker() {
  const monitoring = new MonitoringStore();
  const increment = vi.spyOn(monitoring, 'increment');
  const handlers = new Map<string, Handler>();
  const socket = {
    id: 'sock-leave',
    data: { playerId: 'player-1', authUser: null },
    handshake: { headers: {}, address: '127.0.0.1' },
    rooms: new Set<string>(),
    emit: vi.fn(),
    on(event: string, fn: Handler) { handlers.set(event, fn); },
    join: vi.fn(),
    leave: vi.fn(),
    to: () => ({ emit: vi.fn() }),
  };
  const manager = {
    to: () => ({ emit: vi.fn() }),
  };
  const deps: SocketHandlerDeps = {
    io: manager as unknown as SocketHandlerDeps['io'],
    gameManager: new GameManager(),
    matchmaking: new MatchmakingQueue(),
    onlinePresence: new OnlinePresence(),
    socketRateLimiter: new SocketRateLimiter(),
    ipRateLimiter: new SocketRateLimiter(),
    monitoring,
    saveGameToDb: vi.fn().mockResolvedValue({ ratingChange: null }),
  };
  createSocketConnectionHandler(deps)(socket as unknown as Parameters<ReturnType<typeof createSocketConnectionHandler>>[0]);
  return {
    trigger: (payload: unknown) => handlers.get('leave_game')?.(payload),
    gameManager: deps.gameManager,
    increment,
  };
}

describe('repository guardrails', () => {
  it('passes on the current repository tree and exits zero', () => {
    expect(guardrails.runRepositoryGuardrails(repoRoot).errors).toEqual([]);
    execFileSync(process.execPath, [path.join(repoRoot, 'scripts/check-repo-guardrails.mjs')], { stdio: 'pipe' });
  });

  it('fails CI on broken local .md links, missing npm scripts, bloated root instructions, and wrong brand spelling', () => {
    const clean = guardrails.findBrokenLocalMarkdownLinks(
      { 'AGENTS.md': '[ctx](CONTEXT.md) and [ext](https://example.com/note.md)' },
      (rel) => rel === 'CONTEXT.md',
    );
    expect(clean).toEqual([]);
    expect(guardrails.findBrokenLocalMarkdownLinks({ 'AGENTS.md': '[dead](docs/gone.md)' }, () => false)).toHaveLength(1);
    expect(guardrails.findRootInstructionErrors('Use `npm ci` and `npm test` and `npm run verify`.' , new Set(['test', 'verify']))).toEqual([]);
    expect(guardrails.findRootInstructionErrors('Use `npm run missingtask`.', new Set(['verify']))).toHaveLength(1);
    expect(guardrails.findRootInstructionErrors('x'.repeat(8193), new Set(), 8192)).toHaveLength(1);
    expect(guardrails.findRootInstructionErrors('x'.repeat(512), new Set())).toEqual([]);
    expect(guardrails.findRootInstructionErrors('x'.repeat(513), new Set())).toHaveLength(1);
    expect(guardrails.findBrandSpellingErrors("  'about.brand': 'Markrukthai platform',\n")).toHaveLength(1);
    expect(guardrails.findBrandSpellingErrors("  'about.brand': 'ThaiChess platform',\n")).toEqual([]);
    expect(guardrails.findBrokenSelfAnchorLinks({ 'docs/a.md': '## Some Topic\n[x](#some-topic)' })).toEqual([]);
    expect(guardrails.findBrokenSelfAnchorLinks({ 'docs/a.md': '## Only Heading\n[x](#removed-section)' })).toHaveLength(1);
  });

  it('prevents reintroducing the ablation failure mode: mandatory absent-MCP policy banning fallback navigation tools', () => {
    const badPolicy = 'Always use jCodeMunch-MCP for code navigation. Never fall back to Read, Grep, Glob, or Bash for code exploration.';
    expect(guardrails.findDeadToolPolicyErrors(badPolicy)).toHaveLength(2);
    expect(guardrails.findDeadToolPolicyErrors('Verify changes with `npm run verify`.')).toHaveLength(0);
    expect(guardrails.findDeadToolPolicyErrors('Use grep when the index is unavailable (fallback to standard search is allowed).')).toEqual([]);
  });

  it('accepts Conventional Commit PR titles and rejects malformed ones', () => {
    for (const good of ['feat: add board export', 'fix(studies): localize visibility labels', 'refactor(api)!: drop legacy socket']) {
      expect(prTitle.isConventionalPrTitle(good), good).toBe(true);
    }
    for (const bad of ['add board export', 'feat:', 'feat: ', 'FEAT: uppercase', 'feature: alias', ' fix: leading space', `fix: ${'x'.repeat(120)}`]) {
      expect(prTitle.isConventionalPrTitle(bad), bad).toBe(false);
    }
  });

  it('ratchets UI style counts monotonically per file and rule', () => {
    expect(guardrails.countStyleViolations({ 'client/src/components/A.tsx': 'border-surface-hover' })).toEqual({
      'client/src/components/A.tsx': { 'legacy-border-token': 1 },
    });
    const budget = { maxCounts: { 'client/src/components/A.tsx': { 'legacy-border-token': 1 } } };
    expect(guardrails.findBudgetExcess(guardrails.countStyleViolations({ 'client/src/components/A.tsx': 'border-surface-hover' }), budget)).toEqual([]);
    expect(guardrails.findBudgetExcess(guardrails.countStyleViolations({ 'client/src/components/A.tsx': 'border-surface-hover border-surface-hover' }), budget)).toHaveLength(1);
    expect(guardrails.findBudgetExcess(guardrails.countStyleViolations({ 'client/src/components/B.tsx': 'outline-none' }), budget)).toHaveLength(1);
  });

  it('enforces the test file layout and client-to-server import boundaries', () => {
    expect(guardrails.findTestLayoutErrors(['client/src/test/a.test.ts', 'client/e2e/a.spec.ts', 'server/src/test/b.test.ts'])).toEqual([]);
    expect(guardrails.findTestLayoutErrors(['client/src/lib/a.test.ts', 'client/src/test/a.spec.ts', 'server/src/routes/b.test.ts'])).toHaveLength(3);
    expect(guardrails.findServerBoundaryImportErrors({
      'client/src/prerender/seo.tsx': "import { renderToString } from 'react-dom/server';",
      'client/src/lib/api.ts': "import { db } from '../../../server/src/database';",
      'client/src/lib/data.ts': "const y = require('@libsql/client');",
    })).toHaveLength(2);
  });

  it('requires translation keys in both catalogs rather than their union', () => {
    const lookup = {
      en: new Set(['both.key', 'en.only']),
      th: new Set(['both.key', 'th.only']),
      reviewOverlay: new Set(['overlay.key']),
    };
    expect(i18n.isKnownCatalogKey('both.key', lookup)).toBe(true);
    expect(i18n.isKnownCatalogKey('overlay.key', lookup)).toBe(true);
    expect(i18n.isKnownCatalogKey('en.only', lookup)).toBe(false);
    expect(i18n.isKnownCatalogKey('th.only', lookup)).toBe(false);
    expect(i18n.extractCatalogKeys("  'one': 'a',\n  \"two\": \"b\",\n")).toEqual(new Set(['one', 'two']));
    expect(guardrails.extractCatalogKeys("  'one': 'a',\n")).toEqual(new Set(['one']));
  });

  it('runs the query-options AST rule only on inline queryKey objects outside factories/tests', () => {
    const reports: unknown[] = [];
    const visit = defaultQueryPlugin.rules['no-inline-query-options'].create({ filename: '/repo/client/src/components/X.tsx', report: (r) => reports.push(r) }).CallExpression;
    visit({ callee: { type: 'Identifier', name: 'useQuery' }, arguments: [{ type: 'ObjectExpression', properties: [{ type: 'Property', computed: false, key: { type: 'Identifier', name: 'queryKey' } }] }] });
    expect(reports).toHaveLength(1);
    visit({ callee: { type: 'Identifier', name: 'useQuery' }, arguments: [{ type: 'CallExpression', arguments: [] }] });
    expect(reports).toHaveLength(1);
  });
});

describe('socket event schema contract', () => {
  it('maps every ClientToServerEvents key and validates leave_game through Zod', () => {
    const expected: (keyof ClientToServerEvents)[] = [
      'create_game', 'join_game', 'spectate_game', 'presence_heartbeat', 'leave_game', 'make_move',
      'resign', 'start_counting', 'stop_counting', 'offer_draw', 'respond_draw', 'request_rematch',
      'find_game', 'cancel_matchmaking', 'study_join', 'study_leave', 'study_chapter_update', 'study_chat_send',
    ];
    expect(Object.keys(SocketEventSchemas).sort()).toEqual([...expected].sort());

    const tracker = makeLeaveTracker();
    const leaveSpy = vi.spyOn(tracker.gameManager, 'leaveGame').mockReturnValue(null);
    for (const bad of ['abcd-1234', 42, true, { gameId: 'bad id!' }, null]) {
      tracker.trigger(bad);
    }
    expect(leaveSpy).not.toHaveBeenCalled();
    expect(tracker.increment).toHaveBeenCalledWith('socket.invalidPayload');

    tracker.trigger({});
    tracker.trigger({ gameId: 'abcd-1234' });
    expect(leaveSpy).toHaveBeenNthCalledWith(1, 'sock-leave', undefined);
    expect(leaveSpy).toHaveBeenNthCalledWith(2, 'sock-leave', 'abcd-1234');
  });

  it('requires all CI gates in both branch rulesets', () => {
    const active = JSON.parse(fs.readFileSync(path.join(repoRoot, '.github/rulesets/main-pr-only-active.json'), 'utf8'));
    const evaluate = JSON.parse(fs.readFileSync(path.join(repoRoot, '.github/rulesets/main-pr-only-evaluate.json'), 'utf8'));
    expect(guardrails.findRulesetCheckErrors(active, evaluate)).toEqual([]);
  });
});
