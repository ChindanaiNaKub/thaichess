import type { Socket } from 'socket.io';
import type { ZodError } from 'zod';
import { logError, logInfo, logWarn } from './logger';
import type { ServerToClientEvents, ClientToServerEvents, GameRoom, RatingChangeSummary, ClientGameState, ClientMoveGameState } from '../../shared/types';
import type { GameManager } from './gameManager';
import type { MatchmakingQueue, QueueEntry } from './matchmaking';
import { buildLobbyStatus, type OnlinePresence } from './presence';
import type { MonitoringStore } from './monitoring';
import type { AuthUser } from './database';
import {
  CreateGamePayloadSchema,
  JoinGamePayloadSchema,
  MakeMovePayloadSchema,
  PresenceHeartbeatPayloadSchema,
  RespondDrawPayloadSchema,
  FindGamePayloadSchema,
  LeaveGamePayloadSchema,
  SpectateGamePayloadSchema,
} from '../../shared/validation';
import {
  getSocketIp,
  isValidGameId,
  SocketRateLimiter,
} from './security';
import { registerStudySocketHandlers } from './studySocket';

/**
 * Formats Zod validation errors into user-friendly messages.
 * 
 * @param error - ZodError from safeParse
 * @returns Human-readable error message
 * 
 * @example
 * Input: ZodError with issues on timeControl.initial and colorPreference
 * Output: "Invalid fields: timeControl.initial (must be >= 10), colorPreference (required)"
 */
function formatZodError(error: ZodError): string {
  const flattened = error.flatten();
  
  // Collect field errors
  const fieldErrors: string[] = [];
  const fieldErrorsMap = flattened.fieldErrors as Record<string, string[] | undefined>;
  for (const [field, messages] of Object.entries(fieldErrorsMap)) {
    if (messages && messages.length > 0) {
      // Take the first error message for each field
      fieldErrors.push(`${field} (${messages[0]})`);
    }
  }
  
  // Collect form errors (non-field errors)
  const formErrors = flattened.formErrors as string[];
  
  // Build the message
  const parts: string[] = [];
  if (fieldErrors.length > 0) {
    parts.push(`Invalid fields: ${fieldErrors.join(', ')}`);
  }
  if (formErrors.length > 0) {
    parts.push(formErrors.join(', '));
  }
  
  return parts.join('. ') || 'Invalid input data';
}

export interface AuthenticatedSocketData {
  authUser: AuthUser | null;
  playerId: string;
}

type ServerSocket = Socket<ClientToServerEvents, ServerToClientEvents, Record<string, never>, AuthenticatedSocketData>;
export type IoLike = {
  to: (roomOrSocketId: string) => {
    emit: <Ev extends keyof ServerToClientEvents>(
      event: Ev,
      ...args: Parameters<ServerToClientEvents[Ev]>
    ) => unknown;
  };
};

function getParticipantSocketIds(room: GameRoom) {
  return [room.white, room.black, ...room.spectators].filter((socketId): socketId is string => Boolean(socketId));
}

function getPlayerSocketIds(room: GameRoom) {
  return [room.white, room.black].filter((socketId): socketId is string => Boolean(socketId));
}

// Spectators all receive the identical neutral payload (playerColor === null),
// so it is serialized once per event instead of once per spectator.

// Presence snapshots are small but rebroadcast on every heartbeat; skip
// emissions whose content did not change since the last broadcast.
const lastPresenceSignatureByRoom = new WeakMap<GameRoom, string>();

function emitPresenceToParticipants(io: IoLike, gameManager: GameManager, room: GameRoom) {
  const presence = gameManager.getPresenceSnapshot(room);
  const signature = JSON.stringify([
    presence.gameId,
    presence.whitePresence.status,
    quantizeLatency(presence.whitePresence.latencyMs),
    presence.blackPresence.status,
    quantizeLatency(presence.blackPresence.latencyMs),
  ]);
  if (lastPresenceSignatureByRoom.get(room) === signature) return;
  lastPresenceSignatureByRoom.set(room, signature);

  for (const participantSocketId of getParticipantSocketIds(room)) {
    io.to(participantSocketId).emit('presence_update', presence);
  }
}

function quantizeLatency(latencyMs: number | null | undefined): number | null {
  if (latencyMs === null || latencyMs === undefined) return null;
  return Math.round(latencyMs / 100);
}

