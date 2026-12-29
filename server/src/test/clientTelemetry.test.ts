import express from 'express';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createClientTelemetryRouter } from '../routes/clientTelemetry';
import { MonitoringStore } from '../monitoring';

let server: ReturnType<express.Express['listen']> | null = null;
let baseUrl = '';

async function startApp(app: express.Express): Promise<void> {
  await new Promise<void>((resolve) => {
    server = app.listen(0, '127.0.0.1', () => resolve());
  });
  const address = server?.address();
  if (!address || typeof address === 'string') throw new Error('Expected a port');
  baseUrl = `http://127.0.0.1:${address.port}`;
}

beforeEach(async () => {
  const app = express();
  app.use(express.json({ limit: '32kb' }));
  app.use(createClientTelemetryRouter({ monitoring: new MonitoringStore() }));
  await startApp(app);
});

afterEach(async () => {
  if (!server) return;
  await new Promise<void>((resolve, reject) => {
    server!.close((error) => (error ? reject(error) : resolve()));
  });
  server = null;
});

describe('client telemetry routes', () => {
  it('accepts valid client error reports', async () => {
    const response = await fetch(`${baseUrl}/api/client-errors`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Something failed' }),
    });
    expect(response.status).toBe(204);
  });

  it('rejects malformed client error reports', async () => {
    const response = await fetch(`${baseUrl}/api/client-errors`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: '' }),
    });
    expect(response.status).toBe(400);
  });

  it('accepts and validates client debug batches', async () => {
    const ok = await fetch(`${baseUrl}/api/client-debug`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entries: [{ event: 'lcp', ts: Date.now(), path: '/', detail: { value: 1 } }] }),
    });
    expect(ok.status).toBe(204);

    const bad = await fetch(`${baseUrl}/api/client-debug`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entries: 'nope' }),
    });
    expect(bad.status).toBe(400);
  });
});
