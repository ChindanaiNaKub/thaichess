import express from 'express';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createCampRouter } from '../routes/camp';
import { createInitialGameState } from '../../../shared/engine';
import { getIsoWeekKey } from '../../../shared/campLeague';

const databaseMocks = vi.hoisted(() => ({
  getCampByOwner: vi.fn(),
  getCampById: vi.fn(),
  createCamp: vi.fn(),
  updateCampProfile: vi.fn(),
  updateCampLeague: vi.fn(),
  listOtherCampsInDivision: vi.fn(),
  recordCampBout: vi.fn(),
  listCampBouts: vi.fn(),
  createCampFixtures: vi.fn(),
  listCampFixtures: vi.fn(),
  getCampFixtureById: vi.fn(),
  markCampFixturePlayed: vi.fn(),
  getDivisionStandings: vi.fn(),
  saveCompletedGame: vi.fn(),
}));

vi.mock('../database', () => databaseMocks);

const authMocks = vi.hoisted(() => ({
  getAuthenticatedPlayer: vi.fn(),
}));

vi.mock('../auth', () => authMocks);

const runnerMocks = vi.hoisted(() => ({
  runCampBoutSimulation: vi.fn(),
  runCampVsCampBoutSimulation: vi.fn(),
}));

vi.mock('../campBoutRunner', () => runnerMocks);

const CURRENT_WEEK = getIsoWeekKey(new Date());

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
    leagueDivision: 1,
    leagueWeek: CURRENT_WEEK,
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
    mode: 'sparring',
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

