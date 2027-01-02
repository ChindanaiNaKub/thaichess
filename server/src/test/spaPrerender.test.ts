import fs from 'fs';
import http from 'http';
import os from 'os';
import path from 'path';
import zlib from 'zlib';
import express from 'express';
import { afterEach, describe, expect, it } from 'vitest';
import { createSpaRouter } from '../routes/spa';
import { SPA_HTML_CACHE_CONTROL } from '../spaHtmlCache';

const TEMPLATE = '<!DOCTYPE html><html lang="th"><head><title>ThaiChess</title><meta name="description" content="x" /><meta name="robots" content="index, follow" /><link rel="canonical" href="https://x.test/" /><script type="module" crossorigin src="/assets/index-TESTHASH.js"></script><link rel="stylesheet" href="/assets/index-TESTHASH.css"></head><body><div id="root"></div></body></html>';

const PRERENDER_MARKUP = '<p data-cost="$& dollar pattern">real</p><article data-real-guide="true"><h1>วิธีเล่นหมากรุกไทย</h1><a href="/puzzles">โจทย์</a></article>';

function requestWithHost(port: number, requestPath: string, host: string): Promise<{ status: number; body: string; headers: http.IncomingHttpHeaders }> {
  return new Promise((resolve, reject) => {
    const req = http.get(
      { hostname: '127.0.0.1', port, path: requestPath, headers: { host } },
      (res) => {
        let body = '';
        res.setEncoding('utf8');
        res.on('data', (chunk) => {
          body += chunk;
        });
        res.on('end', () => resolve({ status: res.statusCode ?? 0, body, headers: res.headers }));
      },
    );
    req.on('error', reject);
  });
}


function requestCompressedHome(port: number, encoding: 'br' | 'gzip'): Promise<{ status: number; body: string; headers: http.IncomingHttpHeaders }> {
  return new Promise((resolve, reject) => {
    const req = http.get(
      { hostname: '127.0.0.1', port, path: '/', headers: { host: 'alpha.example', 'accept-encoding': encoding } },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
        res.on('end', () => {
          const body = Buffer.concat(chunks);
          const decoded = encoding === 'br' ? zlib.brotliDecompressSync(body) : zlib.gunzipSync(body);
          resolve({ status: res.statusCode ?? 0, body: decoded.toString('utf8'), headers: res.headers });
        });
      },
    );
    req.on('error', reject);
  });
}

