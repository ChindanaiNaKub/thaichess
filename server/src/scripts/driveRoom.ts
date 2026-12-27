import { mock } from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import { GameManager } from '../gameManager';
import { MatchmakingQueue } from '../matchmaking';
import { OnlinePresence } from '../presence';
import { SocketRateLimiter } from '../security';
import { MonitoringStore } from '../monitoring';
import { createSocketConnectionHandler, type IoLike } from '../socketHandlers';
import type { GameRoom, PieceColor, Position, TimeControl } from '../../../shared/types';

type Step =
  | { op: 'create'; socket: string; color?: PieceColor | 'random'; timeControl?: TimeControl }
  | { op: 'join'; socket: string }
  | { op: 'move'; socket: string; from: Position; to: Position }
  | { op: 'resign'; socket: string }
  | { op: 'disconnect'; socket: string }
  | { op: 'advance'; ms: number }
  | {
    op: 'expect';
    status?: GameRoom['status'];
    turn?: PieceColor;
    moveCount?: number;
    gameOver?: boolean;
    resultReason?: string | null;
    winner?: PieceColor | null;
  };

type Scenario = {
  name: string;
  timeControl: TimeControl;
  steps: Step[];
};

type RecordedEvent = {
  kind: 'self' | 'io' | 'room';
  event: string;
  payload?: unknown;
};

type SocketHarness = {
  trigger: (event: string, payload?: unknown) => unknown;
};

const DEFAULT_SCENARIO: Scenario = {
  name: 'flag-fall',
  timeControl: { initial: 60, increment: 0 },
  steps: [
    { op: 'create', socket: 'alice', color: 'white' },
    { op: 'join', socket: 'bob' },
    { op: 'move', socket: 'alice', from: { row: 2, col: 4 }, to: { row: 3, col: 4 } },
    { op: 'move', socket: 'bob', from: { row: 5, col: 4 }, to: { row: 4, col: 4 } },
    { op: 'advance', ms: 61_000 },
    { op: 'expect', status: 'finished', gameOver: true, resultReason: 'timeout' },
    { op: 'move', socket: 'alice', from: { row: 3, col: 4 }, to: { row: 4, col: 4 } },
    { op: 'expect', moveCount: 2 },
    { op: 'disconnect', socket: 'bob' },
    { op: 'join', socket: 'bob' },
  ],
};

function loadScenario(args: string[]): Scenario {
  const flagIndex = args.indexOf('--scenario');
  const target = flagIndex >= 0 ? args[flagIndex + 1] : args[0];
  if (!target) {
    return DEFAULT_SCENARIO;
  }

  const resolvedPath = path.resolve(process.cwd(), target);
  return JSON.parse(fs.readFileSync(resolvedPath, 'utf8')) as Scenario;
}

function roomSnapshot(gameManager: GameManager, gameId: string | null) {
  if (!gameId) return null;
  const room = gameManager.getGame(gameId);
  if (!room) return null;

  return {
    status: room.status,
    turn: room.gameState.turn,
    moveCount: room.gameState.moveHistory.length,
    gameOver: room.gameState.gameOver,
    resultReason: room.gameState.resultReason ?? null,
    winner: room.gameState.winner ?? null,
    whiteTime: room.gameState.whiteTime,
    blackTime: room.gameState.blackTime,
    whitePresence: room.whitePresence.status,
    blackPresence: room.blackPresence.status,
  };
}

