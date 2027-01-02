import fs from 'fs';
import path from 'path';
import type express from 'express';

const COMPRESSIBLE_EXTENSION = /\.(?:js|css|json|svg|html)$/i;

interface EncodingCandidate {
  suffix: string;
  encoding: string;
}

const ENCODING_CANDIDATES: readonly EncodingCandidate[] = [
  { suffix: '.br', encoding: 'br' },
  { suffix: '.gz', encoding: 'gzip' },
];

function acceptedEncoding(header: string | undefined, token: string): number {
  if (!header) return 0;
  for (const part of header.split(',')) {
    const [name, ...params] = part.trim().split(';');
    if (name?.trim().toLowerCase() !== token) continue;
    for (const param of params) {
      const [key, value] = param.trim().split('=');
      if (key?.trim().toLowerCase() === 'q') {
        const quality = Number.parseFloat(value ?? '');
        return Number.isFinite(quality) ? quality : 0;
      }
    }
    return 1;
  }
  return 0;
}

export function pickPrecompressedEncoding(header: string | undefined): EncodingCandidate | null {
  for (const candidate of ENCODING_CANDIDATES) {
    if (acceptedEncoding(header, candidate.encoding) > 0) return candidate;
  }
  return null;
}

export function createPrecompressedAssetMiddleware(assetDist: string): express.RequestHandler {
  const root = path.resolve(assetDist);

  return (req, res, next) => {
    res.vary('Accept-Encoding');
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      next();
      return;
    }

    const candidate = pickPrecompressedEncoding(req.headers['accept-encoding']);
    if (!candidate) {
      next();
      return;
    }

    let decoded: string;
    try {
      decoded = decodeURIComponent(req.path);
    } catch {
      next();
      return;
    }

    if (!COMPRESSIBLE_EXTENSION.test(decoded)) {
      next();
      return;
    }

    const relative = decoded.replace(/^\/+/, '');
    const target = path.resolve(root, relative);
    if (!target.startsWith(root + path.sep)) {
      next();
      return;
    }

    const compressedPath = `${target}${candidate.suffix}`;
    fs.stat(compressedPath, (error, stat) => {
      if (error || !stat.isFile()) {
        next();
        return;
      }

      res.type(path.extname(target));
      res.setHeader('Content-Encoding', candidate.encoding);
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      res.sendFile(compressedPath, (sendError) => {
        if (sendError && !res.headersSent) next(sendError);
      });
    });
  };
}