function fixtureRecord(overrides: Record<string, unknown> = {}) {
  return {
    id: 'fixture-1',
    campId: 'camp-1',
    weekKey: CURRENT_WEEK,
    division: 1,
    slot: 1,
    opponentCampId: 'camp-2',
    opponentBotId: null,
    opponentName: 'Rival Camp',
    opponentLevel: 3,
    opponentRating: 760,
    opponentArchetype: 'khao',
    opponentStyle: { aggression: 0.6, caution: 1.5, trickiness: 0.7 },
    status: 'pending',
    gameId: null,
    boutId: null,
    outcome: null,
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

function vsCampSimulationResult() {
  const state = createInitialGameState(0, 0);
  return {
    winner: 'white',
    resultReason: 'checkmate',
    moveCount: 0,
    whiteStats: { captures: 2, checks: 1, maxMaterialLead: 300 },
    blackStats: { captures: 1, checks: 0, maxMaterialLead: 0 },
    turningPoint: null,
    moves: [],
    finalBoard: state.board,
    finalState: state,
  };
}

function standings() {
  return [
    { campId: 'camp-1', name: 'Golden Elephant', rating: 760, played: 1, wins: 1, losses: 0, draws: 0, points: 3, rank: 1 },
    { campId: 'camp-2', name: 'Rival Camp', rating: 760, played: 0, wins: 0, losses: 0, draws: 0, points: 0, rank: 2 },
  ];
}

describe('camp routes', () => {
  let server: ReturnType<express.Express['listen']>;
  let baseUrl = '';

  beforeEach(async () => {
    databaseMocks.listCampBouts.mockResolvedValue([]);
    databaseMocks.listCampFixtures.mockResolvedValue([]);
    databaseMocks.getDivisionStandings.mockResolvedValue(standings());
    databaseMocks.listOtherCampsInDivision.mockResolvedValue([]);
    databaseMocks.createCampFixtures.mockResolvedValue(undefined);
    databaseMocks.markCampFixturePlayed.mockResolvedValue(undefined);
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

  it('generates league fixtures and returns standings for the current week', async () => {
    authMocks.getAuthenticatedPlayer.mockResolvedValue({ user: { id: 'user-1' }, guestPlayerId: null });
    databaseMocks.getCampByOwner.mockResolvedValue(campRecord());
    databaseMocks.listCampFixtures.mockResolvedValue([fixtureRecord()]);

    const response = await fetch(`${baseUrl}/api/camp`);
    const body = await response.json() as {
      league: { weekKey: string; division: number; fixtures: Array<{ id: string; opponentName: string }>; standings: Array<{ campId: string }> };
    };

    expect(response.status).toBe(200);
    expect(body.league.weekKey).toBe(CURRENT_WEEK);
    expect(body.league.division).toBe(1);
    expect(body.league.fixtures[0]).toMatchObject({ id: 'fixture-1', opponentName: 'Rival Camp' });
    expect(body.league.standings[0]).toMatchObject({ campId: 'camp-1' });
  });

  it('creates fixtures with house fillers when no rival camps exist', async () => {
    authMocks.getAuthenticatedPlayer.mockResolvedValue({ user: { id: 'user-1' }, guestPlayerId: null });
    databaseMocks.getCampByOwner.mockResolvedValue(campRecord());
    databaseMocks.listCampFixtures
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([fixtureRecord()]);

    const response = await fetch(`${baseUrl}/api/camp`);

    expect(response.status).toBe(200);
    expect(databaseMocks.createCampFixtures).toHaveBeenCalledTimes(1);
    const created = databaseMocks.createCampFixtures.mock.calls[0][0] as Array<{ slot: number; opponentCampId: string | null }>;
    expect(created).toHaveLength(4);
    expect(created.every((fixture) => fixture.opponentCampId === null)).toBe(true);
  });

  it('promotes the camp when the previous week standings put it in the top zone', async () => {
    authMocks.getAuthenticatedPlayer.mockResolvedValue({ user: { id: 'user-1' }, guestPlayerId: null });
    databaseMocks.getCampByOwner.mockResolvedValue(campRecord({ leagueWeek: '2026-W01' }));
    databaseMocks.getDivisionStandings.mockResolvedValue([
      { campId: 'camp-1', name: 'Golden Elephant', rating: 760, played: 4, wins: 4, losses: 0, draws: 0, points: 12, rank: 1 },
      { campId: 'c2', name: 'B', rating: 700, played: 4, wins: 2, losses: 2, draws: 0, points: 6, rank: 2 },
      { campId: 'c3', name: 'C', rating: 690, played: 4, wins: 1, losses: 3, draws: 0, points: 3, rank: 3 },
      { campId: 'c4', name: 'D', rating: 680, played: 4, wins: 1, losses: 3, draws: 0, points: 3, rank: 4 },
    ]);
    databaseMocks.listCampFixtures.mockResolvedValue([]);

    const response = await fetch(`${baseUrl}/api/camp`);
    const body = await response.json() as { camp: { division: number } };

    expect(response.status).toBe(200);
    expect(databaseMocks.updateCampLeague).toHaveBeenCalledWith({
      id: 'camp-1',
      division: 2,
      weekKey: CURRENT_WEEK,
    });
    expect(body.camp.division).toBe(2);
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

  it('plays a league fixture against another camp snapshot', async () => {
    authMocks.getAuthenticatedPlayer.mockResolvedValue({ user: { id: 'user-1' }, guestPlayerId: null });
    databaseMocks.getCampByOwner
      .mockResolvedValueOnce(campRecord())
      .mockResolvedValue(campRecord({ rating: 772, wins: 1 }));
    databaseMocks.getCampFixtureById.mockResolvedValue(fixtureRecord());
    databaseMocks.recordCampBout.mockResolvedValue(boutRecord({ mode: 'league', opponentName: 'Rival Camp', opponentBotId: 'camp-2' }));
    databaseMocks.listCampFixtures.mockResolvedValue([fixtureRecord({ status: 'played', outcome: 'win', gameId: 'game-1', boutId: 'bout-1' })]);
    runnerMocks.runCampVsCampBoutSimulation.mockResolvedValue(vsCampSimulationResult());

    const response = await fetch(`${baseUrl}/api/camp/league/fixture-1/play`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    const body = await response.json() as { bout: { outcome: string; mode: string }; camp: { rating: number } };

    expect(response.status).toBe(200);
    expect(body.bout.outcome).toBe('win');
    expect(body.bout.mode).toBe('league');
    expect(body.camp.rating).toBeGreaterThan(760);
    expect(runnerMocks.runCampVsCampBoutSimulation).toHaveBeenCalledWith(expect.objectContaining({
      white: expect.objectContaining({ archetype: 'mat', level: 3 }),
      black: expect.objectContaining({ archetype: 'khao', level: 3 }),
    }));
    expect(databaseMocks.markCampFixturePlayed).toHaveBeenCalledWith(expect.objectContaining({
      id: 'fixture-1',
      outcome: 'win',
    }));
    expect(databaseMocks.recordCampBout).toHaveBeenCalledWith(expect.objectContaining({
      mode: 'league',
      opponentName: 'Rival Camp',
    }));
  });

  it('rejects a fixture that belongs to another camp', async () => {
    authMocks.getAuthenticatedPlayer.mockResolvedValue({ user: { id: 'user-1' }, guestPlayerId: null });
    databaseMocks.getCampByOwner.mockResolvedValue(campRecord());
    databaseMocks.getCampFixtureById.mockResolvedValue(fixtureRecord({ campId: 'camp-other' }));

    const response = await fetch(`${baseUrl}/api/camp/league/fixture-1/play`, { method: 'POST' });
    expect(response.status).toBe(404);
  });

  it('serves a public camp profile with recent bouts', async () => {
    databaseMocks.getCampById.mockResolvedValue(campRecord());
    databaseMocks.listCampBouts.mockResolvedValue([boutRecord()]);

    const response = await fetch(`${baseUrl}/api/camp/profile/camp-1`);
    const body = await response.json() as { camp: { name: string; ownerKey?: string }; bouts: Array<{ id: string }> };

    expect(response.status).toBe(200);
    expect(body.camp.name).toBe('Golden Elephant');
    expect(body.camp.ownerKey).toBeUndefined();
    expect(body.bouts).toHaveLength(1);
  });

  it('returns 404 for an unknown camp profile', async () => {
    databaseMocks.getCampById.mockResolvedValue(null);
    const response = await fetch(`${baseUrl}/api/camp/profile/missing`);
    expect(response.status).toBe(404);
  });
});
