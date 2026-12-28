import { randomUUID } from 'node:crypto';
import type { Row } from '@libsql/client';
import { db } from './connection';
import type { CampArchetypeId, CampBoutOutcome, CampStyle } from '../../../shared/campMode';
import type { CampBoutReport } from '../../../shared/campBout';
import { invertOutcome, leaguePointsForOutcome } from '../../../shared/campLeague';
import {
  CAMP_POINTS_WELCOME_BONUS,
  fixtureBetCreditReason,
  fixtureBetPayout,
  fixtureBetStatusForOutcome,
  type CampFixtureBetStatus,
  type CampPointLedgerReason,
} from '../../../shared/campPoints';
import {
  advanceCampDailyStreak,
  isCampSpecializationId,
  type CampSpecializationId,
} from '../../../shared/campTraining';
import type { Move, PieceColor } from '../../../shared/types';

export interface CampRecord {
  id: string;
  ownerKey: string;
  name: string;
  archetype: CampArchetypeId;
  style: CampStyle;
  rating: number;
  wins: number;
  losses: number;
  draws: number;
  leagueDivision: number;
  leagueWeek: string | null;
  trainingPoints: number;
  specialization: CampSpecializationId | null;
  dailyStreak: number;
  dailyStreakLongest: number;
  dailyBoutLastDay: string | null;
  sitePoints: number;
  createdAt: number | null;
  updatedAt: number | null;
}

export interface CampPointLedgerRecord {
  id: string;
  campId: string;
  amount: number;
  reason: CampPointLedgerReason;
  referenceId: string | null;
  balanceAfter: number;
  createdAt: number | null;
}

export interface CampFixtureBetRecord {
  id: string;
  fixtureId: string;
  campId: string;
  stake: number;
  status: CampFixtureBetStatus;
  payout: number;
  createdAt: number | null;
  settledAt: number | null;
}

export type StoredCampBoutReport = CampBoutReport & { moves: Move[] };

export type CampBoutMode = 'sparring' | 'league' | 'daily';

export interface CampBoutRecord {
  id: string;
  campId: string;
  gameId: string;
  opponentBotId: string;
  opponentName: string;
  opponentLevel: number;
  opponentRating: number;
  campSide: PieceColor;
  outcome: CampBoutOutcome;
  ratingBefore: number;
  ratingAfter: number;
  mode: CampBoutMode;
  trainingGained: number;
  report: StoredCampBoutReport;
  createdAt: number | null;
}

export interface CampFeaturedBoutRecord extends CampBoutRecord {
  campName: string;
}

export interface CampFixtureRecord {
  id: string;
  campId: string;
  weekKey: string;
  division: number;
  slot: number;
  opponentCampId: string | null;
  opponentBotId: string | null;
  opponentName: string;
  opponentLevel: number;
  opponentRating: number;
  opponentArchetype: CampArchetypeId | null;
  opponentSpecialization: CampSpecializationId | null;
  opponentStyle: CampStyle | null;
  status: 'pending' | 'played';
  gameId: string | null;
  boutId: string | null;
  outcome: CampBoutOutcome | null;
}

export interface CampStandingRow {
  campId: string;
  name: string;
  rating: number;
  played: number;
  wins: number;
  losses: number;
  draws: number;
  points: number;
  rank: number;
}

function nullableNumber(value: unknown): number | null {
  return value === null || value === undefined ? null : Number(value);
}

function nullableString(value: unknown): string | null {
  return value === null || value === undefined ? null : String(value);
}

function rowToCamp(row: Row): CampRecord {
  const specialization = nullableString(row.specialization);
  return {
    id: String(row.id),
    ownerKey: String(row.owner_key),
    name: String(row.name),
    archetype: String(row.archetype) as CampArchetypeId,
    style: {
      aggression: Number(row.aggression),
      caution: Number(row.caution),
      trickiness: Number(row.trickiness),
    },
    rating: Number(row.rating),
    wins: Number(row.wins),
    losses: Number(row.losses),
    draws: Number(row.draws),
    leagueDivision: Math.max(1, Number(row.league_division ?? 1)),
    leagueWeek: nullableString(row.league_week),
    trainingPoints: Math.max(0, Number(row.training_points ?? 0)),
    specialization: isCampSpecializationId(specialization) ? specialization : null,
    dailyStreak: Math.max(0, Number(row.daily_streak ?? 0)),
    dailyStreakLongest: Math.max(0, Number(row.daily_streak_longest ?? 0)),
    dailyBoutLastDay: nullableString(row.daily_bout_last_day),
    sitePoints: Math.max(0, Number(row.site_points ?? 0)),
    createdAt: nullableNumber(row.created_at),
    updatedAt: nullableNumber(row.updated_at),
  };
}

