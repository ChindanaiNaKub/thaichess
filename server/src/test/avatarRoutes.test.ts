import express from 'express';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createAuthRouter } from '../routes/auth';

const databaseMocks = vi.hoisted(() => ({
  getUserById: vi.fn(),
  updateUserAvatar: vi.fn(),
  updateUsername: vi.fn(),
  getUsernameChangeCooldown: vi.fn(),
  deleteUser: vi.fn(),
}));

const authMocks = vi.hoisted(() => ({
  getAuthenticatedUser: vi.fn(),
  clearSessionCookie: vi.fn(),
  createGuestCredentials: vi.fn(),
  logoutRequest: vi.fn(),
}));

vi.mock('../database', () => databaseMocks);
vi.mock('../auth', () => authMocks);
vi.mock('../betterAuth', () => ({ betterAuthHandler: vi.fn() }));

const PNG_BYTES = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.alloc(32, 1),
]);

const AUTH_USER = {
  id: 'user-1',
  username: 'player_one',
  email: 'player@example.com',
  image: null,
};

describe('avatar routes', () => {
  let server: ReturnType<express.Express['listen']>;
  let baseUrl = '';

  beforeEach(async () => {
    databaseMocks.getUserById.mockReset();
    databaseMocks.updateUserAvatar.mockReset();
    databaseMocks.updateUsername.mockReset();
    databaseMocks.getUsernameChangeCooldown.mockReset();
    databaseMocks.deleteUser.mockReset();
    authMocks.getAuthenticatedUser.mockReset();
    authMocks.clearSessionCookie.mockReset();
    authMocks.getAuthenticatedUser.mockResolvedValue(AUTH_USER);

    const app = express();
    app.use(express.json({ limit: '32kb' }));
    app.use(createAuthRouter({ requireTrustedWriteOriginMiddleware: (_req, _res, next) => next() }));

    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const address = server.address();
        if (!address || typeof address === 'string') {
          throw new Error('Expected test server to listen on a port');
        }
        baseUrl = `http://127.0.0.1:${address.port}`;
        resolve();
      });
    });
  });

  afterEach(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => {
        if (error) {
          reject(error);
          return;
        }
        resolve();
      });
    });
  });

  it('stores a valid uploaded PNG avatar as a data URL', async () => {
    databaseMocks.updateUserAvatar.mockImplementation(async (_userId: string, image: string | null) => ({
      ...AUTH_USER,
      image,
    }));

    const response = await fetch(`${baseUrl}/api/auth/avatar`, {
      method: 'PUT',
      headers: { 'Content-Type': 'image/png' },
      body: new Uint8Array(PNG_BYTES),
    });

    expect(response.status).toBe(200);
    const body = await response.json() as { user: { image: string | null } };
    expect(body.user.image).toBe(`data:image/png;base64,${PNG_BYTES.toString('base64')}`);
    expect(databaseMocks.updateUserAvatar).toHaveBeenCalledWith(
      'user-1',
      `data:image/png;base64,${PNG_BYTES.toString('base64')}`,
    );
  });

  it('rejects unsupported avatar file types', async () => {
    const response = await fetch(`${baseUrl}/api/auth/avatar`, {
      method: 'PUT',
      headers: { 'Content-Type': 'image/svg+xml' },
      body: '<svg></svg>',
    });

    expect(response.status).toBe(400);
    expect(databaseMocks.updateUserAvatar).not.toHaveBeenCalled();
  });

  it('rejects an upload whose bytes do not match its declared image type', async () => {
    const response = await fetch(`${baseUrl}/api/auth/avatar`, {
      method: 'PUT',
      headers: { 'Content-Type': 'image/png' },
      body: 'not actually a png',
    });

    expect(response.status).toBe(400);
    expect(databaseMocks.updateUserAvatar).not.toHaveBeenCalled();
  });

  it('rejects oversized avatar uploads with 413', async () => {
    const oversized = Buffer.concat([PNG_BYTES, Buffer.alloc(320 * 1024)]);
    const response = await fetch(`${baseUrl}/api/auth/avatar`, {
      method: 'PUT',
      headers: { 'Content-Type': 'image/png' },
      body: new Uint8Array(oversized),
    });

    expect(response.status).toBe(413);
    expect(databaseMocks.updateUserAvatar).not.toHaveBeenCalled();
  });

  it('serves a stored avatar image with caching headers', async () => {
    databaseMocks.getUserById.mockResolvedValue({
      ...AUTH_USER,
      image: `data:image/png;base64,${PNG_BYTES.toString('base64')}`,
    });

    const response = await fetch(`${baseUrl}/api/avatars/user-1`);

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('image/png');
    expect(response.headers.get('cache-control')).toContain('max-age=');
    expect(Buffer.from(await response.arrayBuffer()).equals(PNG_BYTES)).toBe(true);
  });

  it('returns 404 when a user has no avatar', async () => {
    databaseMocks.getUserById.mockResolvedValue({ ...AUTH_USER, image: null });

    const response = await fetch(`${baseUrl}/api/avatars/user-1`);

    expect(response.status).toBe(404);
  });

  it('removes an existing avatar', async () => {
    databaseMocks.updateUserAvatar.mockResolvedValue({ ...AUTH_USER, image: null });

    const response = await fetch(`${baseUrl}/api/auth/avatar`, { method: 'DELETE' });

    expect(response.status).toBe(200);
    expect(databaseMocks.updateUserAvatar).toHaveBeenCalledWith('user-1', null);
  });
});
