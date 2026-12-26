import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  resolve: {
    alias: {
      '@shared': path.resolve(__dirname, '../shared'),
    },
  },
  test: {
    dir: './src',
    environment: 'node',
    globals: true,
    include: ['test/**/*.test.ts'],
    forceRerunTriggers: [
      '**/package.json',
      '**/{vitest,vite}.config.*',
      '../client/public/engines/**',
      '../scripts/**',
    ],
    restoreMocks: true,
    clearMocks: true,
  },
});
