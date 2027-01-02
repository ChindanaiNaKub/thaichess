import { Router } from 'express';
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { shouldServeSpaShell } from '../spa';
import { isKnownAppPath } from '../appRoutes';
import { renderSeoHtml } from '../seoHtml';
import { logWarn } from '../logger';
import { getGame, getPublicPlayer, getStudyDetails } from '../database';
import type { SeoStudyData } from '../../../shared/seo';
import { seoPuzzleSource } from '../../../shared/seoPuzzleSource';
import type { GameManager } from '../gameManager';
import { getSiteUrl } from './siteUrl';
import { SPA_HTML_CACHE_CONTROL } from '../spaHtmlCache';
import { pickPrecompressedEncoding } from '../precompressedAssets';

export interface SpaRouterDeps {
  clientDist: string;
  gameManager?: GameManager;
}

async function entityExists(pathname: string, gameManager?: GameManager): Promise<boolean | null> {
  if (
    !pathname.startsWith('/puzzle/')
    && !pathname.startsWith('/game/')
    && !pathname.startsWith('/player/')
    && !pathname.startsWith('/study/')
  ) {
    return null;
  }

  const puzzleMatch = pathname.match(/^\/puzzle\/([^/]+)$/);
  if (puzzleMatch) {
    if (!/^\d+$/.test(puzzleMatch[1])) return false;
    return Boolean(seoPuzzleSource.findById(Number(puzzleMatch[1])));
  }

  const gameMatch = pathname.match(/^\/game\/([^/]+)$/);
  if (gameMatch) {
    const id = decodeURIComponent(gameMatch[1]);
    if (gameManager?.getGame(id)) return true;
    return Boolean(await getGame(id));
  }

  const playerMatch = pathname.match(/^\/player\/([^/]+)$/);
  if (playerMatch) {
    return Boolean(await getPublicPlayer(decodeURIComponent(playerMatch[1])));
  }

  const studyMatch = pathname.match(/^\/study\/([^/]+)(?:\/.*)?$/);
  if (studyMatch) {
    const details = await getStudyDetails(decodeURIComponent(studyMatch[1]));
    return Boolean(details && details.visibility !== 'private');
  }

  return null;
}