function rowToPointLedger(row: Row): CampPointLedgerRecord {
  return {
    id: String(row.id),
    campId: String(row.camp_id),
    amount: Number(row.amount),
    reason: String(row.reason) as CampPointLedgerReason,
    referenceId: nullableString(row.reference_id),
    balanceAfter: Number(row.balance_after),
    createdAt: nullableNumber(row.created_at),
  };
}

function rowToFixtureBet(row: Row): CampFixtureBetRecord {
  const status = String(row.status);
  return {
    id: String(row.id),
    fixtureId: String(row.fixture_id),
    campId: String(row.camp_id),
    stake: Number(row.stake),
    status: status === 'won' || status === 'lost' || status === 'push' ? status : 'pending',
    payout: Math.max(0, Number(row.payout ?? 0)),
    createdAt: nullableNumber(row.created_at),
    settledAt: nullableNumber(row.settled_at),
  };
}

function rowToCampBout(row: Row): CampBoutRecord {
  let report: StoredCampBoutReport;
  try {
    report = JSON.parse(String(row.report_json)) as StoredCampBoutReport;
  } catch {
    report = {
      campSide: row.camp_side === 'black' ? 'black' : 'white',
      outcome: 'draw',
      resultReason: 'unknown',
      moveCount: 0,
      campStats: { captures: 0, checks: 0, maxMaterialLead: 0 },
      opponentStats: { captures: 0, checks: 0, maxMaterialLead: 0 },
      turningPoint: null,
      moves: [],
    };
  }

  return {
    id: String(row.id),
    campId: String(row.camp_id),
    gameId: String(row.game_id),
    opponentBotId: String(row.opponent_bot_id),
    opponentName: String(row.opponent_name),
    opponentLevel: Number(row.opponent_level),
    opponentRating: Number(row.opponent_rating),
    campSide: row.camp_side === 'black' ? 'black' : 'white',
    outcome: String(row.outcome) as CampBoutOutcome,
    ratingBefore: Number(row.rating_before),
    ratingAfter: Number(row.rating_after),
    mode: row.mode === 'league' ? 'league' : row.mode === 'daily' ? 'daily' : 'sparring',
    trainingGained: Math.max(0, Number(row.training_gained ?? 0)),
    report,
    createdAt: nullableNumber(row.created_at),
  };
}

function rowToFixture(row: Row): CampFixtureRecord {
  const aggression = nullableNumber(row.opponent_aggression);
  const caution = nullableNumber(row.opponent_caution);
  const trickiness = nullableNumber(row.opponent_trickiness);
  const hasStyle = aggression !== null && caution !== null && trickiness !== null;
  const outcome = row.outcome === null || row.outcome === undefined ? null : String(row.outcome) as CampBoutOutcome;

  return {
    id: String(row.id),
    campId: String(row.camp_id),
    weekKey: String(row.week_key),
    division: Number(row.division),
    slot: Number(row.slot),
    opponentCampId: nullableString(row.opponent_camp_id),
    opponentBotId: nullableString(row.opponent_bot_id),
    opponentName: String(row.opponent_name),
    opponentLevel: Number(row.opponent_level),
    opponentRating: Number(row.opponent_rating),
    opponentArchetype: row.opponent_archetype ? String(row.opponent_archetype) as CampArchetypeId : null,
    opponentSpecialization: isCampSpecializationId(row.opponent_specialization) ? row.opponent_specialization : null,
    opponentStyle: hasStyle ? { aggression, caution, trickiness } : null,
    status: row.status === 'played' ? 'played' : 'pending',
    gameId: nullableString(row.game_id),
    boutId: nullableString(row.bout_id),
    outcome,
  };
}

