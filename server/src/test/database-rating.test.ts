import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const INITIAL_RATING = 500;
const RATED_WIN_DELTA = 12;
const WHITE_WIN_RATING = INITIAL_RATING + RATED_WIN_DELTA;
const BLACK_LOSS_RATING = INITIAL_RATING - RATED_WIN_DELTA;

describe('database rated game persistence', () => {
  let tempDir: string;
  const originalTursoDatabaseUrl = process.env.TURSO_DATABASE_URL;
  const originalTursoAuthToken = process.env.TURSO_AUTH_TOKEN;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-03-22T00:00:00Z'));
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'thaichess-db-test-'));
    process.env.DATA_DIR = tempDir;
    process.env.TURSO_DATABASE_URL = '';
    process.env.TURSO_AUTH_TOKEN = '';
  });

  afterEach(async () => {
    vi.useRealTimers();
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

  it('starts newly inserted users at 500 rating', async () => {
    const database = await import('../database');

    await database.initDatabase();

    const directUser = await database.upsertUserByEmail({
      id: 'direct-user',
      email: 'direct@example.com',
      role: 'user',
    });

    expect(directUser?.rating).toBe(500);

    const client = database.getDatabaseConfig().client;
    await client.execute({
      sql: `
        INSERT INTO users (id, email, rating)
        VALUES (?, ?, ?)
      `,
      args: ['legacy-default-user', 'legacy-default@example.com', 1500],
    });

    const legacyDefaultUser = await database.getUserById('legacy-default-user');
    expect(legacyDefaultUser?.rating).toBe(500);
  });

  it('applies Elo exactly once for rated quick-play games', async () => {
    const database = await import('../database');

    await database.initDatabase();

    const white = await database.upsertUserByEmail({
      id: 'white-user',
      email: 'white@example.com',
      role: 'user',
    });
    const black = await database.upsertUserByEmail({
      id: 'black-user',
      email: 'black@example.com',
      role: 'user',
    });

    expect(white?.rating).toBe(INITIAL_RATING);
    expect(black?.rating).toBe(INITIAL_RATING);

    await database.saveCompletedGame({
      id: 'rated-game-1',
      result: 'white',
      resultReason: 'checkmate',
      whiteUserId: 'white-user',
      blackUserId: 'black-user',
      rated: true,
      gameMode: 'quick_play',
      timeControl: { initial: 300, increment: 0 },
      moves: [],
      finalBoard: [],
      moveCount: 42,
    });

    const whiteAfterFirst = await database.getUserById('white-user');
    const blackAfterFirst = await database.getUserById('black-user');
    const savedGame = await database.getGame('rated-game-1');

    expect(whiteAfterFirst?.rating).toBe(WHITE_WIN_RATING);
    expect(blackAfterFirst?.rating).toBe(BLACK_LOSS_RATING);
    expect(whiteAfterFirst?.rated_games).toBe(1);
    expect(blackAfterFirst?.rated_games).toBe(1);
    expect(whiteAfterFirst?.wins).toBe(1);
    expect(blackAfterFirst?.losses).toBe(1);
    expect(savedGame?.rated).toBe(1);
    expect(savedGame?.game_mode).toBe('quick_play');
    expect(savedGame?.white_rating_before).toBe(INITIAL_RATING);
    expect(savedGame?.black_rating_before).toBe(INITIAL_RATING);
    expect(savedGame?.white_rating_after).toBe(WHITE_WIN_RATING);
    expect(savedGame?.black_rating_after).toBe(BLACK_LOSS_RATING);

    await database.saveCompletedGame({
      id: 'rated-game-1',
      result: 'white',
      resultReason: 'checkmate',
      whiteUserId: 'white-user',
      blackUserId: 'black-user',
      rated: true,
      gameMode: 'quick_play',
      timeControl: { initial: 300, increment: 0 },
      moves: [],
      finalBoard: [],
      moveCount: 42,
    });

    const whiteAfterSecond = await database.getUserById('white-user');
    const blackAfterSecond = await database.getUserById('black-user');

    expect(whiteAfterSecond?.rating).toBe(WHITE_WIN_RATING);
    expect(blackAfterSecond?.rating).toBe(BLACK_LOSS_RATING);
    expect(whiteAfterSecond?.rated_games).toBe(1);
    expect(blackAfterSecond?.rated_games).toBe(1);
  });

  it('applies Elo exactly once when duplicate rated saves race concurrently', async () => {
    const database = await import('../database');

    await database.initDatabase();

    await database.upsertUserByEmail({
      id: 'white-user',
      email: 'white@example.com',
      role: 'user',
    });
    await database.upsertUserByEmail({
      id: 'black-user',
      email: 'black@example.com',
      role: 'user',
    });

    const payload = {
      id: 'rated-game-race',
      result: 'white' as const,
      resultReason: 'checkmate',
      whiteUserId: 'white-user',
      blackUserId: 'black-user',
      rated: true,
      gameMode: 'quick_play',
      timeControl: { initial: 300, increment: 0 },
      moves: [],
      finalBoard: [],
      moveCount: 42,
    };

    vi.useRealTimers();
    const [first, second] = await Promise.all([
      database.saveCompletedGame(payload),
      database.saveCompletedGame(payload),
    ]);
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-03-22T00:00:00Z'));

    const whiteAfter = await database.getUserById('white-user');
    const blackAfter = await database.getUserById('black-user');
    const savedGame = await database.getGame('rated-game-race');

    expect(whiteAfter?.rating).toBe(WHITE_WIN_RATING);
    expect(blackAfter?.rating).toBe(BLACK_LOSS_RATING);
    expect(whiteAfter?.rated_games).toBe(1);
    expect(blackAfter?.rated_games).toBe(1);
    expect(savedGame?.white_rating_after).toBe(WHITE_WIN_RATING);
    expect(savedGame?.black_rating_after).toBe(BLACK_LOSS_RATING);
    expect([first.ratingChange, second.ratingChange]).toEqual([
      {
        whiteBefore: INITIAL_RATING,
        blackBefore: INITIAL_RATING,
        whiteAfter: WHITE_WIN_RATING,
        blackAfter: BLACK_LOSS_RATING,
      },
      {
        whiteBefore: INITIAL_RATING,
        blackBefore: INITIAL_RATING,
        whiteAfter: WHITE_WIN_RATING,
        blackAfter: BLACK_LOSS_RATING,
      },
    ]);
  });

  it('keeps mixed-auth games casual with no rating changes', async () => {
    const database = await import('../database');

    await database.initDatabase();

    await database.upsertUserByEmail({
      id: 'white-user',
      email: 'white@example.com',
      role: 'user',
    });

    await database.saveCompletedGame({
      id: 'casual-game-1',
      result: 'draw',
      resultReason: 'draw_agreement',
      whiteUserId: 'white-user',
      blackUserId: null,
      rated: true,
      gameMode: 'quick_play',
      timeControl: { initial: 300, increment: 0 },
      moves: [],
      finalBoard: [],
      moveCount: 18,
    });

    const whiteAfter = await database.getUserById('white-user');
    const savedGame = await database.getGame('casual-game-1');

    expect(whiteAfter?.rating).toBe(INITIAL_RATING);
    expect(whiteAfter?.rated_games).toBe(0);
    expect(savedGame?.rated).toBe(0);
    expect(savedGame?.white_rating_after).toBeNull();
  });

  it('returns leaderboard entries ordered by rating with public display names', async () => {
    const database = await import('../database');

    await database.initDatabase();

    await database.upsertUserByEmail({
      id: 'top-user',
      email: 'topplayer@example.com',
      role: 'user',
    });
    await database.upsertUserByEmail({
      id: 'second-user',
      email: 'second@example.com',
      role: 'user',
    });
    await database.updateUsername('top-user', 'Champion');

    await database.saveCompletedGame({
      id: 'leaderboard-game-1',
      result: 'white',
      resultReason: 'checkmate',
      whiteUserId: 'top-user',
      blackUserId: 'second-user',
      rated: true,
      gameMode: 'quick_play',
      timeControl: { initial: 300, increment: 0 },
      moves: [],
      finalBoard: [],
      moveCount: 20,
    });

    const leaderboard = await database.getLeaderboard(10, 0);
    const total = await database.getLeaderboardCount();

    expect(total).toBe(2);
    expect(leaderboard).toHaveLength(2);
    expect(leaderboard[0]).toMatchObject({
      id: 'top-user',
      display_name: 'Champion',
      rating: WHITE_WIN_RATING,
      rated_games: 1,
      wins: 1,
      losses: 0,
      draws: 0,
      provisional: true,
    });
    expect(leaderboard[1]).toMatchObject({
      id: 'second-user',
      display_name: 'se***',
      rating: BLACK_LOSS_RATING,
      rated_games: 1,
      wins: 0,
      losses: 1,
      draws: 0,
      provisional: true,
    });
  });

  it('filters recent games and counts by rated status while including bot games in the shared history', async () => {
    const database = await import('../database');

    await database.initDatabase();

    await database.upsertUserByEmail({
      id: 'rated-white',
      email: 'rated-white@example.com',
      role: 'user',
    });
    await database.upsertUserByEmail({
      id: 'rated-black',
      email: 'rated-black@example.com',
      role: 'user',
    });

    await database.saveCompletedGame({
      id: 'rated-game-filter',
      result: 'white',
      resultReason: 'checkmate',
      whiteUserId: 'rated-white',
      blackUserId: 'rated-black',
      rated: true,
      gameMode: 'quick_play',
      timeControl: { initial: 300, increment: 0 },
      moves: [],
      finalBoard: [],
      moveCount: 22,
    });
    vi.advanceTimersByTime(1000);

    await database.saveCompletedGame({
      id: 'casual-game-filter',
      result: 'draw',
      resultReason: 'draw_agreement',
      whiteUserId: null,
      blackUserId: null,
      rated: false,
      gameMode: 'private',
      timeControl: { initial: 300, increment: 0 },
      moves: [],
      finalBoard: [],
      moveCount: 18,
    });
    vi.advanceTimersByTime(1000);

    await database.saveCompletedGame({
      id: 'bot-game-filter',
      result: 'white',
      resultReason: 'checkmate',
      whiteName: 'Guest Player',
      blackName: 'Makruk Bot Lv.3',
      whiteUserId: null,
      blackUserId: null,
      rated: false,
      gameMode: 'bot',
      opponentName: 'Makruk Bot Lv.3',
      botLevel: 3,
      botColor: 'black',
      timeControl: { initial: 600, increment: 0 },
      moves: [],
      finalBoard: [],
      moveCount: 28,
    });

    const allGames = await database.getRecentGames(10, 0, 'all');
    const ratedGames = await database.getRecentGames(10, 0, 'rated');
    const casualGames = await database.getRecentGames(10, 0, 'casual');
    const botGames = await database.getRecentGames(10, 0, 'bot');
    const allCount = await database.getGameCount('all');
    const ratedCount = await database.getGameCount('rated');
    const casualCount = await database.getGameCount('casual');
    const botCount = await database.getGameCount('bot');
    const botStats = await database.getBotPerformanceStats();

    expect(allGames).toHaveLength(3);
    expect(ratedGames).toHaveLength(1);
    expect(casualGames).toHaveLength(1);
    expect(botGames).toHaveLength(1);
    expect(allGames.map(game => game.id)).toContain('bot-game-filter');
    expect(allGames.map(game => game.id)).toContain('rated-game-filter');
    expect(allGames.map(game => game.id)).toContain('casual-game-filter');
    expect(ratedGames[0]?.id).toBe('rated-game-filter');
    expect(casualGames[0]?.id).toBe('casual-game-filter');
    expect(botGames[0]?.id).toBe('bot-game-filter');
    const summaries = await database.getRecentGames(10, 0, 'all', { includeMoves: false });
    expect(summaries).toHaveLength(3);
    expect(summaries.every((game) => game.moves === '[]' && game.final_board === '[]')).toBe(true);
    expect(botGames[0]?.game_type).toBe('bot');
    expect(botGames[0]?.opponent_name).toBe('Makruk Bot Lv.3');
    expect(allCount).toBe(3);
    expect(ratedCount).toBe(1);
    expect(casualCount).toBe(1);
    expect(botCount).toBe(1);
    expect(botStats).toMatchObject({
      gamesCount: 1,
      winRate: 100,
      highestBotLevelDefeated: 3,
    });
    expect(botStats.bots.find(bot => bot.botId === 'krailert')).toEqual({
      botId: 'krailert',
      gamesCount: 1,
      botWins: 0,
      botLosses: 1,
      draws: 0,
      botWinRate: 0,
      playersWhoBeatBot: 1,
    });
  });

  it('attributes legacy bot games by recorded level when two personas shared a name', async () => {
    const database = await import('../database');

    await database.initDatabase();

    await database.saveCompletedGame({
      id: 'legacy-kiet-level-6',
      result: 'white',
      resultReason: 'checkmate',
      whiteName: 'Legacy Player',
      blackName: 'Kiet Intharat',
      whiteUserId: null,
      blackUserId: null,
      rated: false,
      gameMode: 'bot',
      gameType: 'bot',
      opponentType: 'bot',
      opponentName: 'Kiet Intharat',
      botLevel: 6,
      botColor: 'black',
      timeControl: { initial: 600, increment: 0 },
      moves: [],
      finalBoard: [],
      moveCount: 24,
    });

    await database.saveCompletedGame({
      id: 'master-kiet-level-11',
      result: 'white',
      resultReason: 'checkmate',
      whiteName: 'Master Player',
      blackName: 'Kiet Intharat',
      whiteUserId: null,
      blackUserId: null,
      rated: false,
      gameMode: 'bot',
      gameType: 'bot',
      opponentType: 'bot',
      opponentName: 'Kiet Intharat',
      botLevel: 11,
      botColor: 'black',
      timeControl: { initial: 600, increment: 0 },
      moves: [],
      finalBoard: [],
      moveCount: 34,
    });

    const botStats = await database.getBotPerformanceStats();

    expect(botStats.bots.find(bot => bot.botId === 'kiet-archive')).toMatchObject({
      botId: 'kiet-archive',
      gamesCount: 1,
      botLosses: 1,
      botWins: 0,
    });
    expect(botStats.bots.find(bot => bot.botId === 'khun-intharat')).toMatchObject({
      botId: 'khun-intharat',
      gamesCount: 1,
      botLosses: 1,
      botWins: 0,
    });
  });

  it('aggregates per-bot wins, losses, draws, and distinct players who beat each bot', async () => {
    const database = await import('../database');

    await database.initDatabase();

    await database.upsertUserByEmail({
      id: 'player-one',
      email: 'player-one@example.com',
      role: 'user',
    });
    await database.upsertUserByEmail({
      id: 'player-two',
      email: 'player-two@example.com',
      role: 'user',
    });

    await database.saveCompletedGame({
      id: 'bot-record-loss-1',
      result: 'white',
      resultReason: 'checkmate',
      whiteName: 'Player One',
      blackName: 'Ajarn Krailert',
      whiteUserId: 'player-one',
      blackUserId: null,
      rated: false,
      gameMode: 'bot',
      gameType: 'bot',
      opponentType: 'bot',
      opponentName: 'Ajarn Krailert',
      botLevel: 12,
      botColor: 'black',
      botId: 'ajarn-krailert',
      timeControl: { initial: 600, increment: 0 },
      moves: [],
      finalBoard: [],
      moveCount: 30,
    });

    await database.saveCompletedGame({
      id: 'bot-record-loss-2',
      result: 'black',
      resultReason: 'resignation',
      whiteName: 'Ajarn Krailert',
      blackName: 'Player Two',
      whiteUserId: null,
      blackUserId: 'player-two',
      rated: false,
      gameMode: 'bot',
      gameType: 'bot',
      opponentType: 'bot',
      opponentName: 'Ajarn Krailert',
      botLevel: 12,
      botColor: 'white',
      botId: 'ajarn-krailert',
      timeControl: { initial: 600, increment: 0 },
      moves: [],
      finalBoard: [],
      moveCount: 26,
    });

    await database.saveCompletedGame({
      id: 'bot-record-loss-repeat',
      result: 'white',
      resultReason: 'checkmate',
      whiteName: 'Player One',
      blackName: 'Ajarn Krailert',
      whiteUserId: 'player-one',
      blackUserId: null,
      rated: false,
      gameMode: 'bot',
      gameType: 'bot',
      opponentType: 'bot',
      opponentName: 'Ajarn Krailert',
      botLevel: 12,
      botColor: 'black',
      botId: 'ajarn-krailert',
      timeControl: { initial: 600, increment: 0 },
      moves: [],
      finalBoard: [],
      moveCount: 34,
    });

    await database.saveCompletedGame({
      id: 'bot-record-bot-win',
      result: 'black',
      resultReason: 'checkmate',
      whiteName: 'Player One',
      blackName: 'Saman Noi',
      whiteUserId: 'player-one',
      blackUserId: null,
      rated: false,
      gameMode: 'bot',
      gameType: 'bot',
      opponentType: 'bot',
      opponentName: 'Saman Noi',
      botLevel: 1,
      botColor: 'black',
      botId: 'saman-noi',
      timeControl: { initial: 600, increment: 0 },
      moves: [],
      finalBoard: [],
      moveCount: 20,
    });

    await database.saveCompletedGame({
      id: 'bot-record-draw',
      result: 'draw',
      resultReason: 'draw_agreement',
      whiteName: 'Saman Noi',
      blackName: 'Player Two',
      whiteUserId: null,
      blackUserId: 'player-two',
      rated: false,
      gameMode: 'bot',
      gameType: 'bot',
      opponentType: 'bot',
      opponentName: 'Saman Noi',
      botLevel: 1,
      botColor: 'white',
      botId: 'saman-noi',
      timeControl: { initial: 600, increment: 0 },
      moves: [],
      finalBoard: [],
      moveCount: 40,
    });

    const botStats = await database.getBotPerformanceStats();

    expect(botStats.bots.find(bot => bot.botId === 'ajarn-krailert')).toEqual({
      botId: 'ajarn-krailert',
      gamesCount: 3,
      botWins: 0,
      botLosses: 3,
      draws: 0,
      botWinRate: 0,
      playersWhoBeatBot: 2,
    });
    expect(botStats.bots.find(bot => bot.botId === 'saman-noi')).toEqual({
      botId: 'saman-noi',
      gamesCount: 2,
      botWins: 1,
      botLosses: 0,
      draws: 1,
      botWinRate: 50,
      playersWhoBeatBot: 0,
    });
  });

  it('excludes rated-restricted users from the leaderboard', async () => {
    const database = await import('../database');

    await database.initDatabase();

    await database.upsertUserByEmail({
      id: 'top-user',
      email: 'topplayer@example.com',
      role: 'user',
    });
    await database.upsertUserByEmail({
      id: 'second-user',
      email: 'second@example.com',
      role: 'user',
    });

    await database.saveCompletedGame({
      id: 'leaderboard-game-2',
      result: 'white',
      resultReason: 'checkmate',
      whiteUserId: 'top-user',
      blackUserId: 'second-user',
      rated: true,
      gameMode: 'quick_play',
      timeControl: { initial: 300, increment: 0 },
      moves: [],
      finalBoard: [],
      moveCount: 20,
    });

    await database.recordFairPlayEvent({
      userId: 'top-user',
      type: 'user_reported',
      gameId: 'leaderboard-game-2',
      reporterUserId: 'second-user',
    });

    const cases = await database.getFairPlayCases(10, 0, 'open');
    expect(cases).toHaveLength(1);

    await database.restrictUserForFairPlay(cases[0].id, 'admin-user', 'Restricted from rated play');

    const leaderboard = await database.getLeaderboard(10, 0);
    const total = await database.getLeaderboardCount();

    expect(total).toBe(1);
    expect(leaderboard).toHaveLength(1);
    expect(leaderboard[0]?.id).toBe('second-user');
  });

  it('reuses one open fair-play case across repeated signals and can clear restrictions later', async () => {
    const database = await import('../database');

    await database.initDatabase();

    await database.upsertUserByEmail({
      id: 'suspect-user',
      email: 'suspect@example.com',
      role: 'user',
    });
    await database.upsertUserByEmail({
      id: 'reporter-user',
      email: 'reporter@example.com',
      role: 'user',
    });

    const first = await database.recordFairPlayEvent({
      userId: 'suspect-user',
      type: 'analysis_blocked',
      gameId: 'game-a',
    });
    const second = await database.recordFairPlayEvent({
      userId: 'suspect-user',
      type: 'user_reported',
      gameId: 'game-b',
      reporterUserId: 'reporter-user',
    });

    expect(first.caseId).toBeTruthy();
    expect(second.caseId).toBe(first.caseId);

    const openCases = await database.getFairPlayCases(10, 0, 'open');
    expect(openCases).toHaveLength(1);
    expect(openCases[0]?.event_count).toBe(2);
    expect(openCases[0]?.latest_event_type).toBe('user_reported');

    const restricted = await database.restrictUserForFairPlay(openCases[0].id, 'admin-user', 'Manual restriction');
    expect(restricted).toBe(true);

    const restrictedUser = await database.getUserById('suspect-user');
    expect(restrictedUser?.fair_play_status).toBe('restricted');
    expect(restrictedUser?.rated_restricted_at).toBeTruthy();

    const cleared = await database.clearFairPlayRestriction('suspect-user', 'admin-user', 'Restriction lifted');
    expect(cleared).toBe(true);

    const clearedUser = await database.getUserById('suspect-user');
    expect(clearedUser?.fair_play_status).toBe('clear');
    expect(clearedUser?.rated_restricted_at).toBeNull();

    const reviewedCases = await database.getFairPlayCases(10, 0, 'reviewed');
    expect(reviewedCases).toHaveLength(1);
    expect(reviewedCases[0]?.user_id).toBe('suspect-user');
  });

  it('ranks established players before provisional players and exposes the provisional flag', async () => {
    const database = await import('../database');
    await database.initDatabase();
    const { db } = await import('../database/connection');

    await database.upsertUserByEmail({
      id: 'established-player',
      email: 'established@example.com',
      role: 'user',
    });
    await database.upsertUserByEmail({
      id: 'provisional-player',
      email: 'provisional@example.com',
      role: 'user',
    });
    await database.upsertUserByEmail({
      id: 'threshold-player',
      email: 'threshold@example.com',
      role: 'user',
    });

    await db.execute({
      sql: 'UPDATE users SET rating = ?, rated_games = ?, wins = ? WHERE id = ?',
      args: [1505, 10, 10, 'established-player'],
    });
    await db.execute({
      sql: 'UPDATE users SET rating = ?, rated_games = ?, wins = ? WHERE id = ?',
      args: [1513, 1, 1, 'provisional-player'],
    });
    await db.execute({
      sql: 'UPDATE users SET rating = ?, rated_games = ?, wins = ? WHERE id = ?',
      args: [1400, 5, 5, 'threshold-player'],
    });

    const leaderboard = await database.getLeaderboard(10, 0);

    expect(leaderboard.map((entry) => entry.id)).toEqual([
      'established-player',
      'threshold-player',
      'provisional-player',
    ]);
    expect(leaderboard[0]).toMatchObject({ rating: 1505, rated_games: 10, provisional: false });
    expect(leaderboard[1]).toMatchObject({ rating: 1400, rated_games: 5, provisional: false });
    expect(leaderboard[2]).toMatchObject({ rating: 1513, rated_games: 1, provisional: true });
  });

  it('tracks last played and 30-day recent games for both colors and active players', async () => {
    const database = await import('../database');
    await database.initDatabase();
    const { db } = await import('../database/connection');
    const now = Math.floor(Date.now() / 1000);
    const day = 24 * 60 * 60;

    for (const [id, email] of [
      ['white-player', 'white@example.com'],
      ['black-player', 'black@example.com'],
      ['old-player', 'old@example.com'],
      ['filler-player', 'filler@example.com'],
    ] as const) {
      await database.upsertUserByEmail({ id, email, role: 'user' });
    }

    const games = [
      { id: 'recent-white', whiteUserId: 'white-player', blackUserId: 'filler-player', rated: true, gameMode: 'quick_play', finishedAt: now - day },
      { id: 'recent-black', whiteUserId: 'filler-player', blackUserId: 'black-player', rated: true, gameMode: 'quick_play', finishedAt: now - 2 * day },
      { id: 'old-game', whiteUserId: 'old-player', blackUserId: 'filler-player', rated: true, gameMode: 'quick_play', finishedAt: now - 40 * day },
      { id: 'private-game', whiteUserId: 'white-player', blackUserId: 'filler-player', rated: true, gameMode: 'private', finishedAt: now - 3600 },
      { id: 'casual-game', whiteUserId: 'black-player', blackUserId: 'filler-player', rated: false, gameMode: 'quick_play', finishedAt: now - 3600 },
      { id: 'unfinished-game', whiteUserId: 'white-player', blackUserId: 'filler-player', rated: true, gameMode: 'quick_play', finishedAt: null },
    ] as const;

    for (const game of games) {
      await database.saveCompletedGame({
        id: game.id,
        result: 'white',
        resultReason: 'checkmate',
        whiteUserId: game.whiteUserId,
        blackUserId: game.blackUserId,
        rated: game.rated,
        gameMode: game.gameMode,
        timeControl: { initial: 300, increment: 0 },
        moves: [],
        finalBoard: [],
        moveCount: 10,
      });
      await db.execute({
        sql: 'UPDATE games SET finished_at = ? WHERE id = ?',
        args: [game.finishedAt, game.id],
      });
    }

    const leaderboard = await database.getLeaderboard(10, 0);
    const byId = (id: string) => leaderboard.find((entry) => entry.id === id);

    expect(byId('white-player')).toMatchObject({
      recent_games: 1,
      last_played_at: now - day,
    });
    expect(byId('black-player')).toMatchObject({
      recent_games: 1,
      last_played_at: now - 2 * day,
    });
    expect(byId('old-player')).toMatchObject({
      recent_games: 0,
      last_played_at: now - 40 * day,
    });

    const activePlayers = await database.getActivePlayers(5);
    expect(activePlayers.map((entry) => entry.id)).toEqual([
      'filler-player',
      'white-player',
      'black-player',
    ]);
    expect(activePlayers[0]).toMatchObject({ recent_games: 2, last_played_at: now - day });
    expect(activePlayers.find((entry) => entry.id === 'old-player')).toBeUndefined();
  });
});

