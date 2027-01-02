import './env';
import './instrument';
import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors, { type CorsOptions } from 'cors';
import path from 'path';
import rateLimit from 'express-rate-limit';
import { randomUUID } from 'crypto';
import { GameManager } from './gameManager';
import { MatchmakingQueue } from './matchmaking';
import {
  OnlinePresence,
  buildLobbyStatus,
  LOBBY_STATUS_BROADCAST_INTERVAL_MS,
} from './presence';
import {
  initDatabase,
  saveCompletedGame,
  runAllCleanupJobs,
} from './database';
import { ServerToClientEvents, ClientToServerEvents, GameRoom } from '../../shared/types';
import { logError, logInfo, logWarn } from './logger';
import { MonitoringStore } from './monitoring';
import { getAllowedCorsOrigins, isAllowedCorsOrigin, requireTrustedWriteOrigin, SocketRateLimiter } from './security';
import { getAuthenticatedUserFromCookieHeader, normalizeGuestPlayerId, verifyGuestCredentials } from './auth';
import { createSocketConnectionHandler, emitGameOverToParticipants, tryMatchmakeQueue, type AuthenticatedSocketData } from './socketHandlers';
import { warmUpReviewEngine } from './engineGateway';
import { getCanonicalRedirectUrl } from './urlCanonicalization';
import { getLegacyRedirectPath } from './legacyRedirects';
import { createAnalysisRouter } from './routes/analysis';
import { createAuthRouter } from './routes/auth';
import { createAwardsRouter } from './routes/awards';
import { createClientTelemetryRouter } from './routes/clientTelemetry';
import { createCoordinateTrainingRouter } from './routes/coordinateTraining';
import { createDailyHabitsRouter } from './routes/dailyHabits';
import { createFairPlayRouter } from './routes/fairPlay';
import { createFeedbackRouter } from './routes/feedback';
import { createFriendStreaksRouter } from './routes/friendStreaks';
import { createGamesRouter } from './routes/games';
import { createLeaderboardRouter } from './routes/leaderboard';
import { createPlayersRouter } from './routes/players';
import { createPuzzlesRouter } from './routes/puzzles';
import { createSeoRouter } from './routes/seo';
import { createSpaRouter } from './routes/spa';
import { createStudiesRouter } from './routes/studies';
import { startStreakReminderJob } from './streakReminderJob';
import { findWorkspaceRoot } from './workspaceRoot';
import { SPA_HTML_CACHE_CONTROL } from './spaHtmlCache';
import { createPrecompressedAssetMiddleware } from './precompressedAssets';

const app = express();
app.disable('x-powered-by');
const httpServer = createServer(app);
const moduleInitUptimeMs = Math.round(process.uptime() * 1000);
const allowedCorsOrigins = getAllowedCorsOrigins(process.env);

const corsOptions: CorsOptions = {
  origin(origin, callback) {
    if (isAllowedCorsOrigin(origin, allowedCorsOrigins)) {
      callback(null, true);
      return;
    }

    callback(new Error('Origin not allowed by CORS'));
  },
};

const io = new Server<ClientToServerEvents, ServerToClientEvents, Record<string, never>, AuthenticatedSocketData>(httpServer, {
  cors: {
    origin: allowedCorsOrigins,
    methods: ['GET', 'POST'],
  },
  pingTimeout: 20000,
  pingInterval: 10000,
  maxHttpBufferSize: 1e5,
});

app.use(cors(corsOptions));
// Larger route-scoped parser for verified review payloads; must precede 32kb default parser.
app.use('/api/analysis/game/cache', (req, res, next) => {
  if (req.path === '/') {
    express.json({ limit: '256kb' })(req, res, next);
    return;
  }
  next();
});
app.use(express.json({ limit: '32kb' }));

const CORRELATION_ID_PATTERN = /^[A-Za-z0-9._-]{1,128}$/;

// Correlation ID middleware for request tracing
app.use((req, res, next) => {
  const incoming = req.headers['x-correlation-id'];
  const correlationId = typeof incoming === 'string' && CORRELATION_ID_PATTERN.test(incoming)
    ? incoming
    : randomUUID();
  req.headers['x-correlation-id'] = correlationId;
  res.setHeader('x-correlation-id', correlationId);
  next();
});

