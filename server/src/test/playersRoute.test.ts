import express from 'express';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPlayersRouter } from '../routes/players';

describe('public player profile route', () => {
  let server: ReturnType<express.Express['listen']>;
  let baseUrl = '';
  let tempDir = '';
  const originalTursoDatabaseUrl = process.env.TURSO_DATABASE_URL;
  const originalTursoAuthToken = process.env.TURSO_AUTH_TOKEN;

  beforeEach(async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'thaichess-player-test-'));
    process.env.DATA_DIR = tempDir;
    process.env.TURSO_DATABASE_URL = '';
    process.env.TURSO_AUTH_TOKEN = '';

    const database = await import('../database');
    await database.initDatabase();
    await database.upsertUserByEmail({ id: 'alice', email: 'secret-alice@example.com', role: 'user' });
    await database.upsertUserByEmail({ id: 'bob', email: 'secret-bob@example.com', role: 'user' });
    await database.updateUsername('alice', 'AlicePublic');
    await database.saveCompletedGame({
      id: 'profile-game',
      result: 'white',
      resultReason: 'checkmate',
      whiteName: 'AlicePublic',
      blackName: 'Bob',
      whiteUserId: 'alice',
      blackUserId: 'bob',
      rated: true,
      gameMode: 'quick_play',
      timeControl: { initial: 300, increment: 0 },
      moves: [],
      finalBoard: [],
      moveCount: 16,
    });
    await database.saveCompletedGame({
      id: 'anonymous-game',
      result: 'draw',
      resultReason: 'draw_agreement',
      whiteName: 'Anonymous',
      blackName: 'Anonymous',
      whiteUserId: 'alice',
      blackUserId: null,
      rated: false,
      gameMode: 'private',
      timeControl: { initial: 300, increment: 0 },
      moves: [],
      finalBoard: [],
      moveCount: 2,
    });

    const app = express();
    app.use(createPlayersRouter());
    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const address = server.address();
        if (!address || typeof address === 'string') throw new Error('Expected test server');
        baseUrl = `http://127.0.0.1:${address.port}`;
        resolve();
      });
    });
  });

  afterEach(async () => {
    if (server) {
      await new Promise<void>((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      });
    }
    vi.resetModules();
    delete process.env.DATA_DIR;
    if (originalTursoDatabaseUrl === undefined) delete process.env.TURSO_DATABASE_URL;
    else process.env.TURSO_DATABASE_URL = originalTursoDatabaseUrl;
    if (originalTursoAuthToken === undefined) delete process.env.TURSO_AUTH_TOKEN;
    else process.env.TURSO_AUTH_TOKEN = originalTursoAuthToken;
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('returns only public fields and the player recent finished games', async () => {
    const response = await fetch(`${baseUrl}/api/players/alice`);
    const text = await response.text();
    const payload = JSON.parse(text) as Record<string, unknown>;

    expect(response.status).toBe(200);
    expect(Object.keys(payload).sort()).toEqual([
      'created_at',
      'display_name',
      'draws',
      'id',
      'losses',
      'rated_games',
      'rating',
      'recent_games',
      'wins',
    ]);
    expect(payload).toMatchObject({
      id: 'alice',
      display_name: 'AlicePublic',
      rated_games: 1,
      wins: 1,
      losses: 0,
      draws: 0,
    });
    expect(payload.recent_games).toHaveLength(1);
    expect(payload.recent_games).toEqual([
      expect.objectContaining({
        id: 'profile-game',
        white_name: 'AlicePublic',
        result: 'white',
        result_reason: 'checkmate',
        time_control_initial: 300,
      }),
    ]);
    expect(text).not.toContain('secret-alice@example.com');
    expect(text).not.toContain('twoFactor');
    expect(text).not.toContain('"email"');
    expect(text).not.toContain('"name"');
  });

  it('returns 404 for an unknown player id', async () => {
    const response = await fetch(`${baseUrl}/api/players/missing-player`);
    const payload = await response.json() as { error: string };

    expect(response.status).toBe(404);
    expect(payload).toEqual({ error: 'Player not found' });
  });
});
