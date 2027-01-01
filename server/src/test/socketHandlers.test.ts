import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createSocketConnectionHandler, tryMatchmakeQueue } from '../socketHandlers';
import { GameManager } from '../gameManager';
import { MatchmakingQueue } from '../matchmaking';
import { OnlinePresence } from '../presence';
import { SocketRateLimiter } from '../security';
import { MonitoringStore } from '../monitoring';
import type { TimeControl } from '../../../shared/types';
import type { AuthUser } from '../database';

const timeControl: TimeControl = { initial: 300, increment: 0 };

 
type Handler = (...args: unknown[]) => void | Promise<void>;

function createIoMock() {
   
  type IoTarget = { emit: (...args: unknown[]) => unknown; emitMock: ReturnType<typeof vi.fn> };
  const targets = new Map<string, IoTarget>();

  return {
    targets,
    to(id: string) {
      if (!targets.has(id)) {
        const emitMock = vi.fn();
        targets.set(id, {
          emit: (...args: unknown[]) => emitMock(...args),
          emitMock,
        });
      }
      return targets.get(id)!;
    },
  };
}

function createSocketMock(id: string, authUser: AuthUser | null = null, playerId?: string) {
  const handlers = new Map<string, Handler>();
  const roomTarget = { emit: vi.fn() };

  return {
    id,
    data: {
      authUser,
      playerId: playerId ?? authUser?.id ?? id,
    },
    handshake: {
      headers: {},
      address: '203.0.113.10',
    },
    emit: vi.fn(),
    join: vi.fn(),
    to: vi.fn(() => roomTarget),
    on: vi.fn((event: string, handler: Handler) => {
      handlers.set(event, handler);
      return undefined;
    }),
    trigger(event: string, payload?: unknown): unknown {
      const handler = handlers.get(event);
      if (!handler) {
        throw new Error(`Missing handler for ${event}`);
      }
      return handler(payload);
    },
  };
}

function createAuthUser(id: string, email: string, username: string, fairPlayStatus: AuthUser['fair_play_status'] = 'clear'): AuthUser {
  return {
    id,
    name: username,
    email,
    email_verified: true,
    twoFactorEnabled: false,
    image: null,
    username,
    role: 'user',
    fair_play_status: fairPlayStatus,
    rated_restricted_at: fairPlayStatus === 'restricted' ? 1 : null,
    rated_restriction_note: fairPlayStatus === 'restricted' ? 'Restricted for rated play' : null,
    rating: 500,
    rated_games: 0,
    wins: 0,
    losses: 0,
    draws: 0,
    created_at: 0,
    updated_at: 0,
    last_login_at: null,
  };
}

