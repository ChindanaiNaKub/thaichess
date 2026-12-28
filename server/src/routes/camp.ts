import { Router, type RequestHandler } from 'express';
import { randomUUID } from 'node:crypto';
import { getAuthenticatedPlayer } from '../auth';
import {
  createCamp,
  getCampByOwner,
  listCampBouts,
  recordCampBout,
  saveCompletedGame,
  updateCampProfile,
  type CampBoutRecord,
  type CampRecord,
} from '../database';
import {
  CAMP_HOUSE_OPPONENTS,
  CAMP_STARTING_RATING,
  campLevelForRating,
  computeCampEloChange,
  normalizeCampStyle,
  type CampArchetypeId,
  type CampBoutOutcome,
} from '../../../shared/campMode';
import { getBotPersonaById } from '../../../shared/botPersonas';
import { getBotDisplayedStrength } from '../../../shared/botStrength';
import { runCampBoutSimulation } from '../campBoutRunner';
import { CampBoutRequestSchema, CampProfileSchema } from '../../../shared/validation';
import { logError } from '../logger';
import type { PieceColor } from '../../../shared/types';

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
  return {
    id: camp.id,
    name: camp.name,
    archetype: camp.archetype,
    style: camp.style,
    rating: camp.rating,
    level,
    wins: camp.wins,
    losses: camp.losses,
    draws: camp.draws,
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
    report: bout.report,
    createdAt: bout.createdAt,
  };
}

export function createCampRouter(deps: CampRouterDeps = {}) {
  const router = Router();
  const writeMiddleware = deps.requireTrustedWriteOriginMiddleware ?? ((_req, _res, next) => next());
  const boutsInFlight = new Set<string>();

  router.get('/api/camp', async (req, res) => {
    const player = await getAuthenticatedPlayer(req);
    const ownerKey = player ? ownerKeyFor(player) : null;
    if (!ownerKey) {
      res.status(401).json({ error: 'Sign in or start a guest session to run a camp.' });
      return;
    }

    try {
      const camp = await getCampByOwner(ownerKey);
      const bouts = camp ? await listCampBouts(camp.id, 8) : [];
      res.json({
        camp: camp ? campToDto(camp) : null,
        opponents: houseOpponents(),
        bouts: bouts.map(boutToDto),
      });
    } catch (error) {
      logError('camp_load_failed', error, { ownerKey });
      res.status(500).json({ error: 'Failed to load camp' });
    }
  });

  router.post('/api/camp', writeMiddleware, async (req, res) => {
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
  });

  router.post('/api/camp/bout', writeMiddleware, async (req, res) => {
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
        campColor: campSide,
        opponentBotId: opponent.botId,
        opponentLevel: opponent.level,
        seed: Math.floor(Math.random() * 2 ** 31),
      });

      const outcome: CampBoutOutcome = simulation.outcome;
      const { ratingBefore, ratingAfter } = computeCampEloChange(camp.rating, opponentRating, outcome);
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
  });

  return router;
}
