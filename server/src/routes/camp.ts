import { Router, type RequestHandler } from 'express';
import { randomUUID } from 'node:crypto';
import { getAuthenticatedPlayer } from '../auth';
import {
  createCamp,
  createCampFixtures,
  getCampById,
  getCampByOwner,
  getCampFixtureById,
  getDivisionStandings,
  listCampBouts,
  listCampFixtures,
  listFeaturedCampBouts,
  listOtherCampsInDivision,
  markCampFixturePlayed,
  recordCampBout,
  recordCampDailyBout,
  saveCompletedGame,
  setCampSpecialization,
  updateCampLeague,
  updateCampProfile,
  listCampPointLedger,
  addCampSitePoints,
  deductCampSitePoints,
  getCampFixtureBet,
  listCampFixtureBets,
  createCampFixtureBet,
  settleCampFixtureBet,
  type CampBoutRecord,
  type CampFixtureBetRecord,
  type CampFixtureRecord,
  type CampPointLedgerRecord,
  type CampRecord,
  type CampStandingRow,
} from '../database';
import {
  CAMP_HOUSE_OPPONENTS,
  CAMP_STARTING_RATING,
  campLevelForRating,
  computeCampEloChange,
  dailyHouseOpponent,
  normalizeCampStyle,
  type CampArchetypeId,
  type CampBoutOutcome,
} from '../../../shared/campMode';
import {
  CAMP_LEAGUE_FIXTURES_PER_WEEK,
  divisionAfterWeek,
  getIsoWeekKey,
} from '../../../shared/campLeague';
import { campResultFromVsCampResult, type CampBoutSimulationResult } from '../../../shared/campBout';
import { getBotPersonaById } from '../../../shared/botPersonas';
import { getBotDisplayedStrength } from '../../../shared/botStrength';
import { runCampBoutSimulation, runCampVsCampBoutSimulation } from '../campBoutRunner';
import {
  CampBoutRequestSchema,
  CampFixtureBackSchema,
  CampProfileSchema,
  CampSpecializationRequestSchema,
} from '../../../shared/validation';
import { computeDailyBoutPoints } from '../../../shared/campPoints';
import { DEFAULT_STREAK_TIME_ZONE, toDayKeyInTimeZone } from '../../../shared/dailyStreak';
import {
  computeCampTrainingGain,
  getNextCampSpecializationUnlock,
  getUnlockedCampSpecializations,
  isCampSpecializationUnlocked,
  summarizeCampDailyStreak,
  type CampSpecializationId,
} from '../../../shared/campTraining';
import { logError } from '../logger';
import type { PieceColor } from '../../../shared/types';
import { asyncRoute } from './asyncRoute';

export interface CampRouterDeps {
  requireTrustedWriteOriginMiddleware?: RequestHandler;
}

const HOUSE_OPPONENT_BY_LEVEL = new Map(CAMP_HOUSE_OPPONENTS.map((opponent) => [opponent.level, opponent]));

function ownerKeyFor(player: { user: { id: string } | null; guestPlayerId: string | null }): string | null {
  if (player.user) return `user:${player.user.id}`;
  if (player.guestPlayerId) return `guest:${player.guestPlayerId}`;
  return null;
}

function campToDto(camp: CampRecord) {
  const level = campLevelForRating(camp.rating);
  const trainingPoints = Math.max(0, Number(camp.trainingPoints ?? 0));
  const todayKey = toDayKeyInTimeZone(new Date(), DEFAULT_STREAK_TIME_ZONE);
  const dailyStreak = summarizeCampDailyStreak({
    currentStreak: camp.dailyStreak ?? 0,
    longestStreak: camp.dailyStreakLongest ?? 0,
    lastDay: camp.dailyBoutLastDay ?? null,
  }, todayKey);
  const dailyOpponent = dailyHouseOpponent(camp.id, todayKey, level);
  const dailyPersona = getBotPersonaById(dailyOpponent.botId);
  return {
    id: camp.id,
    name: camp.name,
    archetype: camp.archetype,
    style: camp.style,
    rating: camp.rating,
    level,
    division: camp.leagueDivision,
    wins: camp.wins,
    losses: camp.losses,
    draws: camp.draws,
    trainingPoints,
    specialization: camp.specialization ?? null,
    unlockedSpecializations: getUnlockedCampSpecializations(trainingPoints),
    nextUnlock: getNextCampSpecializationUnlock(trainingPoints),
    dailyBout: {
      currentStreak: dailyStreak.currentStreak,
      longestStreak: dailyStreak.longestStreak,
      lastDay: dailyStreak.lastDay,
      qualifiedToday: dailyStreak.qualifiedToday,
      opponent: {
        botId: dailyOpponent.botId,
        level: dailyOpponent.level,
        name: dailyPersona.name,
        rating: getBotDisplayedStrength(dailyOpponent.level).rating,
      },
    },
    sitePoints: Math.max(0, Number(camp.sitePoints ?? 0)),
    createdAt: camp.createdAt,
    updatedAt: camp.updatedAt,
  };
}