export async function getCampByOwner(ownerKey: string): Promise<CampRecord | null> {
  const result = await db.execute({
    sql: 'SELECT * FROM camps WHERE owner_key = ?',
    args: [ownerKey],
  });
  const row = result.rows[0];
  return row ? rowToCamp(row) : null;
}

export async function getCampById(id: string): Promise<CampRecord | null> {
  const result = await db.execute({
    sql: 'SELECT * FROM camps WHERE id = ?',
    args: [id],
  });
  const row = result.rows[0];
  return row ? rowToCamp(row) : null;
}

export async function createCamp(input: {
  ownerKey: string;
  name: string;
  archetype: CampArchetypeId;
  style: CampStyle;
  rating: number;
}): Promise<CampRecord> {
  const id = randomUUID();
  await db.execute({
    sql: `
      INSERT INTO camps (id, owner_key, name, archetype, aggression, caution, trickiness, rating, site_points)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    args: [
      id,
      input.ownerKey,
      input.name,
      input.archetype,
      input.style.aggression,
      input.style.caution,
      input.style.trickiness,
      input.rating,
      CAMP_POINTS_WELCOME_BONUS,
    ],
  });
  await insertCampPointLedger({
    campId: id,
    amount: CAMP_POINTS_WELCOME_BONUS,
    reason: 'welcome',
    referenceId: null,
    balanceAfter: CAMP_POINTS_WELCOME_BONUS,
  });
  const created = await getCampByOwner(input.ownerKey);
  if (!created) {
    throw new Error('Camp was not persisted');
  }
  return created;
}

export async function updateCampProfile(input: {
  id: string;
  name: string;
  archetype: CampArchetypeId;
  style: CampStyle;
}): Promise<CampRecord | null> {
  await db.execute({
    sql: `
      UPDATE camps
      SET name = ?, archetype = ?, aggression = ?, caution = ?, trickiness = ?, updated_at = unixepoch()
      WHERE id = ?
    `,
    args: [
      input.name,
      input.archetype,
      input.style.aggression,
      input.style.caution,
      input.style.trickiness,
      input.id,
    ],
  });
  return await getCampById(input.id);
}

export async function updateCampLeague(input: {
  id: string;
  division: number;
  weekKey: string;
}): Promise<void> {
  await db.execute({
    sql: 'UPDATE camps SET league_division = ?, league_week = ?, updated_at = unixepoch() WHERE id = ?',
    args: [input.division, input.weekKey, input.id],
  });
}

export async function setCampSpecialization(input: {
  id: string;
  specialization: CampSpecializationId | null;
}): Promise<CampRecord | null> {
  await db.execute({
    sql: 'UPDATE camps SET specialization = ?, updated_at = unixepoch() WHERE id = ?',
    args: [input.specialization, input.id],
  });
  return await getCampById(input.id);
}

export async function recordCampDailyBout(input: {
  campId: string;
  day: string;
}): Promise<{ currentStreak: number; longestStreak: number; lastDay: string | null }> {
  const camp = await getCampById(input.campId);
  if (!camp) {
    throw new Error('Camp not found');
  }
  const next = advanceCampDailyStreak({
    currentStreak: camp.dailyStreak,
    longestStreak: camp.dailyStreakLongest,
    lastDay: camp.dailyBoutLastDay,
  }, input.day);
  await db.execute({
    sql: `
      UPDATE camps
      SET daily_streak = ?, daily_streak_longest = ?, daily_bout_last_day = ?, updated_at = unixepoch()
      WHERE id = ?
    `,
    args: [next.currentStreak, next.longestStreak, next.lastDay, input.campId],
  });
  return next;
}

export async function listOtherCampsInDivision(
  division: number,
  excludeCampId: string,
  limit = 3,
): Promise<CampRecord[]> {
  const result = await db.execute({
    sql: `
      SELECT * FROM camps
      WHERE league_division = ? AND id != ?
      ORDER BY rating DESC
      LIMIT ?
    `,
    args: [division, excludeCampId, limit],
  });
  return result.rows.map(rowToCamp);
}

export async function recordCampBout(input: {
  campId: string;
  gameId: string;
  opponentBotId: string;
  opponentName: string;
  opponentLevel: number;
  opponentRating: number;
  campSide: PieceColor;
  outcome: CampBoutOutcome;
  ratingBefore: number;
  ratingAfter: number;
  mode?: CampBoutMode;
  trainingGained?: number;
  report: StoredCampBoutReport;
}): Promise<CampBoutRecord> {
  const id = randomUUID();
  const winIncrement = input.outcome === 'win' ? 1 : 0;
  const lossIncrement = input.outcome === 'loss' ? 1 : 0;
  const drawIncrement = input.outcome === 'draw' ? 1 : 0;
  const trainingGained = Math.max(0, Math.round(input.trainingGained ?? 0));

  await db.execute({
    sql: `
      UPDATE camps
      SET rating = ?, wins = wins + ?, losses = losses + ?, draws = draws + ?,
          training_points = training_points + ?, updated_at = unixepoch()
      WHERE id = ?
    `,
    args: [input.ratingAfter, winIncrement, lossIncrement, drawIncrement, trainingGained, input.campId],
  });

  await db.execute({
    sql: `
      INSERT INTO camp_bouts (
        id, camp_id, game_id, opponent_bot_id, opponent_name, opponent_level, opponent_rating,
        camp_side, outcome, rating_before, rating_after, mode, training_gained, report_json
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    args: [
      id,
      input.campId,
      input.gameId,
      input.opponentBotId,
      input.opponentName,
      input.opponentLevel,
      input.opponentRating,
      input.campSide,
      input.outcome,
      input.ratingBefore,
      input.ratingAfter,
      input.mode ?? 'sparring',
      trainingGained,
      JSON.stringify(input.report),
    ],
  });

  const result = await db.execute({
    sql: 'SELECT * FROM camp_bouts WHERE id = ?',
    args: [id],
  });
  const row = result.rows[0];
  if (!row) {
    throw new Error('Camp bout was not persisted');
  }
  return rowToCampBout(row);
}

export async function listCampBouts(campId: string, limit = 10): Promise<CampBoutRecord[]> {
  const result = await db.execute({
    sql: `
      SELECT * FROM camp_bouts
      WHERE camp_id = ?
      ORDER BY created_at DESC, rowid DESC
      LIMIT ?
    `,
    args: [campId, limit],
  });
  return result.rows.map(rowToCampBout);
}

export async function listFeaturedCampBouts(limit = 4): Promise<CampFeaturedBoutRecord[]> {
  const result = await db.execute({
    sql: `
      SELECT b.*, c.name AS camp_name
      FROM camp_bouts b
      JOIN camps c ON c.id = b.camp_id
      WHERE b.mode IN ('league', 'daily')
      ORDER BY b.created_at DESC, b.rowid DESC
      LIMIT ?
    `,
    args: [Math.max(1, limit)],
  });
  return result.rows.map((row) => ({
    ...rowToCampBout(row),
    campName: String(row.camp_name ?? ''),
  }));
}

export async function createCampFixtures(fixtures: Array<{
  campId: string;
  weekKey: string;
  division: number;
  slot: number;
  opponentCampId: string | null;
  opponentBotId: string | null;
  opponentName: string;
  opponentLevel: number;
  opponentRating: number;
  opponentArchetype: CampArchetypeId | null;
  opponentSpecialization?: CampSpecializationId | null;
  opponentStyle: CampStyle | null;
}>): Promise<void> {
  for (const fixture of fixtures) {
    await db.execute({
      sql: `
        INSERT INTO camp_fixtures (
          id, camp_id, week_key, division, slot, opponent_camp_id, opponent_bot_id,
          opponent_name, opponent_level, opponent_rating, opponent_archetype,
          opponent_specialization, opponent_aggression, opponent_caution, opponent_trickiness
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      args: [
        randomUUID(),
        fixture.campId,
        fixture.weekKey,
        fixture.division,
        fixture.slot,
        fixture.opponentCampId,
        fixture.opponentBotId,
        fixture.opponentName,
        fixture.opponentLevel,
        fixture.opponentRating,
        fixture.opponentArchetype,
        fixture.opponentSpecialization ?? null,
        fixture.opponentStyle?.aggression ?? null,
        fixture.opponentStyle?.caution ?? null,
        fixture.opponentStyle?.trickiness ?? null,
      ],
    });
  }
}

export async function listCampFixtures(campId: string, weekKey: string): Promise<CampFixtureRecord[]> {
  const result = await db.execute({
    sql: 'SELECT * FROM camp_fixtures WHERE camp_id = ? AND week_key = ? ORDER BY slot ASC',
    args: [campId, weekKey],
  });
  return result.rows.map(rowToFixture);
}

export async function getCampFixtureById(id: string): Promise<CampFixtureRecord | null> {
  const result = await db.execute({
    sql: 'SELECT * FROM camp_fixtures WHERE id = ?',
    args: [id],
  });
  const row = result.rows[0];
  return row ? rowToFixture(row) : null;
}

export async function markCampFixturePlayed(input: {
  id: string;
  gameId: string;
  boutId: string;
  outcome: CampBoutOutcome;
}): Promise<void> {
  await db.execute({
    sql: `
      UPDATE camp_fixtures
      SET status = 'played', game_id = ?, bout_id = ?, outcome = ?, played_at = unixepoch()
      WHERE id = ?
    `,
    args: [input.gameId, input.boutId, input.outcome, input.id],
  });
}

export async function getDivisionStandings(
  weekKey: string,
  division: number,
): Promise<CampStandingRow[]> {
  const campsResult = await db.execute({
    sql: 'SELECT id, name, rating FROM camps WHERE league_division = ?',
    args: [division],
  });
  const fixturesResult = await db.execute({
    sql: `
      SELECT camp_id, opponent_camp_id, outcome FROM camp_fixtures
      WHERE week_key = ? AND division = ? AND status = 'played' AND outcome IS NOT NULL
    `,
    args: [weekKey, division],
  });

  const rows = new Map<string, CampStandingRow>();
  for (const campRow of campsResult.rows) {
    const campId = String(campRow.id);
    rows.set(campId, {
      campId,
      name: String(campRow.name),
      rating: Number(campRow.rating),
      played: 0,
      wins: 0,
      losses: 0,
      draws: 0,
      points: 0,
      rank: 0,
    });
  }

  const applyResult = (campId: string, outcome: CampBoutOutcome) => {
    const row = rows.get(campId);
    if (!row) return;
    row.played += 1;
    row.points += leaguePointsForOutcome(outcome);
    if (outcome === 'win') row.wins += 1;
    else if (outcome === 'loss') row.losses += 1;
    else row.draws += 1;
  };

  for (const fixtureRow of fixturesResult.rows) {
    const outcome = String(fixtureRow.outcome) as CampBoutOutcome;
    applyResult(String(fixtureRow.camp_id), outcome);
    const opponentCampId = nullableString(fixtureRow.opponent_camp_id);
    if (opponentCampId) {
      applyResult(opponentCampId, invertOutcome(outcome));
    }
  }

  const standings = Array.from(rows.values()).sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.wins !== a.wins) return b.wins - a.wins;
    if (b.rating !== a.rating) return b.rating - a.rating;
    return a.name.localeCompare(b.name);
  });

  standings.forEach((row, index) => {
    row.rank = index + 1;
  });

  return standings;
}

async function insertCampPointLedger(input: {
  campId: string;
  amount: number;
  reason: CampPointLedgerReason;
  referenceId: string | null;
  balanceAfter: number;
}): Promise<void> {
  await db.execute({
    sql: `
      INSERT INTO camp_point_ledger (id, camp_id, amount, reason, reference_id, balance_after)
      VALUES (?, ?, ?, ?, ?, ?)
    `,
    args: [
      randomUUID(),
      input.campId,
      input.amount,
      input.reason,
      input.referenceId,
      input.balanceAfter,
    ],
  });
}

export async function listCampPointLedger(campId: string, limit = 8): Promise<CampPointLedgerRecord[]> {
  const result = await db.execute({
    sql: `
      SELECT * FROM camp_point_ledger
      WHERE camp_id = ?
      ORDER BY created_at DESC, rowid DESC
      LIMIT ?
    `,
    args: [campId, Math.max(1, limit)],
  });
  return result.rows.map(rowToPointLedger);
}

export async function addCampSitePoints(input: {
  campId: string;
  amount: number;
  reason: CampPointLedgerReason;
  referenceId?: string | null;
}): Promise<number> {
  const amount = Math.max(0, Math.round(input.amount));
  if (amount === 0) {
    const camp = await getCampById(input.campId);
    return camp?.sitePoints ?? 0;
  }
  await db.execute({
    sql: 'UPDATE camps SET site_points = site_points + ?, updated_at = unixepoch() WHERE id = ?',
    args: [amount, input.campId],
  });
  const camp = await getCampById(input.campId);
  const balanceAfter = camp?.sitePoints ?? 0;
  await insertCampPointLedger({
    campId: input.campId,
    amount,
    reason: input.reason,
    referenceId: input.referenceId ?? null,
    balanceAfter,
  });
  return balanceAfter;
}

export async function deductCampSitePoints(input: {
  campId: string;
  amount: number;
  reason: CampPointLedgerReason;
  referenceId?: string | null;
}): Promise<number | null> {
  const amount = Math.max(0, Math.round(input.amount));
  if (amount === 0) {
    const camp = await getCampById(input.campId);
    return camp?.sitePoints ?? 0;
  }
  const result = await db.execute({
    sql: `
      UPDATE camps
      SET site_points = site_points - ?, updated_at = unixepoch()
      WHERE id = ? AND site_points >= ?
    `,
    args: [amount, input.campId, amount],
  });
  if (result.rowsAffected === 0) return null;
  const camp = await getCampById(input.campId);
  const balanceAfter = camp?.sitePoints ?? 0;
  await insertCampPointLedger({
    campId: input.campId,
    amount: -amount,
    reason: input.reason,
    referenceId: input.referenceId ?? null,
    balanceAfter,
  });
  return balanceAfter;
}

export async function getCampFixtureBet(fixtureId: string): Promise<CampFixtureBetRecord | null> {
  const result = await db.execute({
    sql: 'SELECT * FROM camp_fixture_bets WHERE fixture_id = ?',
    args: [fixtureId],
  });
  const row = result.rows[0];
  return row ? rowToFixtureBet(row) : null;
}

export async function listCampFixtureBets(campId: string, weekKey: string): Promise<CampFixtureBetRecord[]> {
  const result = await db.execute({
    sql: `
      SELECT b.* FROM camp_fixture_bets b
      JOIN camp_fixtures f ON f.id = b.fixture_id
      WHERE b.camp_id = ? AND f.week_key = ?
    `,
    args: [campId, weekKey],
  });
  return result.rows.map(rowToFixtureBet);
}

export async function createCampFixtureBet(input: {
  fixtureId: string;
  campId: string;
  stake: number;
}): Promise<CampFixtureBetRecord> {
  const id = randomUUID();
  await db.execute({
    sql: `
      INSERT INTO camp_fixture_bets (id, fixture_id, camp_id, stake)
      VALUES (?, ?, ?, ?)
    `,
    args: [id, input.fixtureId, input.campId, input.stake],
  });
  const result = await db.execute({
    sql: 'SELECT * FROM camp_fixture_bets WHERE id = ?',
    args: [id],
  });
  const row = result.rows[0];
  if (!row) throw new Error('Fixture bet was not persisted');
  return rowToFixtureBet(row);
}

export async function settleCampFixtureBet(input: {
  fixtureId: string;
  outcome: CampBoutOutcome;
}): Promise<CampFixtureBetRecord | null> {
  const bet = await getCampFixtureBet(input.fixtureId);
  if (!bet || bet.status !== 'pending') return null;
  const status = fixtureBetStatusForOutcome(input.outcome);
  const payout = fixtureBetPayout(bet.stake, input.outcome);
  await db.execute({
    sql: `
      UPDATE camp_fixture_bets
      SET status = ?, payout = ?, settled_at = unixepoch()
      WHERE id = ?
    `,
    args: [status, payout, bet.id],
  });
  if (payout > 0) {
    await addCampSitePoints({
      campId: bet.campId,
      amount: payout,
      reason: fixtureBetCreditReason(input.outcome),
      referenceId: input.fixtureId,
    });
  }
  return { ...bet, status, payout };
}
