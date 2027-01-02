import fs from 'fs';
import http from 'http';
import os from 'os';
import path from 'path';
import zlib from 'zlib';
import express from 'express';
import { afterEach, describe, expect, it } from 'vitest';
import { createPrecompressedAssetMiddleware, pickPrecompressedEncoding } from '../precompressedAssets';

function requestAsset(port: number, requestPath: string, acceptEncoding?: string): Promise<{ status: number; body: Buffer; headers: http.IncomingHttpHeaders }> {
  return new Promise((resolve, reject) => {
    const req = http.get(
      {
        hostname: '127.0.0.1',
        port,
        path: requestPath,
        headers: acceptEncoding ? { 'accept-encoding': acceptEncoding } : {},
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
        res.on('end', () => resolve({
          status: res.statusCode ?? 0,
          body: Buffer.concat(chunks),
          headers: res.headers,
        }));
      },
    );
    req.on('error', reject);
  });
}

describe('pickPrecompressedEncoding', () => {
  it('prefers brotli when accepted and respects q=0', () => {
    expect(pickPrecompressedEncoding('gzip, deflate, br')?.encoding).toBe('br');
    expect(pickPrecompressedEncoding('gzip, br;q=0')?.encoding).toBe('gzip');
    expect(pickPrecompressedEncoding('identity')?.encoding).toBeUndefined();
  });
});

describe('precompressed asset middleware', () => {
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

  async function startServer(): Promise<number> {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'thaichess-assets-'));
    const source = Buffer.from('console.log("hello");'.repeat(50));
    fs.writeFileSync(path.join(tempDir, 'entry-abc.js'), source);
    fs.writeFileSync(path.join(tempDir, 'entry-abc.js.br'), zlib.brotliCompressSync(source));
    fs.writeFileSync(path.join(tempDir, 'entry-abc.js.gz'), zlib.gzipSync(source));

    const app = express();
    app.use('/assets', createPrecompressedAssetMiddleware(tempDir));
    app.use('/assets', express.static(tempDir, { immutable: true, maxAge: '1y', fallthrough: false }));
    server = await new Promise((resolve) => {
      const listening = app.listen(0, '127.0.0.1', () => resolve(listening));
    });
    if (!server) throw new Error('Expected test server to listen');
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('Expected test server to listen');
    return address.port;
  }

  it('serves brotli bytes with the original asset content type and immutable cache', async () => {
    const port = await startServer();
    const response = await requestAsset(port, '/assets/entry-abc.js', 'gzip, br');

    expect(response.status).toBe(200);
    expect(response.headers['content-encoding']).toBe('br');
    expect(response.headers['content-type']).toContain('javascript');
    expect(response.headers['cache-control']).toContain('immutable');
    expect(response.headers.vary).toContain('Accept-Encoding');
    expect(zlib.brotliDecompressSync(response.body).toString()).toContain('console.log');
  });

  it('falls back to gzip and then uncompressed when no compressed variant is accepted', async () => {
    const port = await startServer();
    const gzipResponse = await requestAsset(port, '/assets/entry-abc.js', 'gzip');
    expect(gzipResponse.headers['content-encoding']).toBe('gzip');
    expect(zlib.gunzipSync(gzipResponse.body).toString()).toContain('console.log');

    const plain = await requestAsset(port, '/assets/entry-abc.js');
    expect(plain.headers['content-encoding']).toBeUndefined();
    expect(plain.body.toString()).toContain('console.log');
  });

  it('does not escape the asset directory', async () => {
    const port = await startServer();
    const response = await requestAsset(port, '/assets/..%2f..%2fetc%2fpasswd', 'br');
    expect(response.status).toBeGreaterThanOrEqual(400);
  });
});
