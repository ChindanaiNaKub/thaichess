import { createServerFn, createServerOnlyFn } from '@tanstack/react-start';
import { getRequest } from '@tanstack/react-start/server';
import { createMiddleware } from '@tanstack/react-start';
import { z } from 'zod';
import { findPuzzle, getSlowActivity, listGames, serverSecretConfigured } from './catalog.server';
// Plain ESM module typing lives in mockBackend/store.d.mts.
import { instanceToken, state } from '../../mockBackend/store.mjs';

// Explicit server-only boundary for non-RPC helpers.
const getInternalNonce = createServerOnlyFn(() => 'server-only-nonce-ok');

export const getGamesFn = createServerFn({ method: 'GET' })
  .validator(
    z.object({
      page: z.number().int().min(1),
      filter: z.enum(['all', 'rated', 'casual']),
    }),
  )
  .handler(async ({ data }) => {
    return { ...listGames(data), nonce: getInternalNonce() };
  });

export const getPuzzleFn = createServerFn({ method: 'GET' })
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data }) => {
    const puzzle = findPuzzle(data.id);
    return { puzzle };
  });

export const getHomeFn = createServerFn({ method: 'GET' }).handler(async () => {
  return {
    onlineLabel: 'ThaiChess เปิดให้เล่นหมากรุกฟรี',
    fetchPath: getRequest()?.headers.get('x-fetch-path') ?? 'direct-handler-execution',
    serverEnvAccessible: serverSecretConfigured,
  };
});

export const getSlowActivityFn = createServerFn({ method: 'GET' }).handler(async () => {
  return getSlowActivity();
});

// Per-request auth-like middleware (Better Auth would call auth.api.getSession({ headers })).
const sessionMiddleware = createMiddleware({ type: 'function' }).server(
  async ({ next }) => {
    const cookie = getRequest()?.headers.get('cookie') ?? '';
    const user = cookie.includes('spike_session=alice') ? { id: 'alice' } : null;
    return next({ context: { user } });
  },
);

export const createChallengeFn = createServerFn({ method: 'POST' })
  .middleware([sessionMiddleware])
  .validator(z.object({ opponentStyle: z.enum(['friendly', 'rated']) }))
  .handler(async ({ data, context }) => {
    if (!context.user) throw new Error('Unauthorized');
    return {
      roomId: `room_${data.opponentStyle}_1`,
      createdBy: context.user.id,
      checkedServerTime: Date.now(),
    };
  });

export const getStoreSnapshotFn = createServerFn({ method: 'GET' }).handler(async () => {
  return {
    instanceToken,
    movesBroadcast: state.movesBroadcast,
  };
});