function emitGameStateToParticipants(io: IoLike, gameManager: GameManager, room: GameRoom, excludeSocketId?: string) {
  for (const playerSocketId of getPlayerSocketIds(room)) {
    if (playerSocketId === excludeSocketId) continue;
    io.to(playerSocketId).emit('game_state', gameManager.getClientGameState(room, playerSocketId));
  }

  const spectators = room.spectators.filter((spectatorId) => spectatorId !== excludeSocketId);
  if (spectators.length > 0) {
    // Identical neutral payload for every spectator — serialize once.
    const spectatorPayload = gameManager.getClientGameState(room, spectators[0]!);
    for (const spectatorSocketId of spectators) {
      io.to(spectatorSocketId).emit('game_state', spectatorPayload);
    }
  }
}

function toMoveGameState(state: ClientGameState): ClientMoveGameState {
  const moveState: ClientMoveGameState & { moveHistory?: ClientGameState['moveHistory'] } = { ...state };
  delete moveState.moveHistory;
  return moveState;
}

function emitMoveToParticipants(io: IoLike, gameManager: GameManager, room: GameRoom, move: GameRoom['gameState']['moveHistory'][number]) {
  for (const playerSocketId of getPlayerSocketIds(room)) {
    io.to(playerSocketId).emit('move_made', {
      move,
      gameState: toMoveGameState(gameManager.getClientGameState(room, playerSocketId)),
    });
  }

  if (room.spectators.length > 0) {
    const spectatorPayload = { move, gameState: toMoveGameState(gameManager.getClientGameState(room, room.spectators[0]!)) };
    for (const spectatorSocketId of room.spectators) {
      io.to(spectatorSocketId).emit('move_made', spectatorPayload);
    }
  }
}

function persistGameAndEmitGameOver(
  deps: SocketHandlerDeps,
  room: GameRoom,
  reason: string,
) {
  void deps.saveGameToDb(room, reason)
    .then(({ ratingChange }) => {
      emitGameOverToParticipants(deps.io, deps.gameManager, room, reason, ratingChange);
    })
    .catch((error) => {
      logError('game_persistence_failed', error, { gameId: room.id, reason });
      emitGameOverToParticipants(deps.io, deps.gameManager, room, reason, null);
    });
}

export function emitGameOverToParticipants(
  io: IoLike,
  gameManager: GameManager,
  room: GameRoom,
  reason: string,
  ratingChange: RatingChangeSummary | null,
) {
  for (const playerSocketId of getPlayerSocketIds(room)) {
    io.to(playerSocketId).emit('game_over', {
      reason,
      winner: room.gameState.winner,
      gameState: gameManager.getClientGameState(room, playerSocketId),
      ratingChange,
    });
  }

  if (room.spectators.length > 0) {
    const spectatorPayload = {
      reason,
      winner: room.gameState.winner,
      gameState: gameManager.getClientGameState(room, room.spectators[0]!),
      ratingChange: null,
    };
    for (const spectatorSocketId of room.spectators) {
      io.to(spectatorSocketId).emit('game_over', spectatorPayload);
    }
  }
}

export const SOCKET_RATE_LIMITS = {
  create_game: { windowMs: 60 * 1000, max: 6 },
  join_game: { windowMs: 60 * 1000, max: 20 },
  leave_game: { windowMs: 60 * 1000, max: 30 },
  cancel_matchmaking: { windowMs: 60 * 1000, max: 20 },
  find_game: { windowMs: 60 * 1000, max: 10 },
  find_game_ip: { windowMs: 60 * 1000, max: 30 },
  make_move: { windowMs: 10 * 1000, max: 40 },
  control_action: { windowMs: 30 * 1000, max: 15 },
  presence_heartbeat: { windowMs: 60 * 1000, max: 90 },
} as const;

export interface SocketHandlerDeps {
  io: IoLike;
  gameManager: GameManager;
  matchmaking: MatchmakingQueue;
  onlinePresence: OnlinePresence;
  socketRateLimiter: SocketRateLimiter;
  ipRateLimiter: SocketRateLimiter;
  monitoring: MonitoringStore;
   
  saveGameToDb: (...args: [GameRoom, string]) => Promise<{ ratingChange: RatingChangeSummary | null }>;
}

function emitQueueStatusForEntry(io: IoLike, matchmaking: MatchmakingQueue, entry: QueueEntry) {
  // Widened matching means any queued player can become an opponent, so report
  // the whole pool instead of only players who picked the identical clock.
  io.to(entry.socketId).emit('queue_status', {
    playersInQueue: matchmaking.getQueueSize(),
  });
}