describe('socket entry handlers', () => {
  let gameManager: GameManager;
  let matchmaking: MatchmakingQueue;
  let socketRateLimiter: SocketRateLimiter;
  let ipRateLimiter: SocketRateLimiter;
  let monitoring: MonitoringStore;
  let ioMock: ReturnType<typeof createIoMock>;
  let onlinePresence: OnlinePresence;

  beforeEach(() => {
    gameManager = new GameManager();
    matchmaking = new MatchmakingQueue();
    onlinePresence = new OnlinePresence();
    socketRateLimiter = new SocketRateLimiter();
    ipRateLimiter = new SocketRateLimiter();
    monitoring = new MonitoringStore();
    ioMock = createIoMock();
  });

  function createHandlerDeps() {
    return {
      io: ioMock,
      gameManager,
      matchmaking,
      onlinePresence,
      socketRateLimiter,
      ipRateLimiter,
      monitoring,
      saveGameToDb: vi.fn().mockResolvedValue({ ratingChange: null }),
    };
  }

  function connectSocket(socketId: string, authUser: AuthUser | null = null, playerId?: string) {
    const socket = createSocketMock(socketId, authUser, playerId);
    const handler = createSocketConnectionHandler(createHandlerDeps() as never);

    handler(socket as never);
    return socket;
  }

  it('sends lobby presence and waiting queue counts to each connecting socket', () => {
    const first = connectSocket('socket-lobby-1');

    expect(first.emit).toHaveBeenCalledWith('lobby_status', {
      onlinePlayers: 1,
      waiting: [],
    });

    const second = connectSocket('socket-lobby-2');
    expect(second.emit).toHaveBeenCalledWith('lobby_status', {
      onlinePlayers: 2,
      waiting: [],
    });

    void second.trigger('find_game', { timeControl });

    const third = connectSocket('socket-lobby-3');
    expect(third.emit).toHaveBeenCalledWith('lobby_status', {
      onlinePlayers: 3,
      waiting: [{ initial: 300, increment: 0, count: 1 }],
    });
  });

  it('counts a player with multiple open tabs once', () => {
    connectSocket('socket-tab-1', null, 'player-multi-tab');
    const secondTab = connectSocket('socket-tab-2', null, 'player-multi-tab');

    expect(secondTab.emit).toHaveBeenCalledWith('lobby_status', {
      onlinePlayers: 1,
      waiting: [],
    });
  });

  it('rejects invalid find_game payloads through the live socket handler', async () => {
    const socket = connectSocket('socket-invalid-find');

    void socket.trigger('find_game', { timeControl: { initial: 5, increment: 0 } });

    expect(socket.emit).toHaveBeenCalledWith('error', { message: expect.stringContaining('Invalid fields:') });
  });

  it('creates private games with a reserved color preference and lets waiting rooms be left', async () => {
    const socket = connectSocket('socket-private', createAuthUser('user-private', 'private@example.com', 'private_user'));

    void socket.trigger('create_game', { timeControl, colorPreference: 'black' });

    expect(socket.emit).toHaveBeenCalledWith('game_created', { gameId: expect.any(String) });

    const createdCall = socket.emit.mock.calls.find((call) => call[0] === 'game_created');
    const createdGameId = createdCall?.[1]?.gameId;
    expect(createdGameId).toBeTypeOf('string');

    const createdRoom = gameManager.getGame(createdGameId)!;
    expect(createdRoom.black).toBe('socket-private');
    expect(createdRoom.white).toBeNull();
    expect(createdRoom.blackUserId).toBe('user-private');
    expect(createdRoom.gameMode).toBe('private');
    expect(createdRoom.rated).toBe(false);

    socket.emit.mockClear();
    void socket.trigger('leave_game', { gameId: createdGameId });

    expect(socket.emit).toHaveBeenCalledWith('game_left', { gameId: createdGameId });
    expect(gameManager.getGame(createdGameId)).toBeNull();
  });

  it('prevents duplicate matchmaking entries and emits cancellation when removed', async () => {
    const socket = connectSocket('socket-queue', createAuthUser('user-queue', 'queue@example.com', 'queue_user'));

    void socket.trigger('find_game', { timeControl });
    void socket.trigger('find_game', { timeControl });

    expect(socket.emit).toHaveBeenCalledWith('matchmaking_started');
    expect(socket.emit).toHaveBeenCalledWith('error', { message: 'You are already in the matchmaking queue.' });

    socket.emit.mockClear();
    void socket.trigger('cancel_matchmaking');

    expect(socket.emit).toHaveBeenCalledWith('matchmaking_cancelled');
  });

  it('matches two waiting players on different clocks once the queue is ticked', () => {
    vi.useFakeTimers();
    try {
      const firstSocket = connectSocket('socket-first');
      const secondSocket = connectSocket('socket-second');

      void firstSocket.trigger('find_game', { timeControl: { initial: 300, increment: 0 } });
      void secondSocket.trigger('find_game', { timeControl: { initial: 420, increment: 0 } });

      expect(matchmaking.getQueueSize()).toBe(2);

      vi.advanceTimersByTime(7_001);
      expect(tryMatchmakeQueue(createHandlerDeps())).toBe(1);

      expect(matchmaking.getQueueSize()).toBe(0);
      const found = ioMock.to('socket-first').emitMock.mock.calls
        .concat(ioMock.to('socket-second').emitMock.mock.calls)
        .find((call) => call[0] === 'matchmaking_found')?.[1]?.gameId as string;
      expect(gameManager.getGame(found)?.gameMode).toBe('quick_play');
    } finally {
      vi.useRealTimers();
    }
  });

  it('gives a widened match the clock of the player who waited longer', () => {
    vi.useFakeTimers();
    try {
      const firstSocket = connectSocket('socket-first');
      void firstSocket.trigger('find_game', { timeControl: { initial: 300, increment: 0 } });

      vi.advanceTimersByTime(4_000);

      const secondSocket = connectSocket('socket-second');
      void secondSocket.trigger('find_game', { timeControl: { initial: 420, increment: 0 } });

      const found = ioMock.to('socket-first').emitMock.mock.calls
        .concat(ioMock.to('socket-second').emitMock.mock.calls)
        .find((call) => call[0] === 'matchmaking_found')?.[1]?.gameId as string;
      expect(gameManager.getGame(found)?.timeControl).toEqual({ initial: 300, increment: 0 });
    } finally {
      vi.useRealTimers();
    }
  });

  it('marks signed-in quick-play matches as rated and keeps player user ids', async () => {
    const whiteSocket = connectSocket('socket-a', createAuthUser('user-a', 'a@example.com', 'user_a'));
    const blackSocket = connectSocket('socket-b', createAuthUser('user-b', 'b@example.com', 'user_b'));

    void whiteSocket.trigger('find_game', { timeControl });
    void blackSocket.trigger('find_game', { timeControl });

    const createdGameId = (ioMock.to('socket-a').emitMock.mock.calls.find((call) => call[0] === 'matchmaking_found')?.[1]?.gameId
      ?? ioMock.to('socket-b').emitMock.mock.calls.find((call) => call[0] === 'matchmaking_found')?.[1]?.gameId) as string;
    const room = gameManager.getGame(createdGameId)!;

    expect(room.gameMode).toBe('quick_play');
    expect(room.rated).toBe(true);
    expect([room.whiteUserId, room.blackUserId].sort()).toEqual(['user-a', 'user-b']);
  });

  it('keeps mixed-auth quick-play matches casual', async () => {
    const signedInSocket = connectSocket('socket-a', createAuthUser('user-a', 'a@example.com', 'user_a'));
    const anonymousSocket = connectSocket('socket-b');

    void signedInSocket.trigger('find_game', { timeControl });
    void anonymousSocket.trigger('find_game', { timeControl });

    const createdGameId = (ioMock.to('socket-a').emitMock.mock.calls.find((call) => call[0] === 'matchmaking_found')?.[1]?.gameId
      ?? ioMock.to('socket-b').emitMock.mock.calls.find((call) => call[0] === 'matchmaking_found')?.[1]?.gameId) as string;
    const room = gameManager.getGame(createdGameId)!;

    expect(room.gameMode).toBe('quick_play');
    expect(room.rated).toBe(false);
    expect([room.whiteUserId, room.blackUserId].filter(Boolean)).toEqual(['user-a']);
  });

  it('keeps restricted users out of rated quick-play while still allowing casual pairing', async () => {
    const restrictedSocket = connectSocket('socket-a', createAuthUser('user-a', 'a@example.com', 'user_a', 'restricted'));
    const clearSocket = connectSocket('socket-b', createAuthUser('user-b', 'b@example.com', 'user_b'));

    void restrictedSocket.trigger('find_game', { timeControl });
    void clearSocket.trigger('find_game', { timeControl });

    const createdGameId = (ioMock.to('socket-a').emitMock.mock.calls.find((call) => call[0] === 'matchmaking_found')?.[1]?.gameId
      ?? ioMock.to('socket-b').emitMock.mock.calls.find((call) => call[0] === 'matchmaking_found')?.[1]?.gameId) as string;
    const room = gameManager.getGame(createdGameId)!;

    expect(room.rated).toBe(false);
    expect([room.whiteUserId, room.blackUserId].sort()).toEqual(['user-a', 'user-b']);
  });

  it('does not emit rematch events for unfinished games through the socket layer', async () => {
    const room = gameManager.createGame(timeControl);
    await gameManager.joinGame(room.id, 'white-socket');
    await gameManager.joinGame(room.id, 'black-socket');

    const socket = connectSocket('white-socket');
    void socket.trigger('request_rematch');

    expect(ioMock.targets.size).toBe(0);
  });

  it('requires explicit confirmation from both players before creating a rematch', async () => {
    const room = gameManager.createGame(timeControl);
    await gameManager.joinGame(room.id, 'white-socket');
    await gameManager.joinGame(room.id, 'black-socket');
    gameManager.resign(room.id, 'white-socket');

    const whiteSocket = connectSocket('white-socket');
    const blackSocket = connectSocket('black-socket');

    void whiteSocket.trigger('request_rematch');

    expect(ioMock.to('black-socket').emitMock).toHaveBeenCalledWith('rematch_offered', { by: 'white' });
    expect(ioMock.to('white-socket').emitMock).not.toHaveBeenCalledWith('game_created', expect.anything());
    expect(ioMock.to('black-socket').emitMock).not.toHaveBeenCalledWith('game_created', expect.anything());

    void blackSocket.trigger('request_rematch');

    expect(ioMock.to('white-socket').emitMock).toHaveBeenCalledWith('game_created', { gameId: expect.any(String) });
    expect(ioMock.to('black-socket').emitMock).toHaveBeenCalledWith('game_created', { gameId: expect.any(String) });
  });

  it('clears pending rematch offers when a player leaves a finished game', async () => {
    const room = gameManager.createGame(timeControl);
    await gameManager.joinGame(room.id, 'white-socket');
    await gameManager.joinGame(room.id, 'black-socket');
    gameManager.resign(room.id, 'white-socket');

    const whiteSocket = connectSocket('white-socket');
    const blackSocket = connectSocket('black-socket');

    void whiteSocket.trigger('request_rematch');
    whiteSocket.emit.mockClear();

    void whiteSocket.trigger('leave_game', { gameId: room.id });

    expect(whiteSocket.emit).toHaveBeenCalledWith('game_left', { gameId: room.id });
    expect(gameManager.getPlayerGame('white-socket')).toBeNull();

    void blackSocket.trigger('request_rematch');

    expect(blackSocket.emit).toHaveBeenCalledWith('error', { message: 'Your opponent already left the finished game.' });
    expect(ioMock.to('white-socket').emitMock).not.toHaveBeenCalledWith('game_created', expect.anything());
    expect(ioMock.to('black-socket').emitMock).not.toHaveBeenCalledWith('game_created', expect.anything());
  });

  it('notifies the opponent on disconnect from a live game', async () => {
    const room = gameManager.createGame(timeControl);
    await gameManager.joinGame(room.id, 'white-socket');
    await gameManager.joinGame(room.id, 'black-socket');

    const socket = connectSocket('white-socket');
    void socket.trigger('disconnect');

    expect(ioMock.to('black-socket').emitMock).toHaveBeenCalledWith('opponent_disconnected');
  });

  it('broadcasts presence heartbeat updates and marks players disconnected when the socket drops', async () => {
    const room = gameManager.createGame(timeControl, {
      ownerSocketId: 'white-socket',
      ownerPlayerId: 'player-white',
      ownerColorPreference: 'white',
    });
    await gameManager.joinGame(room.id, 'black-socket', { playerId: 'player-black' });

    const whiteSocket = connectSocket('white-socket', null, 'player-white');
    const blackSocket = connectSocket('black-socket', null, 'player-black');

    await whiteSocket.trigger('join_game', { gameId: room.id });
    await blackSocket.trigger('join_game', { gameId: room.id });

    whiteSocket.emit.mockClear();
    ioMock.to('black-socket').emitMock.mockClear();

    void whiteSocket.trigger('presence_heartbeat', {
      gameId: room.id,
      sentAt: 1234,
      clientStatus: 'idle',
      latencyMs: 187,
    });

    expect(whiteSocket.emit).toHaveBeenCalledWith('heartbeat_ack', { sentAt: 1234 });
    expect(ioMock.to('black-socket').emitMock).toHaveBeenCalledWith(
      'presence_update',
      expect.objectContaining({
        gameId: room.id,
        whitePresence: expect.objectContaining({
          status: 'idle',
          latencyMs: 187,
        }),
      }),
    );

    ioMock.to('black-socket').emitMock.mockClear();
    void whiteSocket.trigger('disconnect');

    expect(ioMock.to('black-socket').emitMock).toHaveBeenCalledWith('opponent_disconnected');
    expect(ioMock.to('black-socket').emitMock).toHaveBeenCalledWith(
      'presence_update',
      expect.objectContaining({
        gameId: room.id,
        whitePresence: expect.objectContaining({
          status: 'disconnected',
        }),
      }),
    );
  });

  it('restores a disconnected player seat when the same player reconnects with a new socket id', async () => {
    const room = gameManager.createGame(timeControl, {
      ownerSocketId: 'white-old',
      ownerPlayerId: 'guest_white',
      ownerColorPreference: 'white',
    });
    await gameManager.joinGame(room.id, 'black-old', { playerId: 'guest_black' });

    const disconnectedSocket = connectSocket('white-old', null, 'guest_white');
    void disconnectedSocket.trigger('disconnect');

    const reconnectedSocket = connectSocket('white-new', null, 'guest_white');
    await reconnectedSocket.trigger('join_game', { gameId: room.id });

    expect(reconnectedSocket.emit).toHaveBeenCalledWith(
      'game_joined',
      expect.objectContaining({ color: 'white' }),
    );
    expect(gameManager.getGame(room.id)?.white).toBe('white-new');
    expect(gameManager.getPlayerGame('guest_white')).toBe(room.id);
    expect(ioMock.to('black-old').emitMock).toHaveBeenCalledWith('opponent_reconnected');
  });

  it('notifies the displaced tab when a second socket reclaims the same player seat', async () => {
    const room = gameManager.createGame(timeControl, {
      ownerSocketId: 'white-tab-1',
      ownerPlayerId: 'guest_white',
      ownerColorPreference: 'white',
    });

    const firstTab = connectSocket('white-tab-1', null, 'guest_white');
    const secondTab = connectSocket('white-tab-2', null, 'guest_white');
    await secondTab.trigger('join_game', { gameId: room.id });

    expect(gameManager.getGame(room.id)?.white).toBe('white-tab-2');
    expect(ioMock.to('white-tab-1').emitMock).toHaveBeenCalledWith('error', {
      message: 'Seat taken by another tab.',
    });
    expect(firstTab.id).toBe('white-tab-1');
  });

  it('lets spectators join read-only and receive live updates without becoming players', async () => {
    const room = gameManager.createGame(timeControl);
    await gameManager.joinGame(room.id, 'white-socket');
    await gameManager.joinGame(room.id, 'black-socket');

    const spectatorSocket = connectSocket('spectator-socket');
    void spectatorSocket.trigger('spectate_game', { gameId: room.id });

    expect(spectatorSocket.join).toHaveBeenCalledWith(room.id);
    expect(spectatorSocket.emit).toHaveBeenCalledWith(
      'game_joined',
      expect.objectContaining({ color: null }),
    );
    expect(gameManager.getGame(room.id)?.spectators).toContain('spectator-socket');

    const whiteSocket = connectSocket('white-socket');
    void whiteSocket.trigger('make_move', {
      from: { row: 2, col: 0 },
      to: { row: 3, col: 0 },
    });

    expect(ioMock.to('spectator-socket').emitMock).toHaveBeenCalledWith(
      'move_made',
      expect.objectContaining({
        move: expect.objectContaining({
          from: { row: 2, col: 0 },
          to: { row: 3, col: 0 },
        }),
        gameState: expect.objectContaining({ playerColor: null }),
      }),
    );

    const spectatorMovePayload = ioMock.to('spectator-socket').emitMock.mock.calls
      .find((call) => call[0] === 'move_made')?.[1]?.gameState;
    expect(spectatorMovePayload).not.toHaveProperty('moveHistory');

    spectatorSocket.emit.mockClear();
    void spectatorSocket.trigger('make_move', {
      from: { row: 2, col: 1 },
      to: { row: 3, col: 1 },
    });

    expect(spectatorSocket.emit).toHaveBeenCalledWith('error', { message: 'You are not in a game' });
  });

  it('tells a third player to use spectator mode when a live game is already full', async () => {
    const room = gameManager.createGame(timeControl);
    await gameManager.joinGame(room.id, 'white-socket');
    await gameManager.joinGame(room.id, 'black-socket');

    const thirdSocket = connectSocket('third-socket');
    await thirdSocket.trigger('join_game', { gameId: room.id });

    expect(thirdSocket.emit).toHaveBeenCalledWith('error', {
      message: 'Game is full. Redirecting to spectator mode.',
    });
  });

  it('returns a deterministic error when joining throws', async () => {
    const room = gameManager.createGame(timeControl);
    vi.spyOn(gameManager, 'joinGame').mockRejectedValueOnce(new Error('join failed'));

    const socket = connectSocket('join-error-socket');
    await socket.trigger('join_game', { gameId: room.id });

    expect(socket.emit).toHaveBeenCalledWith('error', {
      message: 'Unable to join game. Please try again.',
    });
  });

  it('leaves matchmaking when joining a friend room so a later queue cannot seat the same player twice', async () => {
    const queuedSocket = connectSocket('queued-socket', null, 'player-queued');
    const friendHost = connectSocket('friend-host', null, 'player-host');
    const laterOpponent = connectSocket('later-opponent', null, 'player-later');

    void queuedSocket.trigger('find_game', { timeControl });
    expect(matchmaking.isInQueue('queued-socket')).toBe(true);

    void friendHost.trigger('create_game', { timeControl, colorPreference: 'white' });
    const friendGameId = friendHost.emit.mock.calls.find((call) => call[0] === 'game_created')?.[1]?.gameId as string;
    expect(friendGameId).toBeTypeOf('string');

    queuedSocket.emit.mockClear();
    await queuedSocket.trigger('join_game', { gameId: friendGameId });

    expect(matchmaking.isInQueue('queued-socket')).toBe(false);
    expect(queuedSocket.emit).toHaveBeenCalledWith('matchmaking_cancelled');
    expect(gameManager.getBlockingPlayerGame('player-queued')).toBe(friendGameId);

    void laterOpponent.trigger('find_game', { timeControl });

    expect(matchmaking.isInQueue('later-opponent')).toBe(true);
    expect(gameManager.getBlockingPlayerGame('player-queued')).toBe(friendGameId);
    expect(gameManager.getPlayerGame('player-later')).toBeNull();
    expect(ioMock.to('queued-socket').emitMock.mock.calls.some((call) => call[0] === 'matchmaking_found')).toBe(false);
    expect(ioMock.to('later-opponent').emitMock.mock.calls.some((call) => call[0] === 'matchmaking_found')).toBe(false);
  });

  it('prevents an active player from spectating a different live game on the same session', async () => {
    const roomA = gameManager.createGame(timeControl);
    await gameManager.joinGame(roomA.id, 'white-socket', { playerId: 'player-1' });
    await gameManager.joinGame(roomA.id, 'black-socket', { playerId: 'player-2' });

    const roomB = gameManager.createGame(timeControl);
    await gameManager.joinGame(roomB.id, 'white-b', { playerId: 'player-3' });
    await gameManager.joinGame(roomB.id, 'black-b', { playerId: 'player-4' });

    const activePlayerSocket = connectSocket('white-socket', null, 'player-1');
    void activePlayerSocket.trigger('spectate_game', { gameId: roomB.id });

    expect(activePlayerSocket.emit).toHaveBeenCalledWith('error', {
      message: 'Leave your current game before spectating another one.',
    });
    expect(gameManager.getGame(roomB.id)?.spectators).toEqual([]);
  });

  it('emits updated counting state to both players when counting starts', async () => {
    const room = gameManager.createGame(timeControl);
    await gameManager.joinGame(room.id, 'white-socket');
    await gameManager.joinGame(room.id, 'black-socket');
    const activeRoom = gameManager.getGame(room.id)!;
    activeRoom.gameState.rulesProfile = 'legacy-playok';
    activeRoom.gameState.counting = {
      active: false,
      type: 'board_honor',
      countingColor: 'white',
      strongerColor: 'black',
      currentCount: 9,
      startCount: 0,
      limit: 64,
      finalAttackPending: true,
    };

    const socket = connectSocket('white-socket');
    void socket.trigger('start_counting');

    expect(ioMock.to('white-socket').emitMock).toHaveBeenCalledWith(
      'game_state',
      expect.objectContaining({
        counting: expect.objectContaining({
          active: true,
          currentCount: 0,
          startCount: 0,
          finalAttackPending: false,
        }),
      }),
    );
    expect(ioMock.to('black-socket').emitMock).toHaveBeenCalledWith(
      'game_state',
      expect.objectContaining({
        counting: expect.objectContaining({
          active: true,
          currentCount: 0,
          startCount: 0,
          finalAttackPending: false,
        }),
      }),
    );
  });

  it('holds the quick-play clock until both matched players have joined', async () => {
    const whiteSocket = connectSocket('socket-a', createAuthUser('user-a', 'a@example.com', 'user_a'));
    const blackSocket = connectSocket('socket-b', createAuthUser('user-b', 'b@example.com', 'user_b'));

    void whiteSocket.trigger('find_game', { timeControl });
    void blackSocket.trigger('find_game', { timeControl });

    const gameId = (ioMock.to('socket-a').emitMock.mock.calls.find((call) => call[0] === 'matchmaking_found')?.[1]?.gameId
      ?? ioMock.to('socket-b').emitMock.mock.calls.find((call) => call[0] === 'matchmaking_found')?.[1]?.gameId) as string;
    expect(gameId).toBeTruthy();

    await whiteSocket.trigger('join_game', { gameId });
    expect((gameManager as unknown as { clockSubscribers: Map<string, unknown> }).clockSubscribers.has(gameId)).toBe(false);

    await blackSocket.trigger('join_game', { gameId });
    expect((gameManager as unknown as { clockSubscribers: Map<string, unknown> }).clockSubscribers.has(gameId)).toBe(true);
  });

  it('evicts the older tab when the same player searches for a game from a second tab', () => {
    const tabA = connectSocket('tab-a', createAuthUser('user-tab', 'tab@example.com', 'tab_user'));
    const tabB = connectSocket('tab-b', createAuthUser('user-tab', 'tab@example.com', 'tab_user'));

    void tabA.trigger('find_game', { timeControl });
    void tabB.trigger('find_game', { timeControl });

    expect(ioMock.to('tab-a').emitMock).toHaveBeenCalledWith('matchmaking_cancelled');
    expect(matchmaking.isInQueue('tab-a')).toBe(false);
    expect(matchmaking.isInQueue('tab-b')).toBe(true);
    expect(matchmaking.findMatch('tab-b')).toBeNull();
  });

  it('emits game over instead of a move event when the flag falls during a move request', async () => {
    const room = gameManager.createGame(timeControl);
    await gameManager.joinGame(room.id, 'white-socket', { playerId: 'player-w' });
    await gameManager.joinGame(room.id, 'black-socket', { playerId: 'player-b' });

    const liveRoom = gameManager.getGame(room.id)!;
    liveRoom.gameState.whiteTime = 0;

    const whiteSocket = connectSocket('white-socket', null, 'player-w');
    void whiteSocket.trigger('make_move', { from: { row: 6, col: 0 }, to: { row: 5, col: 0 } });
    await Promise.resolve();
    await Promise.resolve();

    expect(ioMock.to('white-socket').emitMock).not.toHaveBeenCalledWith('move_made', expect.anything());
    expect(ioMock.to('white-socket').emitMock).toHaveBeenCalledWith(
      'game_over',
      expect.objectContaining({ reason: 'timeout' }),
    );
  });
});
