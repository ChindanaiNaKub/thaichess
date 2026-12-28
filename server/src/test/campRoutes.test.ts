import express from 'express';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createCampRouter } from '../routes/camp';
import { createInitialGameState } from '../../../shared/engine';

const databaseMocks = vi.hoisted(() => ({
  getCampByOwner: vi.fn(),
  createCamp: vi.fn(),
  updateCampProfile: vi.fn(),
  recordCampBout: vi.fn(),
  listCampBouts: vi.fn(),
  saveCompletedGame: vi.fn(),
}));

vi.mock('../database', () => databaseMocks);

const authMocks = vi.hoisted(() => ({
  getAuthenticatedPlayer: vi.fn(),
}));

vi.mock('../auth', () => authMocks);

const runnerMocks = vi.hoisted(() => ({
  runCampBoutSimulation: vi.fn(),
}));

vi.mock('../campBoutRunner', () => runnerMocks);

function campRecord(overrides: Record<string, unknown> = {}) {
  return {
    id: 'camp-1',
    ownerKey: 'user:user-1',
    name: 'Golden Elephant',
    archetype: 'mat',
    style: { aggression: 1.5, caution: 0.45, trickiness: 0.9 },
    rating: 760,
    wins: 0,
    losses: 0,
    draws: 0,
    createdAt: 1,
    updatedAt: 1,
    ...overrides,
  };
}

function boutRecord(overrides: Record<string, unknown> = {}) {
  return {
    id: 'bout-1',
    campId: 'camp-1',
    gameId: 'game-1',
    opponentBotId: 'mae-mali',
    opponentName: 'Mae Mali',
    opponentLevel: 2,
    opponentRating: 560,
    campSide: 'white',
    outcome: 'win',
    ratingBefore: 760,
    ratingAfter: 766,
    report: {
      campSide: 'white',
      outcome: 'win',
      resultReason: 'checkmate',
      moveCount: 0,
      campStats: { captures: 0, checks: 0, maxMaterialLead: 0 },
      opponentStats: { captures: 0, checks: 0, maxMaterialLead: 0 },
      turningPoint: null,
      moves: [],
    },
    createdAt: 2,
    ...overrides,
  };
}

function simulationResult() {
  const state = createInitialGameState(0, 0);
  return {
    campSide: 'white',
    outcome: 'win',
    resultReason: 'checkmate',
    moveCount: 0,
    campStats: { captures: 2, checks: 1, maxMaterialLead: 300 },
    opponentStats: { captures: 1, checks: 0, maxMaterialLead: 0 },
    turningPoint: null,
    moves: [],
    finalBoard: state.board,
    finalState: state,
  };
}

describe('camp routes', () => {
  let server: ReturnType<express.Express['listen']>;
  let baseUrl = '';

  beforeEach(async () => {
    databaseMocks.listCampBouts.mockResolvedValue([]);
    databaseMocks.saveCompletedGame.mockResolvedValue(undefined);

    const app = express();
    app.use(express.json());
    app.use(createCampRouter());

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
    vi.clearAllMocks();
    await new Promise<void>((resolve, reject) => {
      server.close((error) => {
        if (error) reject(error);
        else resolve();
      });
    });
  });

  it('rejects unauthenticated camp loads', async () => {
    authMocks.getAuthenticatedPlayer.mockResolvedValue(null);
    const response = await fetch(`${baseUrl}/api/camp`);
    expect(response.status).toBe(401);
  });

  it('returns the house sparring roster with an empty camp state', async () => {
    authMocks.getAuthenticatedPlayer.mockResolvedValue({ user: { id: 'user-1' }, guestPlayerId: null });
    databaseMocks.getCampByOwner.mockResolvedValue(null);

    const response = await fetch(`${baseUrl}/api/camp`);
    const body = await response.json() as { camp: unknown; opponents: Array<{ level: number; name: string; rating: number }> };

    expect(response.status).toBe(200);
    expect(body.camp).toBeNull();
    expect(body.opponents.length).toBeGreaterThanOrEqual(4);
    expect(body.opponents[0]).toMatchObject({ level: 2, name: 'Mae Mali', rating: 560 });
  });

  it('validates and normalizes a camp profile before saving', async () => {
    authMocks.getAuthenticatedPlayer.mockResolvedValue({ user: { id: 'user-1' }, guestPlayerId: null });
    databaseMocks.getCampByOwner.mockResolvedValue(null);
    databaseMocks.createCamp.mockResolvedValue(campRecord());

    const response = await fetch(`${baseUrl}/api/camp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: '  Golden Elephant  ', archetype: 'mat', aggression: 5, caution: 0.44, trickiness: 1.02 }),
    });
    const body = await response.json() as { camp: { name: string } };

    expect(response.status).toBe(200);
    expect(body.camp.name).toBe('Golden Elephant');
    expect(databaseMocks.createCamp).toHaveBeenCalledWith(expect.objectContaining({
      ownerKey: 'user:user-1',
      name: 'Golden Elephant',
      rating: 760,
      style: { aggression: 2, caution: 0.45, trickiness: 1 },
    }));
  });

  it('rejects a sparring bout against a non-house opponent', async () => {
    authMocks.getAuthenticatedPlayer.mockResolvedValue({ user: { id: 'user-1' }, guestPlayerId: null });
    const response = await fetch(`${baseUrl}/api/camp/bout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ opponentLevel: 3 }),
    });
    expect(response.status).toBe(400);
  });

  it('simulates a bout, saves the game and updates the camp record', async () => {
    authMocks.getAuthenticatedPlayer.mockResolvedValue({ user: { id: 'user-1' }, guestPlayerId: null });
    databaseMocks.getCampByOwner
      .mockResolvedValueOnce(campRecord())
      .mockResolvedValueOnce(campRecord({ rating: 766, wins: 1 }));
    databaseMocks.recordCampBout.mockResolvedValue(boutRecord());
    runnerMocks.runCampBoutSimulation.mockResolvedValue(simulationResult());

    const response = await fetch(`${baseUrl}/api/camp/bout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ opponentLevel: 2 }),
    });
    const body = await response.json() as { bout: { outcome: string }; camp: { rating: number; wins: number } };

    expect(response.status).toBe(200);
    expect(body.bout.outcome).toBe('win');
    expect(body.camp).toMatchObject({ rating: 766, wins: 1 });
    expect(runnerMocks.runCampBoutSimulation).toHaveBeenCalledWith(expect.objectContaining({
      campArchetype: 'mat',
      campLevel: 3,
      campColor: 'white',
      opponentBotId: 'mae-mali',
      opponentLevel: 2,
    }));
    expect(databaseMocks.saveCompletedGame).toHaveBeenCalledWith(expect.objectContaining({
      gameMode: 'camp',
      gameType: 'bot',
      opponentName: 'Mae Mali',
      botLevel: 2,
      rated: false,
    }));
    expect(databaseMocks.recordCampBout).toHaveBeenCalledWith(expect.objectContaining({
      outcome: 'win',
      ratingBefore: 760,
      ratingAfter: 766,
      opponentRating: 560,
    }));
  });
});
