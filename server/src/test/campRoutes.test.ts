import express from 'express';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createCampRouter } from '../routes/camp';
import { createInitialGameState } from '../../../shared/engine';
import { getIsoWeekKey } from '../../../shared/campLeague';
import { addDaysToDayKey, DEFAULT_STREAK_TIME_ZONE, toDayKeyInTimeZone } from '../../../shared/dailyStreak';

const databaseMocks = vi.hoisted(() => ({
  getCampByOwner: vi.fn(),
  getCampById: vi.fn(),
  createCamp: vi.fn(),
  updateCampProfile: vi.fn(),
  updateCampLeague: vi.fn(),
  setCampSpecialization: vi.fn(),
  recordCampDailyBout: vi.fn(),
  listOtherCampsInDivision: vi.fn(),
  recordCampBout: vi.fn(),
  listCampBouts: vi.fn(),
  listFeaturedCampBouts: vi.fn(),
  createCampFixtures: vi.fn(),
  listCampFixtures: vi.fn(),
  getCampFixtureById: vi.fn(),
  markCampFixturePlayed: vi.fn(),
  getDivisionStandings: vi.fn(),
  saveCompletedGame: vi.fn(),
  listCampPointLedger: vi.fn(),
  addCampSitePoints: vi.fn(),
  deductCampSitePoints: vi.fn(),
  getCampFixtureBet: vi.fn(),
  listCampFixtureBets: vi.fn(),
  createCampFixtureBet: vi.fn(),
  settleCampFixtureBet: vi.fn(),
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
    trainingPoints: 0,
    specialization: null,
    dailyStreak: 0,
    dailyStreakLongest: 0,
    dailyBoutLastDay: null,
    sitePoints: 50,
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
    trainingGained: 12,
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
    databaseMocks.listFeaturedCampBouts.mockResolvedValue([]);
    databaseMocks.getDivisionStandings.mockResolvedValue(standings());
    databaseMocks.listOtherCampsInDivision.mockResolvedValue([]);
    databaseMocks.createCampFixtures.mockResolvedValue(undefined);
    databaseMocks.markCampFixturePlayed.mockResolvedValue(undefined);
    databaseMocks.saveCompletedGame.mockResolvedValue(undefined);
    databaseMocks.recordCampDailyBout.mockResolvedValue({ currentStreak: 1, longestStreak: 1, lastDay: '2026-12-28' });
    databaseMocks.setCampSpecialization.mockImplementation(async ({ specialization }) => campRecord({ specialization }));
    databaseMocks.listCampPointLedger.mockResolvedValue([]);
    databaseMocks.listCampFixtureBets.mockResolvedValue([]);
    databaseMocks.getCampFixtureBet.mockResolvedValue(null);
    databaseMocks.addCampSitePoints.mockResolvedValue(60);
    databaseMocks.deductCampSitePoints.mockResolvedValue(40);
    databaseMocks.createCampFixtureBet.mockImplementation(async ({ fixtureId, campId, stake }) => ({
      id: 'bet-1',
      fixtureId,
      campId,
      stake,
      status: 'pending',
      payout: 0,
      createdAt: 1,
      settledAt: null,
    }));
    databaseMocks.settleCampFixtureBet.mockResolvedValue(null);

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
    expect(databaseMocks.settleCampFixtureBet).toHaveBeenCalledWith({
      fixtureId: 'fixture-1',
      outcome: 'win',
    });
  });

  it('backs a pending league fixture with site points', async () => {
    authMocks.getAuthenticatedPlayer.mockResolvedValue({ user: { id: 'user-1' }, guestPlayerId: null });
    databaseMocks.getCampByOwner
      .mockResolvedValueOnce(campRecord({ sitePoints: 50 }))
      .mockResolvedValueOnce(campRecord({ sitePoints: 40 }));
    databaseMocks.getCampFixtureById.mockResolvedValue(fixtureRecord());

    const response = await fetch(`${baseUrl}/api/camp/league/fixture-1/back`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stake: 10 }),
    });
    const body = await response.json() as { bet: { stake: number; status: string }; camp: { sitePoints: number } };

    expect(response.status).toBe(200);
    expect(body.bet).toMatchObject({ stake: 10, status: 'pending' });
    expect(body.camp.sitePoints).toBe(40);
    expect(databaseMocks.deductCampSitePoints).toHaveBeenCalledWith({
      campId: 'camp-1',
      amount: 10,
      reason: 'fixture_stake',
      referenceId: 'fixture-1',
    });
    expect(databaseMocks.createCampFixtureBet).toHaveBeenCalledWith({
      fixtureId: 'fixture-1',
      campId: 'camp-1',
      stake: 10,
    });
  });

  it('rejects a fixture backing with an invalid or unaffordable stake', async () => {
    authMocks.getAuthenticatedPlayer.mockResolvedValue({ user: { id: 'user-1' }, guestPlayerId: null });
    databaseMocks.getCampByOwner.mockResolvedValue(campRecord({ sitePoints: 3 }));
    databaseMocks.getCampFixtureById.mockResolvedValue(fixtureRecord());

    const invalid = await fetch(`${baseUrl}/api/camp/league/fixture-1/back`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stake: 1 }),
    });
    expect(invalid.status).toBe(400);
    expect(databaseMocks.deductCampSitePoints).not.toHaveBeenCalled();

    const unaffordable = await fetch(`${baseUrl}/api/camp/league/fixture-1/back`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stake: 10 }),
    });
    expect(unaffordable.status).toBe(400);
    expect(databaseMocks.deductCampSitePoints).not.toHaveBeenCalled();
  });

  it('rejects backing a fixture twice', async () => {
    authMocks.getAuthenticatedPlayer.mockResolvedValue({ user: { id: 'user-1' }, guestPlayerId: null });
    databaseMocks.getCampByOwner.mockResolvedValue(campRecord());
    databaseMocks.getCampFixtureById.mockResolvedValue(fixtureRecord());
    databaseMocks.getCampFixtureBet.mockResolvedValue({
      id: 'bet-1',
      fixtureId: 'fixture-1',
      campId: 'camp-1',
      stake: 10,
      status: 'pending',
      payout: 0,
      createdAt: 1,
      settledAt: null,
    });

    const response = await fetch(`${baseUrl}/api/camp/league/fixture-1/back`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stake: 10 }),
    });
    expect(response.status).toBe(409);
    expect(databaseMocks.createCampFixtureBet).not.toHaveBeenCalled();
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

  it('exposes training progress, specializations and the daily bout on the camp dto', async () => {
    authMocks.getAuthenticatedPlayer.mockResolvedValue({ user: { id: 'user-1' }, guestPlayerId: null });
    const yesterdayKey = addDaysToDayKey(toDayKeyInTimeZone(new Date(), DEFAULT_STREAK_TIME_ZONE), -1);
    databaseMocks.getCampByOwner.mockResolvedValue(campRecord({
      trainingPoints: 58,
      specialization: 'opening',
      dailyStreak: 2,
      dailyStreakLongest: 4,
      dailyBoutLastDay: yesterdayKey,
    }));
    databaseMocks.listCampFixtures.mockResolvedValue([fixtureRecord()]);

    const response = await fetch(`${baseUrl}/api/camp`);
    const body = await response.json() as {
      camp: {
        trainingPoints: number;
        specialization: string;
        unlockedSpecializations: string[];
        nextUnlock: { id: string; pointsNeeded: number } | null;
        dailyBout: { currentStreak: number; longestStreak: number; qualifiedToday: boolean; opponent: { level: number } };
      };
    };

    expect(response.status).toBe(200);
    expect(body.camp.trainingPoints).toBe(58);
    expect(body.camp.specialization).toBe('opening');
    expect(body.camp.unlockedSpecializations).toEqual(['opening']);
    expect(body.camp.nextUnlock).toEqual({ id: 'tactics', unlockCost: 60, pointsNeeded: 2 });
    expect(body.camp.dailyBout).toMatchObject({
      currentStreak: 2,
      longestStreak: 4,
      qualifiedToday: false,
    });
    expect(body.camp.dailyBout.opponent.level).toBeGreaterThanOrEqual(1);
  });

  it('rejects a locked specialization and activates an unlocked one', async () => {
    authMocks.getAuthenticatedPlayer.mockResolvedValue({ user: { id: 'user-1' }, guestPlayerId: null });
    databaseMocks.getCampByOwner.mockResolvedValue(campRecord({ trainingPoints: 20 }));

    const lockedResponse = await fetch(`${baseUrl}/api/camp/specialization`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ specialization: 'endgame' }),
    });
    expect(lockedResponse.status).toBe(400);
    expect(databaseMocks.setCampSpecialization).not.toHaveBeenCalled();

    databaseMocks.getCampByOwner.mockResolvedValue(campRecord({ trainingPoints: 80 }));
    const unlockedResponse = await fetch(`${baseUrl}/api/camp/specialization`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ specialization: 'endgame' }),
    });
    const body = await unlockedResponse.json() as { camp: { specialization: string } };

    expect(unlockedResponse.status).toBe(200);
    expect(databaseMocks.setCampSpecialization).toHaveBeenCalledWith({ id: 'camp-1', specialization: 'endgame' });
    expect(body.camp.specialization).toBe('endgame');
  });

  it('plays a single daily bout and records the daily streak', async () => {
    authMocks.getAuthenticatedPlayer.mockResolvedValue({ user: { id: 'user-1' }, guestPlayerId: null });
    databaseMocks.getCampByOwner.mockResolvedValue(campRecord({ specialization: 'endgame' }));
    databaseMocks.recordCampBout.mockResolvedValue(boutRecord({ mode: 'daily', trainingGained: 15 }));
    runnerMocks.runCampBoutSimulation.mockResolvedValue(simulationResult());

    const response = await fetch(`${baseUrl}/api/camp/daily-bout`, { method: 'POST' });
    const body = await response.json() as { bout: { mode: string; trainingGained: number } };

    expect(response.status).toBe(200);
    expect(body.bout.mode).toBe('daily');
    expect(body.bout.trainingGained).toBe(15);
    expect(runnerMocks.runCampBoutSimulation).toHaveBeenCalledWith(expect.objectContaining({
      campSpecialization: 'endgame',
    }));
    expect(databaseMocks.recordCampBout).toHaveBeenCalledWith(expect.objectContaining({
      mode: 'daily',
      trainingGained: expect.any(Number),
    }));
    expect(databaseMocks.recordCampDailyBout).toHaveBeenCalledWith({
      campId: 'camp-1',
      day: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
    });
    expect(databaseMocks.addCampSitePoints).toHaveBeenCalledWith({
      campId: 'camp-1',
      amount: 15,
      reason: 'daily_bout',
      referenceId: 'bout-1',
    });

    const todayKey = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Bangkok',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
    databaseMocks.getCampByOwner.mockResolvedValue(campRecord({ dailyBoutLastDay: todayKey }));
    const repeat = await fetch(`${baseUrl}/api/camp/daily-bout`, { method: 'POST' });
    expect(repeat.status).toBe(409);
  });

  it('serves featured bouts for spectators', async () => {
    databaseMocks.listFeaturedCampBouts.mockResolvedValue([
      { ...boutRecord({ mode: 'league', opponentName: 'Rival Camp' }), campId: 'camp-1', campName: 'Golden Elephant' },
    ]);

    const response = await fetch(`${baseUrl}/api/camp/featured`);
    const body = await response.json() as { bouts: Array<{ id: string; campName: string; mode: string }> };

    expect(response.status).toBe(200);
    expect(body.bouts).toHaveLength(1);
    expect(body.bouts[0]).toMatchObject({ id: 'bout-1', campName: 'Golden Elephant', mode: 'league' });
  });
});
