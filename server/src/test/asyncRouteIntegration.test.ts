import express from 'express';
import { afterEach, describe, expect, it } from 'vitest';
import { asyncRoute } from '../routes/asyncRoute';

let server: ReturnType<express.Express['listen']> | null = null;

afterEach(async () => {
  if (!server) return;
  await new Promise<void>((resolve, reject) => {
    server!.close((error) => (error ? reject(error) : resolve()));
  });
  server = null;
});

async function startApp(app: express.Express): Promise<string> {
  await new Promise<void>((resolve) => {
    server = app.listen(0, '127.0.0.1', () => resolve());
  });
  const address = server?.address();
  if (!address || typeof address === 'string') throw new Error('Expected a port');
  return `http://127.0.0.1:${address.port}`;
}

describe('asyncRoute integration', () => {
  it('routes rejected async handlers to the Express error middleware', async () => {
    const app = express();
    app.get('/boom', asyncRoute(async () => {
      throw new Error('kaboom');
    }));
    app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
      res.status(500).json({ error: err.message });
    });

    const baseUrl = await startApp(app);
    const response = await fetch(`${baseUrl}/boom`);
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: 'kaboom' });
  });

  it('returns handler responses normally', async () => {
    const app = express();
    app.get('/ok', asyncRoute(async (_req, res) => {
      res.json({ ok: true });
    }));

    const baseUrl = await startApp(app);
    const response = await fetch(`${baseUrl}/ok`);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
  });
});