function broadcastQueueStatus(io: IoLike, matchmaking: MatchmakingQueue) {
  matchmaking.getEntries().forEach((entry) => emitQueueStatusForEntry(io, matchmaking, entry));
}

function leaveMatchmakingIfQueued(deps: SocketHandlerDeps, socket: ServerSocket): boolean {
  const removed = deps.matchmaking.removeFromQueue(socket.id);
  if (!removed) return false;

  logInfo('matchmaking_cancelled', { socketId: socket.id, reason: 'left_queue_for_game' });
  socket.emit('matchmaking_cancelled');
  broadcastQueueStatus(deps.io, deps.matchmaking);
  return true;
}

function dropQueuedPlayersAlreadyInGame(deps: SocketHandlerDeps): void {
  let dropped = false;
  for (const entry of deps.matchmaking.getEntries()) {
    if (!deps.gameManager.getBlockingPlayerGame(entry.playerId)) continue;
    if (deps.matchmaking.removeFromQueue(entry.socketId)) {
      dropped = true;
      deps.io.to(entry.socketId).emit('matchmaking_cancelled');
    }
  }
  if (dropped) {
    broadcastQueueStatus(deps.io, deps.matchmaking);
  }
}

function rejectSocketEvent(
  monitoring: MonitoringStore,
  socket: ServerSocket,
  event: string,
  message: string,
  details: Record<string, unknown> = {},
) {
  monitoring.increment('socket.rejected');
  logWarn('socket_event_rejected', {
    socketId: socket.id,
    ip: getSocketIp(socket),
    event,
    message,
    ...details,
  });
  socket.emit('error', { message });
}

function getSocketDisplayName(socket: ServerSocket) {
  const authUser = socket.data.authUser;
  const username = authUser?.username?.trim();
  if (username) return username;

  const localPart = authUser?.email?.split('@')[0]?.trim();
  if (localPart) {
    if (localPart.length <= 2) {
      return `${localPart.slice(0, 1)}***`;
    }
    return `${localPart.slice(0, 2)}***`;
  }

  return 'Guest';
}

function getSocketAvatarUrl(socket: ServerSocket) {
  const authUser = socket.data.authUser;
  if (!authUser?.image) return null;
  return `/api/avatars/${encodeURIComponent(authUser.id)}?v=${authUser.updated_at ?? 0}`;
}

function isRatedEligibleUser(authUser: AuthUser | null): boolean {
  return Boolean(authUser && authUser.fair_play_status === 'clear');
}

function enforceSocketRateLimit(
  socket: ServerSocket,
  event: keyof typeof SOCKET_RATE_LIMITS,
  deps: SocketHandlerDeps,
  scopes: Array<'socket' | 'ip'> = ['socket'],
) {
  for (const scope of scopes) {
    const key = scope === 'socket'
      ? `${scope}:${socket.id}:${event}`
      : `${scope}:${getSocketIp(socket)}:${event}`;
    const limiter = scope === 'socket' ? deps.socketRateLimiter : deps.ipRateLimiter;
    const result = limiter.allow(key, SOCKET_RATE_LIMITS[event]);

    if (!result.allowed) {
      deps.monitoring.increment('socket.rateLimited');
      rejectSocketEvent(deps.monitoring, socket, event, 'Too many requests. Please slow down.', {
        scope,
        retryAfterMs: result.retryAfterMs,
      });
      return false;
    }
  }

  return true;
}

function enforceFindGameRateLimit(socket: ServerSocket, deps: SocketHandlerDeps) {
  const socketAllowed = enforceSocketRateLimit(socket, 'find_game', deps, ['socket']);
  if (!socketAllowed) return false;

  const key = `ip:${getSocketIp(socket)}:find_game_ip`;
  const result = deps.ipRateLimiter.allow(key, SOCKET_RATE_LIMITS.find_game_ip);
  if (!result.allowed) {
    deps.monitoring.increment('socket.rateLimited');
    rejectSocketEvent(deps.monitoring, socket, 'find_game', 'Too many requests. Please slow down.', {
      scope: 'ip',
      retryAfterMs: result.retryAfterMs,
    });
    return false;
  }

  return true;
}