async function runScenario(scenario: Scenario): Promise<number> {
  mock.timers.enable({ apis: ['setInterval', 'Date'], now: Date.now() });

  const gameManager = new GameManager();
  const matchmaking = new MatchmakingQueue();
  const onlinePresence = new OnlinePresence();
  const socketRateLimiter = new SocketRateLimiter();
  const ipRateLimiter = new SocketRateLimiter();
  const monitoring = new MonitoringStore();

  const socketNames = new Set<string>();
  const allEvents: RecordedEvent[] = [];

  const io: IoLike = {
    to: (roomOrSocketId: string) => ({
      emit: (event, ...args) => {
        allEvents.push({
          kind: socketNames.has(roomOrSocketId) ? 'io' : 'room',
          event: String(event),
          payload: args[0],
        });
        return true;
      },
    }),
  };

  const connectionHandler = createSocketConnectionHandler({
    io,
    gameManager,
    matchmaking,
    onlinePresence,
    socketRateLimiter,
    ipRateLimiter,
    monitoring,
    saveGameToDb: async () => ({ ratingChange: null }),
  });

  const sockets = new Map<string, SocketHarness>();

  const ensureSocket = (name: string) => {
    const existing = sockets.get(name);
    if (existing) return existing;

    const handlers = new Map<string, (payload?: unknown) => unknown>();

    const socket = {
      id: name,
      data: { authUser: null, playerId: `player-${name}` },
      handshake: { headers: {}, address: '203.0.113.10' },
      emit(event: string, ...args: unknown[]) {
        allEvents.push({ kind: 'self', event, payload: args[0] });
        return socket;
      },
      join() {
        return undefined;
      },
      to() {
        return { emit: () => undefined };
      },
      on(event: string, handler: (payload?: unknown) => unknown) {
        handlers.set(event, handler);
        return socket;
      },
    };

    socketNames.add(name);
    connectionHandler(socket as never);

    const harness: SocketHarness = {
      trigger: (event, payload) => handlers.get(event)?.(payload),
    };
    sockets.set(name, harness);
    return harness;
  };

  let gameId: string | null = null;
  let failures = 0;

  for (let index = 0; index < scenario.steps.length; index += 1) {
    const step = scenario.steps[index];
    const eventStart = allEvents.length;

    switch (step.op) {
      case 'create': {
        const socket = ensureSocket(step.socket);
        await socket.trigger('create_game', {
          timeControl: step.timeControl ?? scenario.timeControl,
          colorPreference: step.color ?? 'white',
        });
        const created = allEvents
          .slice(eventStart)
          .find((event) => event.kind === 'self' && event.event === 'game_created');
        gameId = (created?.payload as { gameId?: string } | undefined)?.gameId ?? null;
        break;
      }
      case 'join': {
        const socket = ensureSocket(step.socket);
        await socket.trigger('join_game', { gameId });
        break;
      }
      case 'move': {
        const socket = ensureSocket(step.socket);
        await socket.trigger('make_move', { from: step.from, to: step.to });
        break;
      }
      case 'resign': {
        const socket = ensureSocket(step.socket);
        await socket.trigger('resign');
        break;
      }
      case 'disconnect': {
        const socket = ensureSocket(step.socket);
        await socket.trigger('disconnect');
        break;
      }
      case 'advance': {
        mock.timers.tick(step.ms);
        await new Promise((resolve) => setImmediate(resolve));
        break;
      }
      case 'expect': {
        const snapshot = roomSnapshot(gameManager, gameId);
        const mismatches: Record<string, { expected: unknown; actual: unknown }> = {};
        for (const key of Object.keys(step) as Array<keyof typeof step>) {
          if (key === 'op') continue;
          const actual = snapshot ? snapshot[key as keyof typeof snapshot] : undefined;
          if (actual !== step[key]) {
            mismatches[key] = { expected: step[key], actual };
          }
        }
        if (Object.keys(mismatches).length > 0) failures += 1;
        console.log(JSON.stringify({
          step: index + 1,
          op: step.op,
          passed: Object.keys(mismatches).length === 0,
          mismatches,
          room: snapshot,
        }));
        continue;
      }
    }

    const stepEvents = allEvents
      .slice(eventStart)
      .map((event) => (event.kind === 'room' ? `${event.kind}:${event.event}` : event.event));
    console.log(JSON.stringify({
      step: index + 1,
      op: step.op,
      ...(step.op === 'join' || step.op === 'create' || step.op === 'move' || step.op === 'resign' || step.op === 'disconnect'
        ? { socket: step.socket }
        : {}),
      ...(step.op === 'advance' ? { ms: step.ms } : {}),
      events: stepEvents,
      room: roomSnapshot(gameManager, gameId),
    }));
  }

  mock.timers.reset();
  return failures === 0 ? 0 : 1;
}

const scenario = loadScenario(process.argv.slice(2));
void runScenario(scenario).then((exitCode) => {
  process.exitCode = exitCode;
});
