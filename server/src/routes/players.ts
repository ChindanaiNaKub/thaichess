import { Router } from 'express';
import { getPublicPlayer, getRecentGamesForPlayer } from '../database';
import { asyncRoute } from './asyncRoute';

const RECENT_PLAYER_GAMES_LIMIT = 10;

export function createPlayersRouter(): Router {
  const router = Router();

  router.get('/api/players/:id', asyncRoute(async (req, res) => {
    const player = await getPublicPlayer(req.params.id);
    if (!player) {
      res.status(404).json({ error: 'Player not found' });
      return;
    }

    const recentGames = await getRecentGamesForPlayer(player.id, RECENT_PLAYER_GAMES_LIMIT);
    res.json({ ...player, recent_games: recentGames });
  }));

  return router;
}
