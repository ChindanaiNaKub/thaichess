import { randomUUID } from 'node:crypto';
import type { Row } from '@libsql/client';
import { db } from './connection';
import type { CampArchetypeId, CampBoutOutcome, CampStyle } from '../../../shared/campMode';
import type { CampBoutReport } from '../../../shared/campBout';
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
  createdAt: number | null;
  updatedAt: number | null;
}

export type StoredCampBoutReport = CampBoutReport & { moves: Move[] };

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
  report: StoredCampBoutReport;
  createdAt: number | null;
}

function nullableNumber(value: unknown): number | null {
  return value === null || value === undefined ? null : Number(value);
}

function rowToCamp(row: Row): CampRecord {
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
    createdAt: nullableNumber(row.created_at),
    updatedAt: nullableNumber(row.updated_at),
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
    report,
    createdAt: nullableNumber(row.created_at),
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
      INSERT INTO camps (id, owner_key, name, archetype, aggression, caution, trickiness, rating)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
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
    ],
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
  const result = await db.execute({
    sql: 'SELECT * FROM camps WHERE id = ?',
    args: [input.id],
  });
  const row = result.rows[0];
  return row ? rowToCamp(row) : null;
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
  report: StoredCampBoutReport;
}): Promise<CampBoutRecord> {
  const id = randomUUID();
  const winIncrement = input.outcome === 'win' ? 1 : 0;
  const lossIncrement = input.outcome === 'loss' ? 1 : 0;
  const drawIncrement = input.outcome === 'draw' ? 1 : 0;

  await db.execute({
    sql: `
      UPDATE camps
      SET rating = ?, wins = wins + ?, losses = losses + ?, draws = draws + ?, updated_at = unixepoch()
      WHERE id = ?
    `,
    args: [input.ratingAfter, winIncrement, lossIncrement, drawIncrement, input.campId],
  });

  await db.execute({
    sql: `
      INSERT INTO camp_bouts (
        id, camp_id, game_id, opponent_bot_id, opponent_name, opponent_level, opponent_rating,
        camp_side, outcome, rating_before, rating_after, report_json
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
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
