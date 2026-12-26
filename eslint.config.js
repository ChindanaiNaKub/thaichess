import js from '@eslint/js';
import tseslint from '@typescript-eslint/eslint-plugin';
import tsparser from '@typescript-eslint/parser';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const typescriptUnusedVars = ['error', {
  argsIgnorePattern: '^_',
  varsIgnorePattern: '^_',
  caughtErrorsIgnorePattern: '^_',
}];

const repoRoot = fileURLToPath(new URL('./', import.meta.url));

// Translation keys known to the app. The catalogs are plain Record<string, string>
// literals, so reading the quoted keys keeps this guard synced without a build step.
const knownTranslationKeys = (() => {
  const keys = new Set();
  const files = [
    'client/src/lib/i18n.en.ts',
    'client/src/lib/i18n.th.ts',
    'client/src/lib/reviewCopy.ts',
  ];

  for (const relativePath of files) {
    const source = fs.readFileSync(`${repoRoot}${relativePath}`, 'utf8');
    for (const match of source.matchAll(/'([^']+)':\s*'/g)) {
      keys.add(match[1]);
    }
  }

  return keys;
})();

const i18nPlugin = {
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

export default [
  // Base recommended config
  js.configs.recommended,

  // Client-side TypeScript/React files
  {
    files: ['client/**/*.{ts,tsx}', 'shared/**/*.{ts,tsx}'],
    languageOptions: {
      parser: tsparser,
      parserOptions: {
        ecmaVersion: 'latest',
        sourceType: 'module',
        ecmaFeatures: { jsx: true },
        // Disable type-aware linting to avoid path resolution issues
        // Can be re-enabled later with proper tsconfig path configuration
      },
      globals: {
        ...globals.browser,
      }
    },
    plugins: {
      '@typescript-eslint': tseslint,
      'react-hooks': reactHooks,
      i18n: i18nPlugin,
    },
    rules: {
      // TypeScript already checks undefined identifiers; no-undef false-positives
      // on DOM/Node/Vite types (React, process, RequestInfo, ImportMetaEnv, …).
      'no-undef': 'off',
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',
      'no-unused-vars': 'off',
      '@typescript-eslint/no-unused-vars': typescriptUnusedVars,
      'i18n/no-missing-translation-key': 'error',
    }
  },

  // Server-side TypeScript files
  {
    files: ['server/**/*.ts'],
    languageOptions: {
      parser: tsparser,
      parserOptions: {
        ecmaVersion: 'latest',
        sourceType: 'module',
      },
      globals: {
        ...globals.node,
      }
    },
    plugins: {
      '@typescript-eslint': tseslint,
    },
    rules: {
      'no-undef': 'off',
      'no-unused-vars': 'off',
      '@typescript-eslint/no-unused-vars': typescriptUnusedVars,
    }
  },

  // Ignore patterns
  {
    ignores: [
      'node_modules/**',
      'client/dist/**',
      'client/public/engines/fairy-stockfish.js',
      'client/public/engines/manifest.json',
      'client/public/engines/stockfish.js',
      'client/public/engines/stockfish.worker.js',
      'server/dist/**',
      'client/coverage/**',
      'coverage/**',
      '**/*.config.js',
      '**/*.config.ts',
      'client/playwright.config.ts',
    ]
  }
];