function houseOpponents() {
  return CAMP_HOUSE_OPPONENTS.map((opponent) => {
    const persona = getBotPersonaById(opponent.botId);
    const strength = getBotDisplayedStrength(opponent.level);
    return {
      botId: opponent.botId,
      level: opponent.level,
      name: persona.name,
      rating: strength.rating,
      label: strength.label,
    };
  });
}

function boutToDto(bout: CampBoutRecord) {
  return {
    id: bout.id,
    gameId: bout.gameId,
    opponentBotId: bout.opponentBotId,
    opponentName: bout.opponentName,
    opponentLevel: bout.opponentLevel,
    opponentRating: bout.opponentRating,
    campSide: bout.campSide,
    outcome: bout.outcome,
    ratingBefore: bout.ratingBefore,
    ratingAfter: bout.ratingAfter,
    mode: bout.mode,
    trainingGained: bout.trainingGained ?? 0,
    report: bout.report,
    createdAt: bout.createdAt,
  };
}

function fixtureToDto(fixture: CampFixtureRecord, bet: CampFixtureBetRecord | null = null) {
  return {
    id: fixture.id,
    slot: fixture.slot,
    weekKey: fixture.weekKey,
    division: fixture.division,
    opponentCampId: fixture.opponentCampId,
    opponentBotId: fixture.opponentBotId,
    opponentName: fixture.opponentName,
    opponentLevel: fixture.opponentLevel,
    opponentRating: fixture.opponentRating,
    opponentSpecialization: fixture.opponentSpecialization,
    status: fixture.status,
    gameId: fixture.gameId,
    boutId: fixture.boutId,
    outcome: fixture.outcome,
    bet: bet ? betToDto(bet) : null,
  };
}

function betToDto(bet: CampFixtureBetRecord) {
  return {
    id: bet.id,
    fixtureId: bet.fixtureId,
    stake: bet.stake,
    status: bet.status,
    payout: bet.payout,
    createdAt: bet.createdAt,
    settledAt: bet.settledAt,
  };
}

function ledgerToDto(entry: CampPointLedgerRecord) {
  return {
    id: entry.id,
    amount: entry.amount,
    reason: entry.reason,
    referenceId: entry.referenceId,
    balanceAfter: entry.balanceAfter,
    createdAt: entry.createdAt,
  };
}

function standingsToDto(rows: CampStandingRow[]) {
  return rows.map((row) => ({
    campId: row.campId,
    name: row.name,
    rating: row.rating,
    played: row.played,
    wins: row.wins,
    losses: row.losses,
    draws: row.draws,
    points: row.points,
    rank: row.rank,
  }));
}

