import { describe, expect, it } from 'vitest';
import {
  AnalyzeGameSchema,
  AnalyzePositionSchema,
  BotMoveSchema,
  GameSearchSchema,
  OpeningGamesSchema,
  OpeningStatsSchema,
  ReportFairPlaySchema,
  SaveBotGameSchema,
  SaveLocalGameSchema,
} from '../../../shared/validation/api';

const uuidGameId = '54718574-8df5-48cc-97f4-16349bf43402';

describe('API validation schemas', () => {
  it('accepts UUID-format game ids for bot saves, local saves, and fair-play reports', () => {
    expect(SaveBotGameSchema.safeParse({
      id: uuidGameId,
      result: 'black',
      resultReason: 'resignation',
      playerColor: 'white',
      level: 4,
      botId: 'phra-suman',
      moves: [{ from: { row: 2, col: 0 }, to: { row: 3, col: 0 } }],
      finalBoard: [[null]],
      moveCount: 1,
      timeControl: {
        initial: 600,
        increment: 0,
      },
      playerName: 'Anonymous',
    }).success).toBe(true);

    expect(SaveLocalGameSchema.safeParse({
      id: uuidGameId,
      result: 'draw',
      resultReason: 'agreement',
      whiteName: 'White',
      blackName: 'Black',
      moves: [{ from: { row: 2, col: 0 }, to: { row: 3, col: 0 } }],
      finalBoard: [[null]],
      moveCount: 1,
      timeControl: {
        initial: 600,
        increment: 0,
      },
    }).success).toBe(true);

    expect(ReportFairPlaySchema.safeParse({
      gameId: uuidGameId,
      message: 'test',
    }).success).toBe(true);
  });

  it('accepts bot saves for immediate resignations with zero moves played', () => {
    expect(SaveBotGameSchema.safeParse({
      id: uuidGameId,
      result: 'black',
      resultReason: 'resignation',
      playerColor: 'white',
      level: 4,
      botId: 'phra-suman',
      moves: [],
      finalBoard: [[null]],
      moveCount: 0,
      timeControl: {
        initial: 600,
        increment: 0,
      },
      playerName: 'Anonymous',
    }).success).toBe(true);
  });

  it('accepts new bot levels and rejects levels above the supported cap', () => {
    const basePayload = {
      id: uuidGameId,
      result: 'black' as const,
      resultReason: 'resignation',
      playerColor: 'white' as const,
      botId: 'ajarn-krailert',
      moves: [],
      finalBoard: [[null]],
      moveCount: 0,
      timeControl: {
        initial: 600,
        increment: 0,
      },
      playerName: 'Anonymous',
    };

    expect(SaveBotGameSchema.safeParse({ ...basePayload, level: 12 }).success).toBe(true);
    expect(SaveBotGameSchema.safeParse({ ...basePayload, level: 13 }).success).toBe(false);
    expect(BotMoveSchema.safeParse({ position: '8/8/8/8/8/8/8/8 w', level: 12 }).success).toBe(true);
    expect(BotMoveSchema.safeParse({ position: '8/8/8/8/8/8/8/8 w', level: 13 }).success).toBe(false);
  });

  it('caps analysis requests to protect engine resources', () => {
    expect(AnalyzeGameSchema.safeParse({
      moves: Array.from({ length: 241 }, () => ({})),
    }).success).toBe(false);

    expect(AnalyzeGameSchema.safeParse({
      moves: [{}],
      movetimeMs: 30_000,
    }).success).toBe(false);

    expect(AnalyzePositionSchema.safeParse({
      position: '8/8/8/8/8/8/8/8 w - - 0 1',
      movetimeMs: 30_000,
    }).success).toBe(false);

    expect(AnalyzePositionSchema.safeParse({
      position: 'x'.repeat(201),
    }).success).toBe(false);

    expect(AnalyzePositionSchema.safeParse({
      position: '8/8/8/8/8/8/8/8 w - - 0 1',
      multipv: 5,
    }).success).toBe(false);
  });

  it('validates public game search and opening explorer queries', () => {
    expect(GameSearchSchema.safeParse({
      page: '1',
      limit: '20',
      player: '  Prab  ',
      result: 'draw',
      gameMode: 'bot',
      rated: 'true',
    }).success).toBe(true);

    expect(GameSearchSchema.safeParse({
      gameMode: 'blitz',
    }).success).toBe(false);

    expect(GameSearchSchema.safeParse({
      player: 'a',
    }).success).toBe(false);

    expect(OpeningStatsSchema.safeParse({
      position: 'hash-with-counting',
    }).success).toBe(true);

    expect(OpeningGamesSchema.safeParse({
      position: 'hash-with-counting',
      move: 'e2e4',
      page: 0,
      limit: 20,
    }).success).toBe(true);
  });
});
