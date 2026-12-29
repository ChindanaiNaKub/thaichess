import express, { Router, type RequestHandler } from 'express';
import {
  getUserById,
  updateUserAvatar,
  updateUsername,
  getUsernameChangeCooldown,
  deleteUser,
} from '../database';
import { clearSessionCookie, createGuestCredentials, getAuthenticatedUser, logoutRequest } from '../auth';
import { betterAuthHandler } from '../betterAuth';
import { logError } from '../logger';
import { UpdateProfileSchema } from '../../../shared/validation';
import { requireUser } from './authGuards';
import { asyncRoute } from './asyncRoute';

const AVATAR_MIME_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const;
type AvatarMimeType = typeof AVATAR_MIME_TYPES[number];
const AVATAR_DATA_URL_PATTERN = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/;
const MAX_AVATAR_BYTES = 300 * 1024;

function isAvatarMimeType(value: string): value is AvatarMimeType {
  return (AVATAR_MIME_TYPES as readonly string[]).includes(value);
}

function matchesImageSignature(buffer: Buffer, mimeType: AvatarMimeType): boolean {
  if (mimeType === 'image/png') {
    return buffer.length >= 8
      && buffer[0] === 0x89
      && buffer[1] === 0x50
      && buffer[2] === 0x4e
      && buffer[3] === 0x47
      && buffer[4] === 0x0d
      && buffer[5] === 0x0a
      && buffer[6] === 0x1a
      && buffer[7] === 0x0a;
  }

  if (mimeType === 'image/jpeg') {
    return buffer.length >= 3
      && buffer[0] === 0xff
      && buffer[1] === 0xd8
      && buffer[2] === 0xff;
  }

  return buffer.length >= 12
    && buffer.subarray(0, 4).toString('ascii') === 'RIFF'
    && buffer.subarray(8, 12).toString('ascii') === 'WEBP';
}

const parseAvatarBody: RequestHandler = express.raw({
  type: [...AVATAR_MIME_TYPES],
  limit: MAX_AVATAR_BYTES,
});

const handleAvatarBodyErrors: RequestHandler = (req, res, next) => {
  parseAvatarBody(req, res, (error?: unknown) => {
    if (error) {
      const status = (error as { status?: number }).status;
      if (status === 413) {
        res.status(413).json({ error: 'Avatar image is too large.', code: 'AVATAR_TOO_LARGE' });
        return;
      }
      res.status(400).json({ error: 'Invalid avatar upload.', code: 'AVATAR_INVALID' });
      return;
    }
    next();
  });
};

export interface AuthRouterDeps {
  requireTrustedWriteOriginMiddleware: RequestHandler;
}