export function tryMatchmakeQueue(deps: SocketHandlerDeps): number {
  dropQueuedPlayersAlreadyInGame(deps);
  let matched = 0;
  let foundMatch = true;

  while (foundMatch) {
    foundMatch = false;

    for (const entry of deps.matchmaking.getEntries()) {
      if (deps.gameManager.getBlockingPlayerGame(entry.playerId)) {
        deps.matchmaking.removeFromQueue(entry.socketId);
        continue;
      }

      const match = deps.matchmaking.findMatch(entry.socketId);
      if (!match) continue;
      if (deps.gameManager.getBlockingPlayerGame(match.playerId)) {
        deps.matchmaking.removeFromQueue(match.socketId);
        continue;
      }

      const entryStillQueued = deps.matchmaking.getEntry(entry.socketId);
      const matchStillQueued = deps.matchmaking.getEntry(match.socketId);
      if (!entryStillQueued || !matchStillQueued) continue;

      deps.matchmaking.removeFromQueue(entry.socketId);
      deps.matchmaking.removeFromQueue(match.socketId);

      const whiteId = Math.random() < 0.5 ? entry.socketId : match.socketId;
      const blackId = whiteId === entry.socketId ? match.socketId : entry.socketId;
      const whiteEntry = whiteId === entry.socketId ? entryStillQueued : matchStillQueued;
      const blackEntry = blackId === entry.socketId ? entryStillQueued : matchStillQueued;
      // A widened match can pair two different clocks; give the player who has
      // been waiting longer the clock they actually asked for.
      const roomTimeControl = entryStillQueued.joinedAt <= matchStillQueued.joinedAt
        ? entryStillQueued.timeControl
        : matchStillQueued.timeControl;
      let room;
      try {
        room = deps.gameManager.startMatchedGame(roomTimeControl, {
          white: {
            socketId: whiteId,
            playerId: whiteEntry.playerId,
            userId: whiteEntry.userId,
            displayName: whiteEntry.displayName,
            rating: whiteEntry.rating,
            avatarUrl: whiteEntry.avatarUrl,
          },
          black: {
            socketId: blackId,
            playerId: blackEntry.playerId,
            userId: blackEntry.userId,
            displayName: blackEntry.displayName,
            rating: blackEntry.rating,
            avatarUrl: blackEntry.avatarUrl,
          },
          rated: Boolean(whiteEntry.ratedEligible && blackEntry.ratedEligible),
        });
      } catch {
        continue;
      }
      deps.monitoring.increment('matchmakingMatched');
      matched += 1;

      logInfo('match_found', { whiteId, blackId, gameId: room.id });

      deps.io.to(whiteId).emit('matchmaking_found', { gameId: room.id, color: 'white' });
      deps.io.to(blackId).emit('matchmaking_found', { gameId: room.id, color: 'black' });

      broadcastQueueStatus(deps.io, deps.matchmaking);
      foundMatch = true;
      break;
    }
  }

  return matched;
}