describe('per-pace ratings', () => {
  let tempDir: string;
  const originalTursoDatabaseUrl = process.env.TURSO_DATABASE_URL;
  const originalTursoAuthToken = process.env.TURSO_AUTH_TOKEN;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'thaichess-db-test-'));
    process.env.DATA_DIR = tempDir;
    process.env.TURSO_DATABASE_URL = '';
    process.env.TURSO_AUTH_TOKEN = '';
  });

  afterEach(async () => {
    vi.resetModules();
    delete process.env.DATA_DIR;
    if (originalTursoDatabaseUrl === undefined) delete process.env.TURSO_DATABASE_URL;
    else process.env.TURSO_DATABASE_URL = originalTursoDatabaseUrl;
    if (originalTursoAuthToken === undefined) delete process.env.TURSO_AUTH_TOKEN;
    else process.env.TURSO_AUTH_TOKEN = originalTursoAuthToken;
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('keeps ratings isolated per pace while the global rating accumulates both', async () => {
    const database = await import('../database');
    await database.initDatabase();

    for (const id of ['alice', 'bob', 'carol']) {
      await database.upsertUserByEmail({ id, email: `${id}@example.com`, role: 'user' });
    }

    await database.saveCompletedGame({
      id: 'blitz-game',
      result: 'white',
      resultReason: 'checkmate',
      whiteUserId: 'alice',
      blackUserId: 'bob',
      rated: true,
      gameMode: 'quick_play',
      timeControl: { initial: 300, increment: 0 },
      moves: [],
      finalBoard: [],
      moveCount: 12,
    });
    await database.saveCompletedGame({
      id: 'bullet-game',
      result: 'white',
      resultReason: 'checkmate',
      whiteUserId: 'alice',
      blackUserId: 'carol',
      rated: true,
      gameMode: 'quick_play',
      timeControl: { initial: 60, increment: 0 },
      moves: [],
      finalBoard: [],
      moveCount: 12,
    });

    const blitz = await database.getLeaderboard(10, 0, 'blitz');
    expect(blitz.map((entry) => entry.id)).toEqual(['alice', 'bob']);
    expect(blitz[0]).toMatchObject({ rating: 512, rated_games: 1 });
    expect(blitz[1]).toMatchObject({ rating: 488, rated_games: 1 });

    const bullet = await database.getLeaderboard(10, 0, 'bullet');
    expect(bullet.map((entry) => entry.id)).toEqual(['alice', 'carol']);
    expect(bullet[0]).toMatchObject({ rating: 512, rated_games: 1 });
    expect(await database.getLeaderboardCount('bullet')).toBe(2);
    expect(await database.getLeaderboardCount('blitz')).toBe(2);
    expect(await database.getLeaderboardCount('rapid')).toBe(0);

    const allTime = await database.getLeaderboard(10, 0);
    expect(allTime.find((entry) => entry.id === 'alice')).toMatchObject({ rated_games: 2 });
  });
});