// Baseline security headers for every response.
app.use((_, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  next();
});

const requireTrustedWriteOriginMiddleware = requireTrustedWriteOrigin(allowedCorsOrigins);

// Trust proxy for rate limiting behind reverse proxy (Fly.io, nginx, etc.)
app.set('trust proxy', 1);

// URL Canonicalization Redirects (SEO - fix Google Search Console issues)
// Redirects: legacy paths (/play, /learn, /course...), www → non-www, HTTP → HTTPS, trailing slash normalization
app.use((req, res, next) => {
  const legacyPath = getLegacyRedirectPath(req.path);
  if (legacyPath) {
    const searchIndex = req.originalUrl.indexOf('?');
    res.redirect(301, `${legacyPath}${searchIndex >= 0 ? req.originalUrl.slice(searchIndex) : ''}`);
    return;
  }

  const redirectUrl = getCanonicalRedirectUrl({
    host: req.get('host') || '',
    protocol: req.protocol,
    originalUrl: req.originalUrl,
  });

  if (redirectUrl) {
    res.redirect(301, redirectUrl);
    return;
  }

  next();
});

// Rate limiting for API endpoints
const apiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later.' },
  skip: (req) => req.path === '/auth/guest',
});
app.use('/api/', apiLimiter);

// Every fresh browser needs its own guest credentials before it can open a
// socket, so a shared IP (office, campus, carrier NAT) legitimately mints many
// of them per minute and must not share the general API budget.
const guestCredentialLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many guest sessions, please try again later.' },
});
app.use('/api/auth/guest', guestCredentialLimiter);

const analysisLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many analysis requests. Please try again later.' },
});

const gameReviewLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 6,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Game review limit reached. Please try again later.' },
});

const positionAnalysisLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many position analysis requests. Please slow down.' },
});

const botMoveLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 8,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many bot move requests. Please slow down.' },
});

const gameManager = new GameManager();
const matchmaking = new MatchmakingQueue();
const onlinePresence = new OnlinePresence();
const socketRateLimiter = new SocketRateLimiter();
const ipRateLimiter = new SocketRateLimiter();
const monitoring = new MonitoringStore();
let startupState: 'starting' | 'ready' | 'error' = 'starting';
let startupError: string | null = null;

// Request logging (lightweight)
app.use((req, _res, next) => {
  if (req.path.startsWith('/api/') && !req.path.includes('/health')) {
    monitoring.increment('apiRequests');
    logInfo('api_request', { method: req.method, path: req.path, ip: req.ip });
  }
  next();
});

// Serve static files in production from the repo root regardless of tsx vs compiled output.
const workspaceRoot = findWorkspaceRoot(process.cwd());
const clientDist = path.join(workspaceRoot, 'client', 'dist');
const assetDist = path.join(clientDist, 'assets');

app.use((_, res, next) => {
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Cross-Origin-Embedder-Policy', 'require-corp');
  next();
});

app.use('/assets', createPrecompressedAssetMiddleware(assetDist));
app.use('/assets', express.static(assetDist, {
  immutable: true,
  maxAge: '1y',
  fallthrough: false,
}));

app.use(createSeoRouter());

app.use(express.static(clientDist, {
  index: false,
  setHeaders: (res, filePath) => {
    if (filePath.endsWith('index.html')) {
      res.setHeader('Cache-Control', SPA_HTML_CACHE_CONTROL);
      return;
    }

    const normalizedPath = filePath.replace(/\\/g, '/');
    if (normalizedPath.endsWith('/sw.js')) {
      res.setHeader('Cache-Control', 'no-cache');
      return;
    }
    if (normalizedPath.includes('/fonts/') && normalizedPath.endsWith('.woff2')) {
      // Font files live under stable public names, not content hashes, so skip
      // `immutable` and keep a long cache that can still revalidate.
      res.setHeader('Cache-Control', 'public, max-age=31536000');
      return;
    }

    if (normalizedPath.endsWith('/theme-boot.js')) {
      res.setHeader('Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800');
      return;
    }

    if (/\.(?:svg|png|jpg|jpeg|gif|webp|ico|json|js|wasm)$/.test(filePath)) {
      if (normalizedPath.includes('/engines/')) {
        if (normalizedPath.endsWith('.wasm')) {
          // The WASM URL is requested with ?v=<package version>, so the bytes at
          // a given URL never change and can be cached indefinitely.
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        } else {
          res.setHeader('Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800');
        }
        return;
      }

      res.setHeader('Cache-Control', 'public, max-age=3600');
    }
  },
}));