async function generateLeagueFixtures(camp: CampRecord, weekKey: string): Promise<CampFixtureRecord[]> {
  const campLevel = campLevelForRating(camp.rating);
  const division = camp.leagueDivision;
  const otherCamps = await listOtherCampsInDivision(division, camp.id, CAMP_LEAGUE_FIXTURES_PER_WEEK - 1);

  const fixtures: Array<Parameters<typeof createCampFixtures>[0][number]> = [];
  let slot = 1;

  for (const other of otherCamps) {
    fixtures.push({
      campId: camp.id,
      weekKey,
      division,
      slot,
      opponentCampId: other.id,
      opponentBotId: null,
      opponentName: other.name,
      opponentLevel: campLevelForRating(other.rating),
      opponentRating: other.rating,
      opponentArchetype: other.archetype,
      opponentSpecialization: other.specialization,
      opponentStyle: other.style,
    });
    slot += 1;
  }

  const houses = [...CAMP_HOUSE_OPPONENTS].sort(
    (a, b) => Math.abs(a.level - campLevel) - Math.abs(b.level - campLevel),
  );
  let houseIndex = 0;
  while (slot <= CAMP_LEAGUE_FIXTURES_PER_WEEK) {
    const house = houses[houseIndex % houses.length];
    const persona = getBotPersonaById(house.botId);
    fixtures.push({
      campId: camp.id,
      weekKey,
      division,
      slot,
      opponentCampId: null,
      opponentBotId: house.botId,
      opponentName: persona.name,
      opponentLevel: house.level,
      opponentRating: getBotDisplayedStrength(house.level).rating,
      opponentArchetype: null,
      opponentStyle: null,
    });
    slot += 1;
    houseIndex += 1;
  }

  await createCampFixtures(fixtures);
  return await listCampFixtures(camp.id, weekKey);
}

async function ensureCampLeague(currentCamp: CampRecord) {
  const weekKey = getIsoWeekKey(new Date());
  let camp = currentCamp;

  if (camp.leagueWeek !== weekKey) {
    let division = camp.leagueDivision;
    if (camp.leagueWeek) {
      const previousStandings = await getDivisionStandings(camp.leagueWeek, division);
      const ownRow = previousStandings.find((row) => row.campId === camp.id);
      if (ownRow) {
        division = divisionAfterWeek({
          division,
          rank: ownRow.rank,
          total: previousStandings.length,
        }).division;
      }
    }
    await updateCampLeague({ id: camp.id, division, weekKey });
    camp = {
      ...camp,
      leagueDivision: division,
      leagueWeek: weekKey,
    };
  }

  let fixtures = await listCampFixtures(camp.id, weekKey);
  if (fixtures.length === 0) {
    fixtures = await generateLeagueFixtures(camp, weekKey);
  }
  const standings = await getDivisionStandings(weekKey, divisionForCamp(camp));
  const bets = await listCampFixtureBets(camp.id, weekKey);
  const betByFixtureId = new Map(bets.map((bet) => [bet.fixtureId, bet]));

  return {
    camp,
    league: {
      weekKey,
      division: divisionForCamp(camp),
      fixtures: fixtures.map((fixture) => fixtureToDto(fixture, betByFixtureId.get(fixture.id) ?? null)),
      standings: standingsToDto(standings),
    },
  };
}

function divisionForCamp(camp: CampRecord): number {
  return camp.leagueDivision;
}

