import express from 'express';
import { createServer } from 'node:http';
import { Server as SocketIOServer } from 'socket.io';
import { toNodeHandler } from 'srvx/node';
import { state, instanceToken, bumpMoves } from './mockBackend/store.mjs';

const DEV = process.env.NODE_ENV !== 'production';
const PORT = Number(process.env.PORT || 3222);
const HOST = process.env.HOST || '127.0.0.1';

const app = express();
app.disable('x-powered-by');
const httpServer = createServer(app);

const io = new SocketIOServer(httpServer, { path: '/socket.io' });
io.on('connection', (socket) => {
  socket.emit('lobby_tick', { onlineGames: 18 + state.movesBroadcast, from: 'express-socket-io' });
});

// Scope Express body parsing to /api (markrukthai mounts express.json globally at
// server/src/index.ts:87 which breaks Start serverFn POST bodies with
// "Body is unusable: Body has already been read").
app.use('/api', express.json({ limit: '32kb' }));

// Same security headers including COOP/COEP as server/src/index.ts:108,220-221.
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Cross-Origin-Embedder-Policy', 'require-corp');
  next();
});

// Existing Express route aliases stay outside Start (301 like legacyRedirects.ts).
app.get('/legacy-db', (_req, res) => {
  res.redirect(301, '/database');
});

// Existing Express API stays on Express, not Start server functions.
app.get('/api/store-check', (_req, res) => {
  res.json({ instanceToken, movesBroadcast: state.movesBroadcast, via: 'express' });
});
app.post('/api/broadcast-move', (_req, res) => {
  const movesBroadcast = bumpMoves();
  io.emit('move_broadcast', { movesBroadcast });
  res.json({ instanceToken, movesBroadcast, via: 'express-post' });
});

if (DEV) {
  const { createServer: createViteServer } = await import('vite');
  const vite = await createViteServer({
    server: { middlewareMode: true, hmr: { port: PORT + 1 } },
  });
  app.use(vite.middlewares);
  app.use(async (req, res, next) => {
    try {
      const { default: serverEntry } = await vite.ssrLoadModule('./src/server.ts');
      const handler = toNodeHandler(serverEntry.fetch);
      await handler(req, res);
    } catch (error) {
      if (error instanceof Error) vite.ssrFixStacktrace(error);
      next(error);
    }
  });
} else {
  const { default: serverEntry } = await import('./dist/server/server.js');
  app.use(express.static('dist/client', { index: false }));
  app.use(async (req, res, next) => {
    try {
      const handler = toNodeHandler(serverEntry.fetch);
      await handler(req, res);
    } catch (error) {
      next(error);
    }
  });
}

httpServer.listen(PORT, HOST, () => {
  console.log(`Spike server listening on http://${HOST}:${PORT} (${DEV ? 'dev' : 'prod'})`);
});

process.on('SIGTERM', () => {
  io.close();
  httpServer.close(() => process.exit(0));
});