export function createSpaRouter(deps: SpaRouterDeps): Router {
  const { clientDist, gameManager } = deps;
  const router = Router();
  const indexPath = path.join(clientDist, 'index.html');
  const prerenderPath = path.join(clientDist, 'seo-prerender.json');
  let cachedTemplate: string | undefined;
  let cachedPrerenderMap: Record<string, string> | undefined;
  // Home is never prerendered; cache its rendered HTML per base URL so repeat
  // visits skip SEO HTML rendering while keeping host-specific canonicals.
  interface CachedHomeHtml {
    html: string;
    br?: Buffer;
    gz?: Buffer;
  }
  const homeHtmlCache = new Map<string, CachedHomeHtml>();

  function readTemplate(): string {
    if (cachedTemplate === undefined) {
      cachedTemplate = fs.readFileSync(indexPath, 'utf8');
    }
    return cachedTemplate;
  }

  function readPrerenderMap(): Record<string, string> {
    if (cachedPrerenderMap !== undefined) return cachedPrerenderMap;

    const map: Record<string, string> = {};
    cachedPrerenderMap = map;

    let raw: string;
    try {
      raw = fs.readFileSync(prerenderPath, 'utf8');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        logWarn('spa_prerender_manifest_load_failed', {
          path: prerenderPath,
          error: error instanceof Error ? error.message : String(error),
        });
      }
      return map;
    }

    try {
      const parsed = JSON.parse(raw) as unknown;
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new Error('Expected a JSON object');
      }
      for (const [key, value] of Object.entries(parsed)) {
        if (key.startsWith('/') && !key.includes('<') && typeof value === 'string' && value.trim().length > 0) {
          map[key] = value;
        }
      }
    } catch (error) {
      logWarn('spa_prerender_manifest_load_failed', {
        path: prerenderPath,
        error: error instanceof Error ? error.message : String(error),
      });
    }

    return map;
  }

  // SPA fallback (must be mounted last)
  router.get('*', async (req, res) => {
    // Never answer asset/file requests with the SPA shell.
    if (!shouldServeSpaShell(req.path)) {
      res.status(404).type('text/plain').send('Not found');
      return;
    }

    // Unknown API paths get a plain JSON 404, not the app shell.
    if (req.path.startsWith('/api/')) {
      res.status(404).json({ error: 'Not found' });
      return;
    }

    // Unknown application routes are a real 404: the rendered shell carries a
    // noindex "Page Not Found" route (shared/seo.ts fallback), so Google never
    // sees an indexable duplicate of the homepage for garbage URLs.
    let isKnownRoute = isKnownAppPath(req.path);

    try {
      if (isKnownRoute) {
        const exists = await entityExists(req.path, gameManager);
        if (exists === false) isKnownRoute = false;
      }
      const template = readTemplate();
      let study: SeoStudyData | undefined;
      const studyMatch = req.path.match(/^\/study\/([^/]+)/);
      if (studyMatch) {
        try {
          const details = await getStudyDetails(decodeURIComponent(studyMatch[1]));
          if (details && details.visibility !== 'private') {
            study = {
              id: details.id,
              name: details.name,
              description: details.description,
              visibility: details.visibility,
            };
          }
        } catch (error) {
          logWarn('study_seo_lookup_failed', {
            studyId: studyMatch[1],
            error: error instanceof Error ? error.message : String(error),
          });
        }
      }
      const normalizedPath = req.path.length > 1 ? req.path.replace(/\/+$/, '') || '/' : req.path;
      const baseUrl = getSiteUrl(req);
      let html: string;
      if (normalizedPath === '/' && !study) {
        let cachedHome = homeHtmlCache.get(baseUrl);
        if (!cachedHome) {
          cachedHome = { html: renderSeoHtml(template, req.path, baseUrl, study) };
          if (homeHtmlCache.size >= 16) homeHtmlCache.clear();
          homeHtmlCache.set(baseUrl, cachedHome);
        }
        res.status(isKnownRoute ? 200 : 404);
        res.setHeader('Cache-Control', SPA_HTML_CACHE_CONTROL);
        res.vary('Accept-Encoding');
        const encoding = pickPrecompressedEncoding(req.headers['accept-encoding']);
        if (encoding) {
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          const payload = encoding.encoding === 'br'
            ? (cachedHome.br ??= zlib.brotliCompressSync(cachedHome.html))
            : (cachedHome.gz ??= zlib.gzipSync(cachedHome.html));
          res.setHeader('Content-Encoding', encoding.encoding);
          res.send(payload);
          return;
        }
        res.type('html').send(cachedHome.html);
        return;
      } else {
        const prerenderedInner = isKnownRoute && normalizedPath !== '/'
          ? readPrerenderMap()[normalizedPath]
          : undefined;
        if (prerenderedInner) {
          html = renderSeoHtml(template, req.path, baseUrl, study, { skipSnapshot: true });
          if (html.includes('<div id="root"></div>')) {
            // Function replacer prevents `$&` / `$'` in serialized React HTML from expanding in String.replace.
            html = html.replace('<div id="root"></div>', () => `<div id="root">${prerenderedInner}</div>`);
          } else {
            html = renderSeoHtml(template, req.path, baseUrl, study);
          }
        } else {
          html = renderSeoHtml(template, req.path, baseUrl, study);
        }
      }
      res.status(isKnownRoute ? 200 : 404);
      res.setHeader('Cache-Control', SPA_HTML_CACHE_CONTROL);
      res.type('html').send(html);
    } catch (error) {
      logWarn('spa_fallback_template_read_failed', {
        path: indexPath,
        error: error instanceof Error ? error.message : String(error),
      });
      res.setHeader('Cache-Control', SPA_HTML_CACHE_CONTROL);
      res.sendFile(indexPath);
    }
  });

  return router;
}