export function createAuthRouter(deps: AuthRouterDeps): Router {
  const { requireTrustedWriteOriginMiddleware } = deps;
  const router = Router();

  router.get('/api/auth/me', asyncRoute(async (req, res) => {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      clearSessionCookie(res);
      res.json({ user: null });
      return;
    }

    res.json({ user });
  }));

  router.post('/api/auth/guest', (_req, res) => {
    res.json(createGuestCredentials());
  });

  router.post('/api/auth/logout', requireTrustedWriteOriginMiddleware, asyncRoute(async (req, res) => {
    await logoutRequest(req, res);
    res.json({ ok: true });
  }));

  router.patch('/api/auth/profile', requireTrustedWriteOriginMiddleware, asyncRoute(async (req, res) => {
    const user = await requireUser(req, res);
    if (!user) return;

    const parseResult = UpdateProfileSchema.safeParse(req.body);
    if (!parseResult.success) {
      const flattened = parseResult.error.flatten();
      const usernameError = flattened.fieldErrors.username?.[0];
      const formError = flattened.formErrors[0];
      const errorMessage = usernameError || formError || 'Invalid username.';
      res.status(400).json({ error: errorMessage });
      return;
    }

    const { username } = parseResult.data;
    const currentUsername = user.username?.trim() ?? '';
    if (currentUsername === username) {
      res.json({ ok: true, user });
      return;
    }

    const cooldown = getUsernameChangeCooldown(user, username);
    if (cooldown) {
      res.setHeader('Retry-After', String(cooldown.retryAfterSeconds));
      res.status(429).json({
        error: 'You can change your username once every 7 days.',
        code: 'USERNAME_CHANGE_COOLDOWN',
        nextAllowedAt: cooldown.nextAllowedAt,
        retryAfterSeconds: cooldown.retryAfterSeconds,
      });
      return;
    }

    const updated = await updateUsername(user.id, username);
    if (!updated) {
      const freshUser = await getUserById(user.id);
      const retryCooldown = freshUser ? getUsernameChangeCooldown(freshUser, username) : null;
      if (retryCooldown) {
        res.setHeader('Retry-After', String(retryCooldown.retryAfterSeconds));
        res.status(429).json({
          error: 'You can change your username once every 7 days.',
          code: 'USERNAME_CHANGE_COOLDOWN',
          nextAllowedAt: retryCooldown.nextAllowedAt,
          retryAfterSeconds: retryCooldown.retryAfterSeconds,
        });
        return;
      }
      res.status(400).json({ error: 'Username is unavailable.' });
      return;
    }

    res.json({ ok: true, user: updated });
  }));

  router.put('/api/auth/avatar', requireTrustedWriteOriginMiddleware, handleAvatarBodyErrors, asyncRoute(async (req, res) => {
    const user = await requireUser(req, res);
    if (!user) return;

    const contentType = (req.headers['content-type'] ?? '').split(';')[0]?.trim().toLowerCase() ?? '';
    if (!isAvatarMimeType(contentType)) {
      res.status(400).json({ error: 'Avatar must be a PNG, JPEG, or WebP image.', code: 'AVATAR_INVALID' });
      return;
    }

    const buffer = Buffer.isBuffer(req.body) ? req.body : null;
    if (!buffer || buffer.length === 0 || !matchesImageSignature(buffer, contentType)) {
      res.status(400).json({ error: 'Avatar image could not be read.', code: 'AVATAR_INVALID' });
      return;
    }

    const updated = await updateUserAvatar(user.id, `data:${contentType};base64,${buffer.toString('base64')}`);
    if (!updated) {
      res.status(500).json({ error: 'Could not save avatar. Please try again.' });
      return;
    }

    res.json({ ok: true, user: updated });
  }));

  router.delete('/api/auth/avatar', requireTrustedWriteOriginMiddleware, asyncRoute(async (req, res) => {
    const user = await requireUser(req, res);
    if (!user) return;

    const updated = await updateUserAvatar(user.id, null);
    if (!updated) {
      res.status(500).json({ error: 'Could not remove avatar. Please try again.' });
      return;
    }

    res.json({ ok: true, user: updated });
  }));

  router.get('/api/avatars/:userId', asyncRoute(async (req, res) => {
    const userId = req.params.userId;
    if (!userId) {
      res.status(404).json({ error: 'Avatar not found.' });
      return;
    }

    const user = await getUserById(userId);
    const image = user?.image ?? null;
    if (!image) {
      res.status(404).json({ error: 'Avatar not found.' });
      return;
    }

    if (/^https?:\/\//i.test(image)) {
      res.redirect(302, image);
      return;
    }

    const match = image.match(AVATAR_DATA_URL_PATTERN);
    if (!match) {
      res.status(404).json({ error: 'Avatar not found.' });
      return;
    }

    const mimeType = match[1];
    const buffer = Buffer.from(match[2], 'base64');
    res.setHeader('Content-Type', mimeType);
    res.setHeader('Content-Length', String(buffer.length));
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.send(buffer);
  }));

  router.delete('/api/auth/user', requireTrustedWriteOriginMiddleware, asyncRoute(async (req, res) => {
    const user = await requireUser(req, res);
    if (!user) return;

    try {
      // Delete user from database
      const deleted = await deleteUser(user.id);

      if (!deleted) {
        res.status(500).json({ error: 'Failed to delete account' });
        return;
      }

      // Clear session cookie
      clearSessionCookie(res);

      res.json({ ok: true, message: 'Account deleted successfully' });
    } catch (error) {
      logError('delete_user_failed', error, { userId: user.id });
      res.status(500).json({ error: 'Failed to delete account' });
    }
  }));

  router.all('/api/auth/*', betterAuthHandler);

  return router;
}
