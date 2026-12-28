import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const repoRoot = fileURLToPath(new URL('..', import.meta.url));

const knownTranslationKeys = (() => {
  const keys = new Set();
  const files = [
    'client/src/lib/i18n.en.ts',
    'client/src/lib/i18n.th.ts',
    'client/src/lib/reviewCopy.ts',
  ];

  for (const relativePath of files) {
    const source = fs.readFileSync(`${repoRoot}/${relativePath}`, 'utf8');
    for (const match of source.matchAll(/'([^']+)':\s*'/g)) {
      keys.add(match[1]);
    }
  }

  return keys;
})();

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
            if (!knownTranslationKeys.has(firstArg.value)) {
              context.report({
                node: firstArg,
                message: `Translation key "${firstArg.value}" is missing from client/src/lib/i18n.en.ts and client/src/lib/i18n.th.ts. Add it to both catalogs.`,
              });
            }
          },
        };
      },
    },
  },
};

export default plugin;
