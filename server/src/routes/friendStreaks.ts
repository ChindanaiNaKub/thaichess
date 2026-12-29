import { Router, type RequestHandler } from 'express';
import { isValidDayKey, toDayKeyInTimeZone } from '../../../shared/dailyStreak';
import { summarizeFriendStreak } from '../../../shared/friendStreak';
import { AcceptFriendStreakSchema } from '../../../shared/validation';
import {
  acceptFriendStreakInvite,
  createFriendStreakInvite,
  getFriendStreakByInviteCode,
  listFriendStreaksForUser,
} from '../database';
import { requireUser } from './authGuards';
import { asyncRoute } from './asyncRoute';

export interface FriendStreaksRouterDeps {
  requireTrustedWriteOriginMiddleware: RequestHandler;
}

const MAX_PENDING_INVITES = 5;
const MAX_ACTIVE_STREAKS = 20;

function resolveDay(value: unknown): string | null {
  if (value === undefined || value === null || value === '') {
    return toDayKeyInTimeZone(new Date());
  }
  return isValidDayKey(value) ? value : null;
}

export function createFriendStreaksRouter(deps: FriendStreaksRouterDeps): Router {
  const { requireTrustedWriteOriginMiddleware } = deps;
  const router = Router();

  router.get('/api/friend-streaks', asyncRoute(async (req, res) => {
    const user = await requireUser(req, res);
    if (!user) return;

    const day = resolveDay(req.query.day);
    if (!day) {
      res.status(400).json({ error: 'day must be a valid YYYY-MM-DD date.' });
      return;
    }

    const streaks = await listFriendStreaksForUser(user.id);
    const active = streaks
      .filter(streak => streak.partnerUserId !== null)
      .map(streak => ({
        id: streak.id,
        partnerLabel: streak.partnerLabel ?? '',
        ...summarizeFriendStreak(streak, day),
      }));
    const pending = streaks
      .filter(streak => streak.partnerUserId === null && streak.creatorUserId === user.id)
      .map(streak => ({ code: streak.inviteCode, createdAt: streak.createdAt }));

    res.json({ day, active, pending });
  }));

  router.post('/api/friend-streaks/invite', requireTrustedWriteOriginMiddleware, asyncRoute(async (req, res) => {
    const user = await requireUser(req, res);
    if (!user) return;

    const streaks = await listFriendStreaksForUser(user.id);
    const pendingCount = streaks.filter(streak => streak.partnerUserId === null && streak.creatorUserId === user.id).length;
    const activeCount = streaks.filter(streak => streak.partnerUserId !== null).length;
    if (pendingCount >= MAX_PENDING_INVITES) {
      res.status(429).json({ error: 'Too many open invites. Share one of them first.' });
      return;
    }
    if (activeCount >= MAX_ACTIVE_STREAKS) {
      res.status(429).json({ error: 'You already have the maximum number of friend streaks.' });
      return;
    }

    const record = await createFriendStreakInvite(user.id);
    if (!record) {
      res.status(500).json({ error: 'Could not create the invite.' });
      return;
    }
    res.json({ code: record.inviteCode });
  }));

  router.get('/api/friend-streaks/invite/:code', asyncRoute(async (req, res) => {
    const user = await requireUser(req, res);
    if (!user) return;

    const code = String(req.params.code ?? '');
    const invite = await getFriendStreakByInviteCode(code);
    if (!invite) {
      res.status(404).json({ error: 'Invite not found.' });
      return;
    }

    res.json({
      inviterLabel: invite.inviterLabel ?? '',
      pending: invite.partnerUserId === null,
      isOwnInvite: invite.creatorUserId === user.id,
    });
  }));

  router.post('/api/friend-streaks/accept', requireTrustedWriteOriginMiddleware, asyncRoute(async (req, res) => {
    const user = await requireUser(req, res);
    if (!user) return;

    const parseResult = AcceptFriendStreakSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({ error: 'A valid invite code is required.' });
      return;
    }

    const result = await acceptFriendStreakInvite(parseResult.data.code, user.id);
    if (!result.ok) {
      if (result.reason === 'not_found') {
        res.status(404).json({ error: 'Invite not found.' });
      } else if (result.reason === 'own_invite') {
        res.status(400).json({ error: 'You cannot accept your own invite.' });
      } else {
        res.status(409).json({ error: 'This invite was already accepted.' });
      }
      return;
    }

    const day = toDayKeyInTimeZone(new Date());
    const record = result.record;
    res.json({
      ok: true,
      streak: {
        id: record.id,
        partnerLabel: record.partnerLabel ?? '',
        ...summarizeFriendStreak(record, day),
      },
    });
  }));

  return router;
}