const cleanupIntervals: NodeJS.Timeout[] = [];
cleanupIntervals.push(setInterval(() => {
  gameManager.cleanupOldGames({
    onDisconnectedExpired: (room) => {
      monitoring.recordEvent('game.reconnectFailure', 'game_reconnect_failure', {
        gameId: room.id,
        reason: 'disconnect_ttl_expired',
        rated: room.rated,
      });

      if (!room.whitePlayerId && !room.blackPlayerId) return;

      monitoring.increment('gamesFinished');
      void saveGameToDb(room, 'timeout')
        .then(({ ratingChange }) => {
          emitGameOverToParticipants(io, gameManager, room, 'timeout', ratingChange);
        })
        .catch((error) => {
          logError('expired_game_persistence_failed', error, { gameId: room.id });
        });
    },
    onRoomDeleted: (room) => {
      if (room.status !== 'waiting') return;
      for (const socketId of [room.white, room.black, ...room.spectators]) {
        if (socketId) io.to(socketId).emit('error', { message: 'Game not found' });
      }
    },
  });
}, 1800000));
// Cleanup stale matchmaking entries every minute
cleanupIntervals.push(setInterval(() => {
  const dropped = matchmaking.cleanupStale();
  if (dropped.length === 0) return;
  for (const entry of dropped) {
    logInfo('matchmaking_stale_dropped', { socketId: entry.socketId, playerId: entry.playerId });
    io.to(entry.socketId).emit('matchmaking_cancelled');
  }
  for (const entry of matchmaking.getEntries()) {
    io.to(entry.socketId).emit('queue_status', {
      playersInQueue: matchmaking.getQueueSize(),
    });
  }
}, 60000));
// Broadcast lobby presence only when the snapshot actually changed.
let lastLobbyStatusSignature = '';
cleanupIntervals.push(setInterval(() => {
  const status = buildLobbyStatus(onlinePresence, matchmaking);
  const signature = JSON.stringify(status);
  if (signature === lastLobbyStatusSignature) return;
  lastLobbyStatusSignature = signature;
  io.emit('lobby_status', status);
}, LOBBY_STATUS_BROADCAST_INTERVAL_MS));
// Cleanup rate limiter buckets every minute
cleanupIntervals.push(setInterval(() => {
  socketRateLimiter.cleanup();
  ipRateLimiter.cleanup();
}, 60000));
// Cleanup expired database records every hour
cleanupIntervals.push(setInterval(() => runAllCleanupJobs(), 3600000));

let inFlightGameSaves = 0;

async function saveGameToDb(room: GameRoom, reason: string) {
  inFlightGameSaves += 1;
  try {
    const winner = room.gameState.winner;
    const result = await saveCompletedGame({
    id: room.id,
    result: winner || 'draw',
    resultReason: reason,
    whiteName: room.whitePlayerName,
    blackName: room.blackPlayerName,
    whiteUserId: room.whiteUserId,
    blackUserId: room.blackUserId,
    rated: room.rated,
    gameMode: room.gameMode,
    rulesProfile: room.gameState.rulesProfile,
    gameType: room.gameMode === 'bot' ? 'bot' : 'human',
    timeControl: room.timeControl,
    moves: room.gameState.moveHistory,
      finalBoard: room.gameState.board,
      moveCount: room.gameState.moveCount,
    });

    if (room.rated) {
      for (let i = 0; i < result.busyRetries; i += 1) {
        monitoring.recordEvent('game.ratedSaveRetry', 'rated_game_save_retry', {
          gameId: room.id,
          retryIndex: i + 1,
        });
      }
      if (result.persistence === 'duplicate') {
        monitoring.recordEvent('game.ratedDuplicate', 'rated_game_duplicate', {
          gameId: room.id,
        });
      }
    }

    return { ratingChange: result.ratingChange };
  } finally {
    inFlightGameSaves -= 1;
  }
}