describe('SPA prerendered HTML', () => {
  let server: ReturnType<express.Express['listen']> | undefined;
  let tempDir = '';

  afterEach(async () => {
    if (server) {
      await new Promise<void>((resolve, reject) => {
        server?.close((error) => (error ? reject(error) : resolve()));
      });
      server = undefined;
    }
    if (tempDir) fs.rmSync(tempDir, { recursive: true, force: true });
    tempDir = '';
  });

  async function startServer(withManifest: boolean): Promise<number> {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'thaichess-spa-prerender-'));
    fs.writeFileSync(path.join(tempDir, 'index.html'), TEMPLATE);
    if (withManifest) {
      fs.writeFileSync(
        path.join(tempDir, 'seo-prerender.json'),
        JSON.stringify({ '/how-to-play-makruk': PRERENDER_MARKUP }),
      );
    }
    const app = express();
    app.use(createSpaRouter({ clientDist: tempDir }));
    server = await new Promise((resolve) => {
      const listening = app.listen(0, '127.0.0.1', () => resolve(listening));
    });
    if (!server) throw new Error('Expected test server to listen');
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('Expected test server to listen');
    return address.port;
  }

  it('serves cached pre-rendered markup with per-request head and intact assets', async () => {
    const port = await startServer(true);
    const response = await fetch(`http://127.0.0.1:${port}/how-to-play-makruk`);
    const html = await response.text();

    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe(SPA_HTML_CACHE_CONTROL);
    expect(response.headers.get('set-cookie')).toBeNull();
    expect(html).toContain('data-real-guide="true"');
    expect(html).toContain('data-cost="$& dollar pattern"');
    expect(html).not.toContain('data-seo-snapshot="true"');
    expect(html).toContain('<title>วิธีเล่นหมากรุกไทย | กติกาหมากรุกไทยสำหรับมือใหม่ | How to Play Makruk</title>');
    expect(html).toContain(`<link rel="canonical" href="http://127.0.0.1:${port}/how-to-play-makruk" />`);
    expect(html).toContain('<html lang="th">');
    expect(html).toContain('/assets/index-TESTHASH.js');
    expect(html).toContain('/assets/index-TESTHASH.css');
  });

  it('renders canonical URLs per request host while reusing cached template and markup', async () => {
    const port = await startServer(true);

    const first = await requestWithHost(port, '/how-to-play-makruk', 'alpha.example');
    const second = await requestWithHost(port, '/how-to-play-makruk', 'beta.example');

    expect(first.status).toBe(200);
    expect(first.body).toContain('<link rel="canonical" href="http://alpha.example/how-to-play-makruk" />');
    expect(second.body).toContain('<link rel="canonical" href="http://beta.example/how-to-play-makruk" />');
    expect(second.body).toContain('data-real-guide="true"');
  });


  it('serves the Thai home snapshot with cached HTML keyed by host canonical', async () => {
    const port = await startServer(true);

    const first = await requestWithHost(port, '/', 'alpha.example');
    const second = await requestWithHost(port, '/', 'beta.example');

    expect(first.status).toBe(200);
    expect(first.body).toContain('<html lang="th">');
    expect(first.body).toContain('data-seo-snapshot="true"');
    expect(first.body).toContain('หมากรุกไทยหรือ Makruk');
    expect(first.body).toContain('<link rel="canonical" href="http://alpha.example/" />');
    expect(second.body).toContain('<link rel="canonical" href="http://beta.example/" />');
    expect(String(first.headers.vary)).toContain('Accept-Encoding');
  });


  it('compresses the cached home HTML for brotli and gzip clients', async () => {
    const port = await startServer(true);

    const br = await requestCompressedHome(port, 'br');
    expect(br.status).toBe(200);
    expect(br.headers['content-encoding']).toBe('br');
    expect(br.headers['content-type']).toContain('text/html');
    expect(br.body).toContain('data-seo-snapshot="true"');

    const gzip = await requestCompressedHome(port, 'gzip');
    expect(gzip.headers['content-encoding']).toBe('gzip');
    expect(gzip.body).toContain('<link rel="canonical" href="http://alpha.example/" />');
  });

  it('keeps unknown routes as 404 and noindex pages without snapshots', async () => {
    const port = await startServer(true);

    const missing = await fetch(`http://127.0.0.1:${port}/nonexistent-page-xyz`);
    const missingHtml = await missing.text();
    expect(missing.status).toBe(404);
    expect(missingHtml).toContain('noindex');
    expect(missingHtml).not.toContain('data-real-guide="true"');

    const login = await fetch(`http://127.0.0.1:${port}/login`);
    const loginHtml = await login.text();
    expect(login.status).toBe(200);
    expect(loginHtml).toContain('<meta name="robots" content="noindex, nofollow" />');
    expect(loginHtml).toContain('<div id="root"></div>');
  });

  it('falls back to the curated snapshot for routes without pre-rendered markup', async () => {
    const port = await startServer(true);
    const response = await fetch(`http://127.0.0.1:${port}/about`);
    const html = await response.text();

    expect(response.status).toBe(200);
    expect(html).toContain('data-seo-snapshot="true"');
    expect(html).not.toContain('data-real-guide="true"');
  });

  it('serves the snapshot normally when no prerender manifest exists', async () => {
    const port = await startServer(false);
    const response = await fetch(`http://127.0.0.1:${port}/about`);
    const html = await response.text();

    expect(response.status).toBe(200);
    expect(html).toContain('data-seo-snapshot="true"');
  });
});
