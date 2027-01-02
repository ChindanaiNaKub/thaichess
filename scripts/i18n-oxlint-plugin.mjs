import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const repoRoot = fileURLToPath(new URL('..', import.meta.url));

export function extractCatalogKeys(source) {
  const keys = new Set();
  for (const match of source.matchAll(/^\s*(?:'([^']+)'|"([^"]+)")\s*:\s*['"]/gm)) {
    keys.add(match[1] ?? match[2]);
  }
  return keys;
}

export function isKnownCatalogKey(key, { en, th, reviewOverlay }) {
  return reviewOverlay.has(key) || (en.has(key) && th.has(key));
}

const loadCatalogKeys = () => {
  const read = (relativePath) => extractCatalogKeys(fs.readFileSync(`${repoRoot}/${relativePath}`, 'utf8'));
  return {
    en: read('client/src/lib/i18n.en.ts'),
    th: read('client/src/lib/i18n.th.ts'),
    reviewOverlay: read('client/src/lib/reviewCopy.ts'),
  };
};

const catalogKeys = loadCatalogKeys();

const plugin = {
  meta: {
    name: 'i18n',
  },
  rules: {
    'no-missing-translation-key': {
      meta: {
        type: 'problem',
        docs: {
          description: 'Every literal t() key must exist in the English and Thai catalogs.',
        },
        schema: [],
      },
      create(context) {
        const filename = context.filename ?? context.getFilename();
        if (!filename.includes('/client/src/') || /\/(test|e2e)\//.test(filename)) {
          return {};
        }

        return {
          CallExpression(node) {
            if (node.callee.type !== 'Identifier' || node.callee.name !== 't') return;
            const [firstArg] = node.arguments;
            if (!firstArg || firstArg.type !== 'Literal' || typeof firstArg.value !== 'string') return;
            const key = firstArg.value;
            if (!isKnownCatalogKey(key, catalogKeys)) {
              context.report({
                node: firstArg,
                message: `Translation key "${key}" must exist in client/src/lib/i18n.en.ts and client/src/lib/i18n.th.ts (corner-review overlay keys may exist only in reviewCopy.ts).`,
              });
            }
          },
        };
      },
    },
  },
};

export default plugin;