io.use(async (socket, next) => {
  try {
    const authUser = await getAuthenticatedUserFromCookieHeader(socket.handshake.headers.cookie);
    const claimedGuestPlayerId = normalizeGuestPlayerId(socket.handshake.auth?.guestPlayerId);
    const guestPlayerId = claimedGuestPlayerId && verifyGuestCredentials(claimedGuestPlayerId, socket.handshake.auth?.guestToken)
      ? claimedGuestPlayerId
      : null;

    if (claimedGuestPlayerId && !guestPlayerId) {
      monitoring.increment('socket.guestIdentityRejected');
      logWarn('guest_identity_rejected', { socketId: socket.id });
    }

    if (!authUser && !guestPlayerId) {
      next(new Error('Guest credentials required.'));
      return;
    }

    socket.data.authUser = authUser;
    socket.data.playerId = authUser?.id ?? guestPlayerId!;
    next();
  } catch (error) {
    logError('socket_auth_failed', error, { socketId: socket.id });
    next(error instanceof Error ? error : new Error('Socket authentication failed.'));
  }
});

// Global Socket.IO error handler
io.on('connect_error', (error) => {
  logError('socket_connect_error', error);
});

const socketHandlerDeps = {
  io,
  gameManager,
  matchmaking,
  onlinePresence,
  socketRateLimiter,
  ipRateLimiter,
  monitoring,
  saveGameToDb,
};

io.on('connection', createSocketConnectionHandler(socketHandlerDeps));

// Waiting players only got matched when somebody else joined, so a widened
// clock window never fired on its own. Tick the queue so two people waiting on
// different clocks still find each other before the bot fallback.
cleanupIntervals.push(setInterval(() => {
  try {
    tryMatchmakeQueue(socketHandlerDeps);
  } catch (error) {
    logError('matchmaking_tick_failed', error);
  }
}, 2000));

// --- REST API (domain routers) ---
app.use(createGamesRouter({ gameManager, requireTrustedWriteOriginMiddleware }));
app.use(createAnalysisRouter({
  gameManager,
  analysisLimiter,
  gameReviewLimiter,
  positionAnalysisLimiter,
  botMoveLimiter,
  requireTrustedWriteOriginMiddleware,
}));
app.use(createLeaderboardRouter({
  monitoring,
  getStartupState: () => startupState,
  getStartupError: () => startupError,
  gameManager,
  getActiveSocketCount: () => io.engine.clientsCount,
}));
app.use(createPlayersRouter());
app.use(createAuthRouter({ requireTrustedWriteOriginMiddleware }));
app.use(createFairPlayRouter({ gameManager, requireTrustedWriteOriginMiddleware }));
app.use(createPuzzlesRouter({ requireTrustedWriteOriginMiddleware }));
app.use(createDailyHabitsRouter({ requireTrustedWriteOriginMiddleware }));
app.use(createCoordinateTrainingRouter({ requireTrustedWriteOriginMiddleware }));
app.use(createAwardsRouter());
app.use(createFriendStreaksRouter({ requireTrustedWriteOriginMiddleware }));
app.use(createClientTelemetryRouter({ monitoring }));
app.use(createFeedbackRouter({ requireTrustedWriteOriginMiddleware }));
app.use(createStudiesRouter({ requireTrustedWriteOriginMiddleware }));

// SPA fallback (must be last before error handler)
app.use(createSpaRouter({ clientDist, gameManager }));