export function createCampRouter(deps: CampRouterDeps = {}) {
  const router = Router();
  const writeMiddleware = deps.requireTrustedWriteOriginMiddleware ?? ((_req, _res, next) => next());
  const boutsInFlight = new Set<string>();

  router.get('/api/camp', asyncRoute(async (req, res) => {
    const player = await getAuthenticatedPlayer(req);
    const ownerKey = player ? ownerKeyFor(player) : null;
    if (!ownerKey) {
      res.status(401).json({ error: 'Sign in or start a guest session to run a camp.' });
      return;
    }

    try {
      const storedCamp = await getCampByOwner(ownerKey);
      if (!storedCamp) {
        res.json({
          camp: null,
          opponents: houseOpponents(),
          bouts: [],
          league: null,
          pointLedger: [],
        });
        return;
      }
      const { camp, league } = await ensureCampLeague(storedCamp);
      const bouts = await listCampBouts(camp.id, 8);
      const ledger = await listCampPointLedger(camp.id, 8);
      res.json({
        camp: campToDto(camp),
        opponents: houseOpponents(),
        bouts: bouts.map(boutToDto),
        league,
        pointLedger: ledger.map(ledgerToDto),
      });
    } catch (error) {
      logError('camp_load_failed', error, { ownerKey });
      res.status(500).json({ error: 'Failed to load camp' });
    }
  }));

  router.post('/api/camp', writeMiddleware, asyncRoute(async (req, res) => {
    const player = await getAuthenticatedPlayer(req);
    const ownerKey = player ? ownerKeyFor(player) : null;
    if (!ownerKey) {
      res.status(401).json({ error: 'Sign in or start a guest session to run a camp.' });
      return;
    }

    const parsed = CampProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      const flattened = parsed.error.flatten();
      const fieldError = Object.values(flattened.fieldErrors).find((errors) => errors && errors.length > 0)?.[0];
      res.status(400).json({ error: fieldError || flattened.formErrors[0] || 'Invalid camp profile' });
      return;
    }

    const archetype = parsed.data.archetype as CampArchetypeId;
    const style = normalizeCampStyle(archetype, {
      aggression: parsed.data.aggression,
      caution: parsed.data.caution,
      trickiness: parsed.data.trickiness,
    });

    try {
      const existing = await getCampByOwner(ownerKey);
      const camp = existing
        ? await updateCampProfile({
          id: existing.id,
          name: parsed.data.name,
          archetype,
          style,
        })
        : await createCamp({
          ownerKey,
          name: parsed.data.name,
          archetype,
          style,
          rating: CAMP_STARTING_RATING,
        });
      if (!camp) {
        res.status(500).json({ error: 'Failed to save camp' });
        return;
      }
      const bouts = await listCampBouts(camp.id, 8);
      res.json({ camp: campToDto(camp), bouts: bouts.map(boutToDto) });
    } catch (error) {
      logError('camp_save_failed', error, { ownerKey });
      res.status(500).json({ error: 'Failed to save camp' });
    }
  }));

  router.get('/api/camp/profile/:campId', asyncRoute(async (req, res) => {
    try {
      const camp = await getCampById(req.params.campId);
      if (!camp) {
        res.status(404).json({ error: 'Camp not found' });
        return;
      }
      const bouts = await listCampBouts(camp.id, 8);
      res.json({ camp: campToDto(camp), bouts: bouts.map(boutToDto) });
    } catch (error) {
      logError('camp_profile_failed', error, { campId: req.params.campId });
      res.status(500).json({ error: 'Failed to load camp profile' });
    }
  }));

  router.post('/api/camp/bout', writeMiddleware, asyncRoute(async (req, res) => {
    const player = await getAuthenticatedPlayer(req);
    const ownerKey = player ? ownerKeyFor(player) : null;
    if (!ownerKey) {
      res.status(401).json({ error: 'Sign in or start a guest session to run a camp.' });
      return;
    }

    const parsed = CampBoutRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Choose a valid sparring opponent' });
      return;
    }

    const opponent = HOUSE_OPPONENT_BY_LEVEL.get(parsed.data.opponentLevel);
    if (!opponent) {
      res.status(400).json({ error: 'Choose a valid sparring opponent' });
      return;
    }

    const camp = await getCampByOwner(ownerKey);
    if (!camp) {
      res.status(400).json({ error: 'Create a camp before scheduling a bout.' });
      return;
    }

    if (boutsInFlight.has(camp.id)) {
      res.status(409).json({ error: 'Your camp already has a bout in progress.' });
      return;
    }
    boutsInFlight.add(camp.id);

    try {
      const persona = getBotPersonaById(opponent.botId);
      const opponentRating = getBotDisplayedStrength(opponent.level).rating;
      const campLevel = campLevelForRating(camp.rating);
      const campSide: PieceColor = (camp.wins + camp.losses + camp.draws) % 2 === 0 ? 'white' : 'black';

      const simulation = await runCampBoutSimulation({
        campArchetype: camp.archetype,
        campStyle: camp.style,
        campLevel,
        campSpecialization: camp.specialization ?? null,
        campColor: campSide,
        opponentBotId: opponent.botId,
        opponentLevel: opponent.level,
        seed: Math.floor(Math.random() * 2 ** 31),
      });

      const outcome: CampBoutOutcome = simulation.outcome;
      const { ratingBefore, ratingAfter } = computeCampEloChange(camp.rating, opponentRating, outcome);
      const trainingGained = computeCampTrainingGain({
        outcome,
        campRating: camp.rating,
        opponentRating,
        mode: 'sparring',
      });
      const winner: 'white' | 'black' | 'draw' = outcome === 'draw'
        ? 'draw'
        : outcome === 'win'
          ? campSide
          : campSide === 'white' ? 'black' : 'white';
      const botColor: PieceColor = campSide === 'white' ? 'black' : 'white';
      const gameId = randomUUID();
      const userId = player?.user?.id ?? null;
      const whiteName = campSide === 'white' ? camp.name : persona.name;
      const blackName = campSide === 'black' ? camp.name : persona.name;

      await saveCompletedGame({
        id: gameId,
        result: winner,
        resultReason: simulation.resultReason,
        whiteName,
        blackName,
        whiteUserId: campSide === 'white' ? userId : null,
        blackUserId: campSide === 'black' ? userId : null,
        rated: false,
        gameMode: 'camp',
        gameType: 'bot',
        opponentType: 'bot',
        opponentName: persona.name,
        botLevel: opponent.level,
        botColor,
        botId: opponent.botId,
        timeControl: { initial: 0, increment: 0 },
        moves: simulation.moves,
        finalBoard: simulation.finalBoard,
        moveCount: simulation.moveCount,
      });

      const bout = await recordCampBout({
        campId: camp.id,
        gameId,
        opponentBotId: opponent.botId,
        opponentName: persona.name,
        opponentLevel: opponent.level,
        opponentRating,
        campSide,
        outcome,
        ratingBefore,
        ratingAfter,
        mode: 'sparring',
        trainingGained,
        report: {
          campSide: simulation.campSide,
          outcome,
          resultReason: simulation.resultReason,
          moveCount: simulation.moveCount,
          campStats: simulation.campStats,
          opponentStats: simulation.opponentStats,
          turningPoint: simulation.turningPoint,
          moves: simulation.moves,
        },
      });

      const updatedCamp = await getCampByOwner(ownerKey);
      res.json({
        bout: boutToDto(bout),
        camp: updatedCamp ? campToDto(updatedCamp) : campToDto(camp),
      });
    } catch (error) {
      logError('camp_bout_failed', error, { ownerKey, campId: camp.id });
      res.status(500).json({ error: 'The bout could not be simulated' });
    } finally {
      boutsInFlight.delete(camp.id);
    }
  }));

  router.post('/api/camp/league/:fixtureId/play', writeMiddleware, asyncRoute(async (req, res) => {
    const player = await getAuthenticatedPlayer(req);
    const ownerKey = player ? ownerKeyFor(player) : null;
    if (!ownerKey) {
      res.status(401).json({ error: 'Sign in or start a guest session to run a camp.' });
      return;
    }

    const camp = await getCampByOwner(ownerKey);
    if (!camp) {
      res.status(400).json({ error: 'Create a camp before playing a league fixture.' });
      return;
    }

    const fixtureId = String(req.params.fixtureId ?? '');
    const fixture = await getCampFixtureById(fixtureId);
    if (!fixture || fixture.campId !== camp.id) {
      res.status(404).json({ error: 'League fixture not found' });
      return;
    }
    if (fixture.status !== 'pending') {
      res.status(400).json({ error: 'This fixture has already been played.' });
      return;
    }
    if (fixture.weekKey !== getIsoWeekKey(new Date())) {
      res.status(400).json({ error: 'This fixture belongs to a past week.' });
      return;
    }
    if (boutsInFlight.has(camp.id)) {
      res.status(409).json({ error: 'Your camp already has a bout in progress.' });
      return;
    }
    boutsInFlight.add(camp.id);

    try {
      const campLevel = campLevelForRating(camp.rating);
      const campSide: PieceColor = (camp.wins + camp.losses + camp.draws) % 2 === 0 ? 'white' : 'black';

      let simulation: CampBoutSimulationResult;
      if (fixture.opponentCampId && fixture.opponentArchetype && fixture.opponentStyle) {
        const campCombatant = {
          archetype: camp.archetype,
          style: camp.style,
          level: campLevel,
          specialization: camp.specialization ?? null,
        };
        const opponentCombatant = {
          archetype: fixture.opponentArchetype,
          style: fixture.opponentStyle,
          level: fixture.opponentLevel,
          specialization: fixture.opponentSpecialization ?? null,
        };
        const raw = await runCampVsCampBoutSimulation({
          white: campSide === 'white' ? campCombatant : opponentCombatant,
          black: campSide === 'white' ? opponentCombatant : campCombatant,
          seed: Math.floor(Math.random() * 2 ** 31),
        });
        simulation = campResultFromVsCampResult(raw, campSide);
      } else {
        simulation = await runCampBoutSimulation({
          campArchetype: camp.archetype,
          campStyle: camp.style,
          campLevel,
          campSpecialization: camp.specialization ?? null,
          campColor: campSide,
          opponentBotId: fixture.opponentBotId ?? CAMP_HOUSE_OPPONENTS[0].botId,
          opponentLevel: fixture.opponentLevel,
          seed: Math.floor(Math.random() * 2 ** 31),
        });
      }

      const outcome: CampBoutOutcome = simulation.outcome;
      const { ratingBefore, ratingAfter } = computeCampEloChange(camp.rating, fixture.opponentRating, outcome);
      const trainingGained = computeCampTrainingGain({
        outcome,
        campRating: camp.rating,
        opponentRating: fixture.opponentRating,
        mode: 'league',
      });
      const winner: 'white' | 'black' | 'draw' = outcome === 'draw'
        ? 'draw'
        : outcome === 'win'
          ? campSide
          : campSide === 'white' ? 'black' : 'white';
      const botColor: PieceColor = campSide === 'white' ? 'black' : 'white';
      const gameId = randomUUID();
      const userId = player?.user?.id ?? null;
      const whiteName = campSide === 'white' ? camp.name : fixture.opponentName;
      const blackName = campSide === 'black' ? camp.name : fixture.opponentName;

      await saveCompletedGame({
        id: gameId,
        result: winner,
        resultReason: simulation.resultReason,
        whiteName,
        blackName,
        whiteUserId: campSide === 'white' ? userId : null,
        blackUserId: campSide === 'black' ? userId : null,
        rated: false,
        gameMode: 'camp',
        gameType: 'bot',
        opponentType: 'bot',
        opponentName: fixture.opponentName,
        botLevel: fixture.opponentLevel,
        botColor,
        botId: fixture.opponentBotId,
        timeControl: { initial: 0, increment: 0 },
        moves: simulation.moves,
        finalBoard: simulation.finalBoard,
        moveCount: simulation.moveCount,
      });

      const bout = await recordCampBout({
        campId: camp.id,
        gameId,
        opponentBotId: fixture.opponentBotId ?? fixture.opponentCampId ?? 'camp',
        opponentName: fixture.opponentName,
        opponentLevel: fixture.opponentLevel,
        opponentRating: fixture.opponentRating,
        campSide,
        outcome,
        ratingBefore,
        ratingAfter,
        mode: 'league',
        trainingGained,
        report: {
          campSide: simulation.campSide,
          outcome,
          resultReason: simulation.resultReason,
          moveCount: simulation.moveCount,
          campStats: simulation.campStats,
          opponentStats: simulation.opponentStats,
          turningPoint: simulation.turningPoint,
          moves: simulation.moves,
        },
      });

      await markCampFixturePlayed({
        id: fixture.id,
        gameId,
        boutId: bout.id,
        outcome,
      });
      const settledBet = await settleCampFixtureBet({ fixtureId: fixture.id, outcome });

      const updatedCamp = (await getCampByOwner(ownerKey)) ?? camp;
      const { league } = await ensureCampLeague(updatedCamp);
      const freshCamp = (await getCampByOwner(ownerKey)) ?? updatedCamp;
      res.json({
        bout: boutToDto(bout),
        camp: campToDto(freshCamp),
        league,
        bet: settledBet ? betToDto(settledBet) : null,
      });
    } catch (error) {
      logError('camp_league_bout_failed', error, { ownerKey, campId: camp.id, fixtureId });
      res.status(500).json({ error: 'The league fixture could not be simulated' });
    } finally {
      boutsInFlight.delete(camp.id);
    }
  }));

  router.post('/api/camp/league/:fixtureId/back', writeMiddleware, asyncRoute(async (req, res) => {
    const player = await getAuthenticatedPlayer(req);
    const ownerKey = player ? ownerKeyFor(player) : null;
    if (!ownerKey) {
      res.status(401).json({ error: 'Sign in or start a guest session to run a camp.' });
      return;
    }

    const parsed = CampFixtureBackSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Choose a valid stake.' });
      return;
    }

    const camp = await getCampByOwner(ownerKey);
    if (!camp) {
      res.status(400).json({ error: 'Create a camp before backing a league fixture.' });
      return;
    }

    const fixtureId = String(req.params.fixtureId ?? '');
    const fixture = await getCampFixtureById(fixtureId);
    if (!fixture || fixture.campId !== camp.id) {
      res.status(404).json({ error: 'League fixture not found' });
      return;
    }
    if (fixture.status !== 'pending') {
      res.status(400).json({ error: 'This fixture has already been played.' });
      return;
    }
    if (fixture.weekKey !== getIsoWeekKey(new Date())) {
      res.status(400).json({ error: 'This fixture belongs to a past week.' });
      return;
    }
    const existingBet = await getCampFixtureBet(fixture.id);
    if (existingBet) {
      res.status(409).json({ error: 'This fixture has already been backed.' });
      return;
    }
    const stake = parsed.data.stake;
    if (Math.max(0, Number(camp.sitePoints ?? 0)) < stake) {
      res.status(400).json({ error: 'Not enough site points for that stake.' });
      return;
    }

    try {
      const balanceAfter = await deductCampSitePoints({
        campId: camp.id,
        amount: stake,
        reason: 'fixture_stake',
        referenceId: fixture.id,
      });
      if (balanceAfter === null) {
        res.status(400).json({ error: 'Not enough site points for that stake.' });
        return;
      }
      let bet: CampFixtureBetRecord;
      try {
        bet = await createCampFixtureBet({ fixtureId: fixture.id, campId: camp.id, stake });
      } catch (error) {
        await addCampSitePoints({
          campId: camp.id,
          amount: stake,
          reason: 'fixture_refund',
          referenceId: fixture.id,
        });
        throw error;
      }
      const updatedCamp = await getCampByOwner(ownerKey);
      const ledger = await listCampPointLedger(camp.id, 8);
      res.json({
        bet: betToDto(bet),
        camp: updatedCamp ? campToDto(updatedCamp) : campToDto({ ...camp, sitePoints: balanceAfter }),
        pointLedger: ledger.map(ledgerToDto),
      });
    } catch (error) {
      logError('camp_fixture_back_failed', error, { ownerKey, campId: camp.id, fixtureId });
      res.status(500).json({ error: 'The fixture backing could not be saved' });
    }
  }));

  router.post('/api/camp/specialization', writeMiddleware, asyncRoute(async (req, res) => {
    const player = await getAuthenticatedPlayer(req);
    const ownerKey = player ? ownerKeyFor(player) : null;
    if (!ownerKey) {
      res.status(401).json({ error: 'Sign in or start a guest session to run a camp.' });
      return;
    }

    const parsed = CampSpecializationRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Choose a valid specialization.' });
      return;
    }

    try {
      const camp = await getCampByOwner(ownerKey);
      if (!camp) {
        res.status(400).json({ error: 'Create a camp before choosing a specialization.' });
        return;
      }
      const specialization = parsed.data.specialization as CampSpecializationId | null;
      if (specialization && !isCampSpecializationUnlocked(specialization, camp.trainingPoints)) {
        res.status(400).json({ error: 'That specialization is not unlocked yet.' });
        return;
      }
      const updated = await setCampSpecialization({ id: camp.id, specialization });
      if (!updated) {
        res.status(500).json({ error: 'Failed to save specialization' });
        return;
      }
      res.json({ camp: campToDto(updated) });
    } catch (error) {
      logError('camp_specialization_failed', error, { ownerKey });
      res.status(500).json({ error: 'Failed to save specialization' });
    }
  }));

  router.post('/api/camp/daily-bout', writeMiddleware, asyncRoute(async (req, res) => {
    const player = await getAuthenticatedPlayer(req);
    const ownerKey = player ? ownerKeyFor(player) : null;
    if (!ownerKey) {
      res.status(401).json({ error: 'Sign in or start a guest session to run a camp.' });
      return;
    }

    try {
      const camp = await getCampByOwner(ownerKey);
      if (!camp) {
        res.status(400).json({ error: 'Create a camp before playing a daily bout.' });
        return;
      }
      const dayKey = toDayKeyInTimeZone(new Date(), DEFAULT_STREAK_TIME_ZONE);
      if (camp.dailyBoutLastDay === dayKey) {
        res.status(409).json({ error: "Today's daily bout is already complete." });
        return;
      }
      if (boutsInFlight.has(camp.id)) {
        res.status(409).json({ error: 'Your camp already has a bout in progress.' });
        return;
      }
      boutsInFlight.add(camp.id);

      try {
        const campLevel = campLevelForRating(camp.rating);
        const opponent = dailyHouseOpponent(camp.id, dayKey, campLevel);
        const persona = getBotPersonaById(opponent.botId);
        const opponentRating = getBotDisplayedStrength(opponent.level).rating;
        const campSide: PieceColor = (camp.wins + camp.losses + camp.draws) % 2 === 0 ? 'white' : 'black';

        const simulation = await runCampBoutSimulation({
          campArchetype: camp.archetype,
          campStyle: camp.style,
          campLevel,
          campSpecialization: camp.specialization ?? null,
          campColor: campSide,
          opponentBotId: opponent.botId,
          opponentLevel: opponent.level,
          seed: Math.floor(Math.random() * 2 ** 31),
        });

        const outcome: CampBoutOutcome = simulation.outcome;
        const { ratingBefore, ratingAfter } = computeCampEloChange(camp.rating, opponentRating, outcome);
        const trainingGained = computeCampTrainingGain({
          outcome,
          campRating: camp.rating,
          opponentRating,
          mode: 'daily',
        });
        const winner: 'white' | 'black' | 'draw' = outcome === 'draw'
          ? 'draw'
          : outcome === 'win'
            ? campSide
            : campSide === 'white' ? 'black' : 'white';
        const botColor: PieceColor = campSide === 'white' ? 'black' : 'white';
        const gameId = randomUUID();
        const userId = player?.user?.id ?? null;
        const whiteName = campSide === 'white' ? camp.name : persona.name;
        const blackName = campSide === 'black' ? camp.name : persona.name;

        await saveCompletedGame({
          id: gameId,
          result: winner,
          resultReason: simulation.resultReason,
          whiteName,
          blackName,
          whiteUserId: campSide === 'white' ? userId : null,
          blackUserId: campSide === 'black' ? userId : null,
          rated: false,
          gameMode: 'camp',
          gameType: 'bot',
          opponentType: 'bot',
          opponentName: persona.name,
          botLevel: opponent.level,
          botColor,
          botId: opponent.botId,
          timeControl: { initial: 0, increment: 0 },
          moves: simulation.moves,
          finalBoard: simulation.finalBoard,
          moveCount: simulation.moveCount,
        });

        const bout = await recordCampBout({
          campId: camp.id,
          gameId,
          opponentBotId: opponent.botId,
          opponentName: persona.name,
          opponentLevel: opponent.level,
          opponentRating,
          campSide,
          outcome,
          ratingBefore,
          ratingAfter,
          mode: 'daily',
          trainingGained,
          report: {
            campSide: simulation.campSide,
            outcome,
            resultReason: simulation.resultReason,
            moveCount: simulation.moveCount,
            campStats: simulation.campStats,
            opponentStats: simulation.opponentStats,
            turningPoint: simulation.turningPoint,
            moves: simulation.moves,
          },
        });

        const streak = await recordCampDailyBout({ campId: camp.id, day: dayKey });
        const dailyPoints = computeDailyBoutPoints(outcome, streak.currentStreak);
        await addCampSitePoints({
          campId: camp.id,
          amount: dailyPoints,
          reason: 'daily_bout',
          referenceId: bout.id,
        });
        const updatedCamp = await getCampByOwner(ownerKey);
        res.json({
          bout: boutToDto(bout),
          camp: updatedCamp ? campToDto(updatedCamp) : campToDto(camp),
          dailyPoints,
        });
      } finally {
        boutsInFlight.delete(camp.id);
      }
    } catch (error) {
      logError('camp_daily_bout_failed', error, { ownerKey });
      res.status(500).json({ error: 'The daily bout could not be simulated' });
    }
  }));

  router.get('/api/camp/featured', asyncRoute(async (_req, res) => {
    try {
      const bouts = await listFeaturedCampBouts(4);
      res.json({
        bouts: bouts.map((bout) => ({
          ...boutToDto(bout),
          campName: bout.campName,
        })),
      });
    } catch (error) {
      logError('camp_featured_failed', error);
      res.status(500).json({ error: 'Failed to load featured bouts' });
    }
  }));

  return router;
}
