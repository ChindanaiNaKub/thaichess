import { Router } from 'express';
import fs from 'fs';
import path from 'path';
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

export interface SpaRouterDeps {
  clientDist: string;
  gameManager?: GameManager;
}

async function entityExists(pathname: string, gameManager?: GameManager): Promise<boolean | null> {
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

    const indexPath = path.join(clientDist, 'index.html');

    // Unknown application routes are a real 404: the rendered shell carries a
    // noindex "Page Not Found" route (shared/seo.ts fallback), so Google never
    // sees an indexable duplicate of the homepage for garbage URLs.
    let isKnownRoute = isKnownAppPath(req.path);

    try {
      if (isKnownRoute) {
        const exists = await entityExists(req.path, gameManager);
        if (exists === false) isKnownRoute = false;
      }
      const template = fs.readFileSync(indexPath, 'utf8');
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
      const html = renderSeoHtml(template, req.path, getSiteUrl(req), study);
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