// Global error handler for Express (must be after all routes)
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  const correlationId = req.headers['x-correlation-id'] as string;
  logError('express_unhandled_error', err, { correlationId, path: req.path, method: req.method });

  if (res.headersSent) {
    next(err);
    return;
  }

  // Don't leak error details in production
  const isDevelopment = process.env.NODE_ENV === 'development';
  res.status(500).json({
    error: isDevelopment ? err.message : 'Internal server error',
    correlationId,
  });
});

const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST?.trim() || undefined;
const normalizedPort = Number(PORT);

function getProcessUptimeMs() {
  return Math.round(process.uptime() * 1000);
}

logInfo('server_bootstrap_ready', {
  environment: process.env.NODE_ENV || 'development',
  moduleInitUptimeMs,
});

process.on('uncaughtException', (error) => {
  monitoring.increment('uncaughtExceptions');
  logError('uncaught_exception', error);
});

process.on('unhandledRejection', (reason) => {
  monitoring.increment('unhandledRejections');
  logError('unhandled_rejection', reason);
});

const SHUTDOWN_GRACE_MS = 10_000;
let isShuttingDown = false;

function waitForInFlightGameSaves(): Promise<void> {
  if (inFlightGameSaves === 0) return Promise.resolve();
  return new Promise((resolve) => {
    const startedAt = Date.now();
    const poll = setInterval(() => {
      if (inFlightGameSaves === 0 || Date.now() - startedAt >= SHUTDOWN_GRACE_MS) {
        clearInterval(poll);
        resolve();
      }
    }, 100);
  });
}

async function shutdown(signal: NodeJS.Signals) {
  if (isShuttingDown) return;
  isShuttingDown = true;

  logInfo('server_shutdown_started', {
    signal,
    inFlightGameSaves,
    uptimeMs: getProcessUptimeMs(),
  });

  // Stop accepting new work first so the platform stops routing traffic here.
  cleanupIntervals.forEach((interval) => clearInterval(interval));
  if (httpServer.listening) {
    httpServer.close();
  }
  io.disconnectSockets(true);

  // Let in-flight game saves (rated transactions, position batches) complete
  // instead of killing them mid-write on deploy.
  await waitForInFlightGameSaves();

  logInfo('server_shutdown_complete', {
    signal,
    uptimeMs: getProcessUptimeMs(),
  });
  process.exit(0);
}

process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT', () => void shutdown('SIGINT'));

async function startServer() {
  const databaseInitStartedAt = Date.now();
  logInfo('server_bootstrap_start', {
    port: normalizedPort,
    host: HOST || '0.0.0.0',
    environment: process.env.NODE_ENV || 'development',
    uptimeMs: getProcessUptimeMs(),
    moduleInitUptimeMs,
  });

  const onStarted = () => {
    logInfo('server_started', {
      port: normalizedPort,
      host: HOST || '0.0.0.0',
      environment: process.env.NODE_ENV || 'development',
      uptimeMs: getProcessUptimeMs(),
      moduleInitUptimeMs,
    });
  };

  if (HOST) {
    httpServer.listen(normalizedPort, HOST, onStarted);
  } else {
    httpServer.listen(normalizedPort, onStarted);
  }

  try {
    logInfo('database_initializing', {
      port: normalizedPort,
      host: HOST || '0.0.0.0',
      environment: process.env.NODE_ENV || 'development',
      uptimeMs: getProcessUptimeMs(),
    });
    await initDatabase();
    startupState = 'ready';
    startupError = null;
    void warmUpReviewEngine();
    startStreakReminderJob();
    logInfo('server_ready', {
      port: normalizedPort,
      host: HOST || '0.0.0.0',
      environment: process.env.NODE_ENV || 'development',
      uptimeMs: getProcessUptimeMs(),
      databaseInitDurationMs: Date.now() - databaseInitStartedAt,
      moduleInitUptimeMs,
    });
  } catch (error) {
    startupState = 'error';
    startupError = error instanceof Error ? error.message : String(error);
    throw error;
  }
}

void startServer().catch((error) => {
  logError('server_start_failed', error, {
    port: normalizedPort,
    host: HOST || '0.0.0.0',
    environment: process.env.NODE_ENV || 'development',
  });
  process.exit(1);
});
