import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const clientDir = path.join(repoRoot, 'client');
const outputFile = path.join(clientDir, 'dist', 'seo-prerender.json');
const tempFile = path.join(clientDir, 'dist', `seo-prerender.${process.pid}.tmp.json`);

async function main() {
  // Remove stale markup first so a failed build never keeps old hashes paired with new bundles.
  fs.rmSync(outputFile, { force: true });
  fs.mkdirSync(path.dirname(outputFile), { recursive: true });

  const viteEntryPath = createRequire(path.join(clientDir, 'package.json')).resolve('vite');
  const { createServer } = await import(pathToFileURL(viteEntryPath).href);
  const vite = await createServer({
    root: clientDir,
    configFile: path.join(clientDir, 'vite.config.ts'),
    server: { middlewareMode: true, hmr: false, watch: null },
    appType: 'custom',
    logLevel: 'warn',
  });

  let markupMap;
  try {
    const mod = await vite.ssrLoadModule('/src/prerender/prerenderSeoPages.tsx');
    markupMap = await mod.generatePrerenderedMarkup();
  } finally {
    await vite.close();
  }

  if (!markupMap || typeof markupMap !== 'object' || Array.isArray(markupMap)) {
    throw new Error('Prerender generator returned an invalid markup map');
  }
  for (const [routePath, markup] of Object.entries(markupMap)) {
    if (typeof markup !== 'string' || markup.trim().length === 0) {
      throw new Error(`Prerender generator returned empty markup for ${routePath}`);
    }
  }

  fs.writeFileSync(tempFile, JSON.stringify(markupMap), 'utf8');
  fs.renameSync(tempFile, outputFile);
  console.log(`Prerendered ${Object.keys(markupMap).length} static SEO routes -> dist/seo-prerender.json`);
}

main().catch((error) => {
  fs.rmSync(tempFile, { force: true });
  console.error(`[prerender] failed: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});
