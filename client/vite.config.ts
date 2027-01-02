import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { sentryVitePlugin } from '@sentry/vite-plugin';
import fs from 'node:fs';
import path from 'path';

export default defineConfig(({ command, mode }) => {
  const envDir = path.resolve(import.meta.dirname, '..');
  const env = loadEnv(mode, envDir, '');
  // The repo-root .env (shared with the server) sets NODE_ENV=development for
  // local server runs. Vite's envDir points there too, and its env loading
  // re-applies NODE_ENV after config resolution, so pin the production
  // semantics explicitly for builds: without this, React ships its dev
  // runtime (jsxDEV) and import.meta.env.DEV stays true, which keeps
  // dev-only branches like react-query-devtools in every production bundle.
  const isBuild = command === 'build';

  return {
    ...(isBuild
      ? {
          define: {
            'import.meta.env.DEV': 'false',
            'import.meta.env.PROD': 'true',
            'import.meta.env.MODE': JSON.stringify('production'),
          },
          oxc: {
            jsx: {
              development: false,
            },
          },
          build: {
            rolldownOptions: {
              output: {
                codeSplitting: {
                  groups: [
                    {
                      name: 'react-vendor',
                      test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/,
                    },
                  ],
                },
              },
            },
          },
        }
      : {}),

    // Monorepo: shared `.env` / `.env.example` live at the repo root (not client/).
    envDir,
    plugins: [
      {
        name: 'inline-theme-boot',
        transformIndexHtml(html) {
          const source = fs.readFileSync(path.resolve(import.meta.dirname, 'public/theme-boot.js'), 'utf8');
          return html.replace('<script src="/theme-boot.js"></script>', `<script>${source}</script>`);
        },
      },
      react(),
      tailwindcss(),
      ...(isBuild && env.SENTRY_AUTH_TOKEN
        ? [sentryVitePlugin({
            org: 'chindanai',
            project: 'makruk-client',
            authToken: env.SENTRY_AUTH_TOKEN,
          })]
        : []),
    ],
    resolve: {
      alias: {
        '@shared': path.resolve(import.meta.dirname, '../shared'),
      },
    },
    worker: {
      format: 'es',
    },
    server: {
      headers: {
        'Cross-Origin-Opener-Policy': 'same-origin',
        'Cross-Origin-Embedder-Policy': 'require-corp',
      },
      proxy: {
        '/api': 'http://localhost:3000',
        '/socket.io': {
          target: 'http://localhost:3000',
          ws: true,
        },
      },
    },
    preview: {
      headers: {
        'Cross-Origin-Opener-Policy': 'same-origin',
        'Cross-Origin-Embedder-Policy': 'require-corp',
      },
    },
  };
});
