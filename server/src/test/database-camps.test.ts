import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const report = {
  campSide: 'white' as const,
  outcome: 'win' as const,
  resultReason: 'checkmate',
  moveCount: 0,
  campStats: { captures: 0, checks: 0, maxMaterialLead: 0 },
  opponentStats: { captures: 0, checks: 0, maxMaterialLead: 0 },
  turningPoint: null,
  moves: [],
};

describe('database camp training and daily bouts', () => {
  let tempDir: string;
  const originalTursoDatabaseUrl = process.env.TURSO_DATABASE_URL;
  const originalTursoAuthToken = process.env.TURSO_AUTH_TOKEN;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'thaichess-camps-'));
    process.env.DATA_DIR = tempDir;
    process.env.TURSO_DATABASE_URL = '';
    process.env.TURSO_AUTH_TOKEN = '';
  });

  afterEach(() => {
    vi.resetModules();
    delete process.env.DATA_DIR;
    if (originalTursoDatabaseUrl === undefined) {
      delete process.env.TURSO_DATABASE_URL;
    } else {
      process.env.TURSO_DATABASE_URL = originalTursoDatabaseUrl;
    }
    if (originalTursoAuthToken === undefined) {
      delete process.env.TURSO_AUTH_TOKEN;
    } else {
      process.env.TURSO_AUTH_TOKEN = originalTursoAuthToken;
    }
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('accumulates training points from bouts and stores the active specialization', async () => {
    const database = await import('../database');
    await database.initDatabase();
    const camp = await database.createCamp({
      ownerKey: 'user:camp-1',
      name: 'Golden Elephant',
      archetype: 'mat',
      style: { aggression: 1, caution: 1, trickiness: 1 },
      rating: 760,
    });

    const bout = await database.recordCampBout({
      campId: camp.id,
      gameId: 'game-1',
      opponentBotId: 'mae-mali',
      opponentName: 'Mae Mali',
      opponentLevel: 2,
      opponentRating: 560,
      campSide: 'white',
      outcome: 'win',
      ratingBefore: 760,
      ratingAfter: 766,
      mode: 'daily',
      trainingGained: 15,
      report,
    });
    expect(bout.trainingGained).toBe(15);
    expect(bout.mode).toBe('daily');

    await database.recordCampBout({
      campId: camp.id,
      gameId: 'game-2',
      opponentBotId: 'mae-mali',
      opponentName: 'Mae Mali',
      opponentLevel: 2,
      opponentRating: 560,
      campSide: 'black',
      outcome: 'draw',
      ratingBefore: 766,
      ratingAfter: 766,
      mode: 'sparring',
      trainingGained: 9,
      report,
    });

    const updated = await database.getCampById(camp.id);
    expect(updated?.trainingPoints).toBe(24);

    await database.setCampSpecialization({ id: camp.id, specialization: 'opening' });
    expect((await database.getCampById(camp.id))?.specialization).toBe('opening');
    await database.setCampSpecialization({ id: camp.id, specialization: null });
    expect((await database.getCampById(camp.id))?.specialization).toBeNull();
  });

  it('keeps consecutive daily streak state and surfaces featured bouts', async () => {
    const database = await import('../database');
    await database.initDatabase();
    const camp = await database.createCamp({
      ownerKey: 'user:camp-2',
      name: 'Lantern Camp',
      archetype: 'tae',
      style: { aggression: 1, caution: 1, trickiness: 1 },
      rating: 760,
    });

    const first = await database.recordCampDailyBout({ campId: camp.id, day: '2026-12-01' });
    expect(first).toEqual({ currentStreak: 1, longestStreak: 1, lastDay: '2026-12-01' });
    const second = await database.recordCampDailyBout({ campId: camp.id, day: '2026-12-02' });
    expect(second).toEqual({ currentStreak: 2, longestStreak: 2, lastDay: '2026-12-02' });
    const repeat = await database.recordCampDailyBout({ campId: camp.id, day: '2026-12-02' });
    expect(repeat).toEqual({ currentStreak: 2, longestStreak: 2, lastDay: '2026-12-02' });

    await database.recordCampBout({
      campId: camp.id,
      gameId: 'game-3',
      opponentBotId: 'camp-2',
      opponentName: 'Rival Camp',
      opponentLevel: 3,
      opponentRating: 760,
      campSide: 'white',
      outcome: 'win',
      ratingBefore: 760,
      ratingAfter: 766,
      mode: 'league',
      trainingGained: 12,
      report,
    });

    const featured = await database.listFeaturedCampBouts(4);
    expect(featured).toHaveLength(1);
    expect(featured[0]).toMatchObject({
      campName: 'Lantern Camp',
      mode: 'league',
      trainingGained: 12,
      outcome: 'win',
    });
  });

  it('tracks site points, fixture stakes and payouts in the ledger', async () => {
    const database = await import('../database');
    await database.initDatabase();
    const camp = await database.createCamp({
      ownerKey: 'user:camp-3',
      name: 'Point Tracker',
      archetype: 'khao',
      style: { aggression: 1, caution: 1, trickiness: 1 },
      rating: 760,
    });

    expect(camp.sitePoints).toBe(40);
    const initialLedger = await database.listCampPointLedger(camp.id, 10);
    expect(initialLedger[0]).toMatchObject({ reason: 'welcome', amount: 40, balanceAfter: 40 });

    await database.addCampSitePoints({
      campId: camp.id,
      amount: 15,
      reason: 'daily_bout',
      referenceId: 'bout-1',
    });
    expect((await database.getCampById(camp.id))?.sitePoints).toBe(55);
    expect(await database.deductCampSitePoints({
      campId: camp.id,
      amount: 100,
      reason: 'fixture_stake',
    })).toBeNull();

    const weekKey = '2026-W52';
    await database.createCampFixtures([{
      campId: camp.id,
      weekKey,
      division: 1,
      slot: 1,
      opponentCampId: null,
      opponentBotId: 'mae-mali',
      opponentName: 'Mae Mali',
      opponentLevel: 2,
      opponentRating: 560,
      opponentArchetype: null,
      opponentStyle: null,
    }]);
    const fixtureId = (await database.listCampFixtures(camp.id, weekKey))[0].id;
    expect(await database.deductCampSitePoints({
      campId: camp.id,
      amount: 10,
      reason: 'fixture_stake',
      referenceId: fixtureId,
    })).toBe(45);

    const bet = await database.createCampFixtureBet({ fixtureId, campId: camp.id, stake: 10 });
    expect(bet.status).toBe('pending');
    expect(await database.listCampFixtureBets(camp.id, weekKey)).toHaveLength(1);

    const settled = await database.settleCampFixtureBet({ fixtureId, outcome: 'win' });
    expect(settled).toMatchObject({ status: 'won', payout: 20 });
    expect((await database.getCampById(camp.id))?.sitePoints).toBe(65);
    const finalLedger = await database.listCampPointLedger(camp.id, 10);
    expect(finalLedger[0]).toMatchObject({ reason: 'fixture_payout', amount: 20, balanceAfter: 65 });
  });
});
