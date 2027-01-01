import fs from 'fs';
import os from 'os';
import path from 'path';
import express from 'express';
import { afterEach, describe, expect, it } from 'vitest';
import { createSpaRouter } from '../routes/spa';
import { SPA_HTML_CACHE_CONTROL } from '../spaHtmlCache';

describe('SPA HTML cache headers', () => {
  let server: ReturnType<express.Express['listen']> | undefined;
  let tempDir = '';

  afterEach(async () => {
    if (server) {
      await new Promise<void>((resolve, reject) => {
        server?.close((error) => (error ? reject(error) : resolve()));
      });
    }
    if (tempDir) fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('serves a user-agnostic public shell with a short shared cache', async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'thaichess-spa-'));
    fs.writeFileSync(path.join(tempDir, 'index.html'), '<!DOCTYPE html><html><head><title>ThaiChess</title></head><body><div id="root"></div></body></html>');

    const app = express();
    app.use(createSpaRouter({ clientDist: tempDir }));
    server = await new Promise((resolve) => {
      const listening = app.listen(0, '127.0.0.1', () => resolve(listening));
    });
    if (!server) throw new Error('Expected test server to listen');
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('Expected test server to listen');

    const response = await fetch(`http://127.0.0.1:${address.port}/`);
    const html = await response.text();

    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe(SPA_HTML_CACHE_CONTROL);
    expect(response.headers.get('set-cookie')).toBeNull();
    expect(html).not.toMatch(/csrf/i);
    expect(html).toContain('id="root"');
  });

  it('returns 404 for a missing puzzle id instead of a duplicate-title shell', async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'thaichess-spa-'));
    fs.writeFileSync(path.join(tempDir, 'index.html'), '<!DOCTYPE html><html><head><title>ThaiChess</title></head><body><div id="root"></div></body></html>');

    const app = express();
    app.use(createSpaRouter({ clientDist: tempDir }));
    server = await new Promise((resolve) => {
      const listening = app.listen(0, '127.0.0.1', () => resolve(listening));
    });
    if (!server) throw new Error('Expected test server to listen');
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('Expected test server to listen');

    const response = await fetch(`http://127.0.0.1:${address.port}/puzzle/999999`);
    const html = await response.text();

    expect(response.status).toBe(404);
    expect(html).toContain('<title>Puzzle 999999 | ThaiChess</title>');
    expect(html).not.toContain('Puzzle 999999 | ThaiChess Puzzle 999999');
  });
});