export function createSocketConnectionHandler(deps: SocketHandlerDeps) {
  return (socket: ServerSocket) => {
    const socketIp = getSocketIp(socket);
    deps.monitoring.increment('socket.connected');
    logInfo('socket_connected', { socketId: socket.id, ip: socketIp });

    deps.onlinePresence.connect(socket.data.playerId, socket.id);
    socket.emit('lobby_status', buildLobbyStatus(deps.onlinePresence, deps.matchmaking));
    registerStudySocketHandlers(socket, deps.io);

    socket.on('create_game', (payload) => {
      if (!enforceSocketRateLimit(socket, 'create_game', deps, ['socket', 'ip'])) return;
      
      // Zod validation with user-friendly error messages
      const parseResult = CreateGamePayloadSchema.safeParse(payload);
      if (!parseResult.success) {
        deps.monitoring.increment('socket.invalidPayload');
        rejectSocketEvent(deps.monitoring, socket, 'create_game', formatZodError(parseResult.error));
        return;
      }
      
      const { timeControl, colorPreference } = parseResult.data;
      
      if (deps.gameManager.getBlockingPlayerGame(socket.data.playerId) || deps.matchmaking.isInQueue(socket.id)) {
        rejectSocketEvent(deps.monitoring, socket, 'create_game', 'Leave your current game or queue before creating another game.');
        return;
      }

      let room;
      try {
        room = deps.gameManager.createGame(timeControl, {
          ownerSocketId: socket.id,
          ownerPlayerId: socket.data.playerId,
          ownerUserId: socket.data.authUser?.id ?? null,
          ownerDisplayName: getSocketDisplayName(socket),
          ownerRating: socket.data.authUser?.rating ?? null,
          ownerAvatarUrl: getSocketAvatarUrl(socket),
          ownerColorPreference: colorPreference,
          gameMode: 'private',
          rated: false,
          ownerIp: socketIp,
        });
      } catch (error) {
        rejectSocketEvent(
          deps.monitoring,
          socket,
          'create_game',
          error instanceof Error ? error.message : 'Unable to create game.',
        );
        return;
      }
      deps.monitoring.increment('gamesCreated');
      logInfo('game_created', {
        gameId: room.id,
        socketId: socket.id,
        timeControl,
        colorPreference,
      });
      socket.emit('game_created', { gameId: room.id });
    });

    socket.on('leave_game', (payload) => {
      if (!enforceSocketRateLimit(socket, 'leave_game', deps, ['socket', 'ip'])) return;

      const parseResult = LeaveGamePayloadSchema.safeParse(payload);
      if (!parseResult.success) {
        deps.monitoring.increment('socket.invalidPayload');
        rejectSocketEvent(deps.monitoring, socket, 'leave_game', formatZodError(parseResult.error));
        return;
      }

      const result = deps.gameManager.leaveGame(socket.id, parseResult.data.gameId);
      if (!result) return;

      logInfo('game_left', { gameId: result.gameId, socketId: socket.id, deleted: result.deleted });
      socket.emit('game_left', { gameId: result.gameId });
    });

    socket.on('join_game', async (payload) => {
      if (!enforceSocketRateLimit(socket, 'join_game', deps, ['socket', 'ip'])) return;
      
      // Zod validation with user-friendly error messages
      const parseResult = JoinGamePayloadSchema.safeParse(payload);
      if (!parseResult.success) {
        deps.monitoring.increment('socket.invalidPayload');
        rejectSocketEvent(deps.monitoring, socket, 'join_game', formatZodError(parseResult.error));
        return;
      }

      const { gameId } = parseResult.data;
      if (!isValidGameId(gameId)) {
        deps.monitoring.increment('socket.invalidPayload');
        rejectSocketEvent(deps.monitoring, socket, 'join_game', 'Invalid game ID.');
        return;
      }
      leaveMatchmakingIfQueued(deps, socket);
      const currentGameId = deps.gameManager.getBlockingPlayerGame(socket.data.playerId);
      if (currentGameId && currentGameId !== gameId) {
        rejectSocketEvent(deps.monitoring, socket, 'join_game', 'Leave your current game before joining another one.');
        return;
      }

      try {
        const result = await deps.gameManager.joinGame(gameId, socket.id, {
          playerId: socket.data.playerId,
          userId: socket.data.authUser?.id ?? null,
          displayName: getSocketDisplayName(socket),
          rating: socket.data.authUser?.rating ?? null,
          avatarUrl: getSocketAvatarUrl(socket),
        });
        if (!result) {
          const existingRoom = deps.gameManager.getGame(gameId);
          const intendedReconnect = Boolean(
            existingRoom
            && (existingRoom.whitePlayerId === socket.data.playerId
              || existingRoom.blackPlayerId === socket.data.playerId),
          );
          if (intendedReconnect) {
            deps.monitoring.recordEvent('game.reconnectFailure', 'game_reconnect_failure', {
              gameId,
              reason: 'seat_reclaim_failed',
            });
          }
          rejectSocketEvent(
            deps.monitoring,
            socket,
            'join_game',
            existingRoom ? 'Game is full. Redirecting to spectator mode.' : 'Game not found',
            { gameId },
          );
          return;
        }

        const { room, color, reconnected, displacedSocketId } = result;
        void socket.join(gameId);

        if (displacedSocketId) {
          deps.io.to(displacedSocketId).emit('error', { message: 'Seat taken by another tab.' });
        }

        if (reconnected) {
          deps.monitoring.recordEvent('game.reconnectSuccess', 'game_reconnect_success', {
            gameId,
          });
        }

        socket.emit('game_joined', { color, gameState: deps.gameManager.getClientGameState(room, socket.id) });
        emitGameStateToParticipants(deps.io, deps.gameManager, room, socket.id);
        emitPresenceToParticipants(deps.io, deps.gameManager, room);

        if (reconnected && room.status === 'playing') {
          const opponentId = color === 'white' ? room.black : room.white;
          if (opponentId) {
            deps.io.to(opponentId).emit('opponent_reconnected');
          }
        }

        if (room.status === 'playing') {
          const bothPlayersReady = Boolean(room.white && room.black)
            && room.whitePresence.status !== 'disconnected'
            && room.blackPresence.status !== 'disconnected';
          if (bothPlayersReady && room.gameState.moveHistory.length === 0) {
            room.gameState.lastMoveTime = Date.now();
          }
          if (bothPlayersReady) deps.gameManager.startClock(gameId, (updatedRoom) => {
            if (updatedRoom.gameState.gameOver) {
              const reason = updatedRoom.gameState.whiteTime <= 0 || updatedRoom.gameState.blackTime <= 0 ? 'timeout' : 'unknown';
              persistGameAndEmitGameOver(deps, updatedRoom, reason);
            } else {
              deps.io.to(gameId).emit('clock_update', {
                whiteTime: updatedRoom.gameState.whiteTime,
                blackTime: updatedRoom.gameState.blackTime,
              });
            }
          });
        }
      } catch (error) {
        const existingRoom = deps.gameManager.getGame(gameId);
        if (
          existingRoom
          && (existingRoom.whitePlayerId === socket.data.playerId
            || existingRoom.blackPlayerId === socket.data.playerId)
        ) {
          deps.monitoring.recordEvent('game.reconnectFailure', 'game_reconnect_failure', {
            gameId,
            reason: 'join_exception',
          });
        }
        rejectSocketEvent(
          deps.monitoring,
          socket,
          'join_game',
          'Unable to join game. Please try again.',
          { gameId, error: error instanceof Error ? error.message : String(error) },
        );
      }
    });

    socket.on('spectate_game', (payload) => {
      if (!enforceSocketRateLimit(socket, 'join_game', deps, ['socket', 'ip'])) return;
      
      // Zod validation with user-friendly error messages
      const parseResult = SpectateGamePayloadSchema.safeParse(payload);
      if (!parseResult.success) {
        deps.monitoring.increment('socket.invalidPayload');
        rejectSocketEvent(deps.monitoring, socket, 'spectate_game', formatZodError(parseResult.error));
        return;
      }
      
      const { gameId } = parseResult.data;
      if (!isValidGameId(gameId)) {
        deps.monitoring.increment('socket.invalidPayload');
        rejectSocketEvent(deps.monitoring, socket, 'spectate_game', 'Invalid game ID.');
        return;
      }
      leaveMatchmakingIfQueued(deps, socket);

      const currentGameId = deps.gameManager.getBlockingPlayerGame(socket.data.playerId);
      if (currentGameId && currentGameId !== gameId) {
        rejectSocketEvent(deps.monitoring, socket, 'spectate_game', 'Leave your current game before spectating another one.');
        return;
      }

      const room = deps.gameManager.spectateGame(gameId, socket.id);
      if (!room) {
        rejectSocketEvent(deps.monitoring, socket, 'spectate_game', 'Unable to spectate game. Game may not exist.', { gameId });
        return;
      }

      void socket.join(gameId);
      socket.emit('game_joined', { color: null, gameState: deps.gameManager.getClientGameState(room, socket.id) });
    });

    socket.on('presence_heartbeat', (payload) => {
      if (!enforceSocketRateLimit(socket, 'presence_heartbeat', deps)) return;
      
      // Zod validation with user-friendly error messages
      const parseResult = PresenceHeartbeatPayloadSchema.safeParse(payload);
      if (!parseResult.success) {
        deps.monitoring.increment('socket.invalidPayload');
        rejectSocketEvent(deps.monitoring, socket, 'presence_heartbeat', formatZodError(parseResult.error));
        return;
      }
      
      const { gameId, sentAt, clientStatus, latencyMs } = parseResult.data;
      if (!isValidGameId(gameId)) {
        deps.monitoring.increment('socket.invalidPayload');
        rejectSocketEvent(deps.monitoring, socket, 'presence_heartbeat', 'Invalid game ID.');
        return;
      }

      const playerGameId = deps.gameManager.getPlayerGame(socket.data.playerId);
      if (!playerGameId || playerGameId !== gameId) {
        return;
      }

      const room = deps.gameManager.updatePlayerPresence(gameId, socket.id, {
        status: clientStatus,
        latencyMs: latencyMs ?? null,
        lastSeenAt: Date.now(),
      });
      socket.emit('heartbeat_ack', { sentAt });

      if (room) {
        emitPresenceToParticipants(deps.io, deps.gameManager, room);
      }
    });

    socket.on('make_move', (payload) => {
      if (!enforceSocketRateLimit(socket, 'make_move', deps)) return;
      
      // Zod validation with user-friendly error messages
      const parseResult = MakeMovePayloadSchema.safeParse(payload);
      if (!parseResult.success) {
        deps.monitoring.increment('socket.invalidPayload');
        rejectSocketEvent(deps.monitoring, socket, 'make_move', formatZodError(parseResult.error));
        return;
      }

      const { from, to } = parseResult.data;

      const gameId = deps.gameManager.getPlayerGame(socket.data.playerId);
      if (!gameId) {
        rejectSocketEvent(deps.monitoring, socket, 'make_move', 'You are not in a game');
        return;
      }

      const result = deps.gameManager.makeMove(gameId, socket.id, from, to);
      if (!result.success) {
        rejectSocketEvent(deps.monitoring, socket, 'make_move', result.error || 'Invalid move', { gameId });
        return;
      }

      const room = result.room!;
      if (result.move) {
        emitMoveToParticipants(deps.io, deps.gameManager, room, result.move);
      }

      if (room.gameState.gameOver) {
        const reason = room.gameState.resultReason ?? 'draw';
        deps.monitoring.increment('gamesFinished');
        persistGameAndEmitGameOver(deps, room, reason);
      }
    });

    socket.on('resign', () => {
      if (!enforceSocketRateLimit(socket, 'control_action', deps)) return;
      const gameId = deps.gameManager.getPlayerGame(socket.data.playerId);
      if (!gameId) return;

      const room = deps.gameManager.resign(gameId, socket.id);
      if (!room) return;

      deps.monitoring.increment('gamesFinished');
      persistGameAndEmitGameOver(deps, room, 'resignation');
    });

    socket.on('offer_draw', () => {
      if (!enforceSocketRateLimit(socket, 'control_action', deps)) return;
      const gameId = deps.gameManager.getPlayerGame(socket.data.playerId);
      if (!gameId) return;

      const result = deps.gameManager.offerDraw(gameId, socket.id);
      if (!result) return;

      const opponentId = result.by === 'white' ? result.room.black : result.room.white;
      if (opponentId) {
        deps.io.to(opponentId).emit('draw_offered', { by: result.by });
      }
    });

    socket.on('start_counting', () => {
      if (!enforceSocketRateLimit(socket, 'control_action', deps)) return;
      const gameId = deps.gameManager.getPlayerGame(socket.data.playerId);
      if (!gameId) return;

      const room = deps.gameManager.startCounting(gameId, socket.id);
      if (!room) return;

      emitGameStateToParticipants(deps.io, deps.gameManager, room);
    });

    socket.on('stop_counting', () => {
      if (!enforceSocketRateLimit(socket, 'control_action', deps)) return;
      const gameId = deps.gameManager.getPlayerGame(socket.data.playerId);
      if (!gameId) return;

      const room = deps.gameManager.stopCounting(gameId, socket.id);
      if (!room) return;

      emitGameStateToParticipants(deps.io, deps.gameManager, room);
    });

    socket.on('respond_draw', (payload) => {
      if (!enforceSocketRateLimit(socket, 'control_action', deps)) return;
      
      // Zod validation with user-friendly error messages
      const parseResult = RespondDrawPayloadSchema.safeParse(payload);
      if (!parseResult.success) {
        deps.monitoring.increment('socket.invalidPayload');
        rejectSocketEvent(deps.monitoring, socket, 'respond_draw', formatZodError(parseResult.error));
        return;
      }
      
      const { accept } = parseResult.data;

      const gameId = deps.gameManager.getPlayerGame(socket.data.playerId);
      if (!gameId) return;

      const room = deps.gameManager.respondDraw(gameId, socket.id, accept);
      if (!room) return;

      if (accept) {
        deps.monitoring.increment('gamesFinished');
        persistGameAndEmitGameOver(deps, room, 'draw_agreement');
      } else {
        const offerer = room.white === socket.id ? room.black : room.white;
        if (offerer) deps.io.to(offerer).emit('draw_declined');
      }
    });

    socket.on('request_rematch', () => {
      if (!enforceSocketRateLimit(socket, 'control_action', deps)) return;
      const gameId = deps.gameManager.getPlayerGame(socket.data.playerId);
      if (!gameId) return;

      const rematchResult = deps.gameManager.requestRematch(gameId, socket.id);
      if (!rematchResult) return;

      if (rematchResult.kind === 'duplicate') {
        return;
      }

      if (rematchResult.kind === 'unavailable') {
        rejectSocketEvent(deps.monitoring, socket, 'request_rematch', 'Your opponent already left the finished game.');
        return;
      }

      if (rematchResult.kind === 'offered') {
        if (rematchResult.opponentSocketId) {
          deps.io.to(rematchResult.opponentSocketId).emit('rematch_offered', { by: rematchResult.by });
        }
        return;
      }

      const newRoom = rematchResult.room;
      if (!newRoom) return;

      if (newRoom.white) deps.io.to(newRoom.white).emit('game_created', { gameId: newRoom.id });
      if (newRoom.black) deps.io.to(newRoom.black).emit('game_created', { gameId: newRoom.id });
    });

    socket.on('find_game', (payload) => {
      if (!enforceFindGameRateLimit(socket, deps)) return;
      
      // Zod validation with user-friendly error messages
      const parseResult = FindGamePayloadSchema.safeParse(payload);
      if (!parseResult.success) {
        deps.monitoring.increment('socket.invalidPayload');
        rejectSocketEvent(deps.monitoring, socket, 'find_game', formatZodError(parseResult.error));
        return;
      }
      
      const { timeControl } = parseResult.data;
      
      if (deps.gameManager.getBlockingPlayerGame(socket.data.playerId)) {
        rejectSocketEvent(deps.monitoring, socket, 'find_game', 'Leave your current game before entering matchmaking.');
        return;
      }
      if (deps.matchmaking.isInQueue(socket.id)) {
        rejectSocketEvent(deps.monitoring, socket, 'find_game', 'You are already in the matchmaking queue.');
        return;
      }
      const existingEntryForPlayer = deps.matchmaking.getEntryForPlayer(socket.data.playerId);
      if (existingEntryForPlayer && existingEntryForPlayer.socketId !== socket.id) {
        deps.matchmaking.removeFromQueue(existingEntryForPlayer.socketId);
        deps.io.to(existingEntryForPlayer.socketId).emit('matchmaking_cancelled');
      }

      deps.monitoring.increment('matchmakingStarted');
      logInfo('matchmaking_started', { socketId: socket.id, timeControl });

      const queued = deps.matchmaking.addToQueue(socket.id, timeControl, {
        playerId: socket.data.playerId,
        userId: socket.data.authUser?.id ?? null,
        ratedEligible: isRatedEligibleUser(socket.data.authUser),
        displayName: getSocketDisplayName(socket),
        rating: socket.data.authUser?.rating ?? null,
        avatarUrl: getSocketAvatarUrl(socket),
        ip: socketIp,
      });
      if (!queued) {
        rejectSocketEvent(deps.monitoring, socket, 'find_game', 'Matchmaking is full. Please try again later.');
        return;
      }
      socket.emit('matchmaking_started');
      broadcastQueueStatus(deps.io, deps.matchmaking);
      tryMatchmakeQueue(deps);
    });

    socket.on('cancel_matchmaking', () => {
      if (!enforceSocketRateLimit(socket, 'cancel_matchmaking', deps, ['socket', 'ip'])) return;
      
      const removed = deps.matchmaking.removeFromQueue(socket.id);
      if (removed) {
        logInfo('matchmaking_cancelled', { socketId: socket.id });
        socket.emit('matchmaking_cancelled');
        broadcastQueueStatus(deps.io, deps.matchmaking);
      }
    });

    socket.on('disconnect', () => {
      deps.socketRateLimiter.clearPrefix(`socket:${socket.id}:`);
      deps.monitoring.increment('socket.disconnected');
      logInfo('socket_disconnected', { socketId: socket.id, ip: socketIp });
      deps.onlinePresence.disconnect(socket.id);

      const removedFromQueue = deps.matchmaking.removeFromQueue(socket.id);
      if (removedFromQueue) {
        broadcastQueueStatus(deps.io, deps.matchmaking);
      }

      const result = deps.gameManager.handleDisconnect(socket.id);
      if (result) {
        const room = deps.gameManager.getGame(result.gameId);
        if (room) {
          const opponentId = result.color === 'white' ? room.black : room.white;
          if (opponentId) deps.io.to(opponentId).emit('opponent_disconnected');
          emitPresenceToParticipants(deps.io, deps.gameManager, room);
        }
      }
    });
  };
}
