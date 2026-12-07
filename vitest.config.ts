import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import { contentPlugin } from './apps/game/content-plugin.ts';

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'core',
          root: './packages/core',
          include: ['test/**/*.test.ts'],
          environment: 'node',
        },
      },
      {
        plugins: [contentPlugin(fileURLToPath(new URL('.', import.meta.url)))],
        test: {
          name: 'game',
          root: './apps/game',
          alias: { '@assets': fileURLToPath(new URL('./assets', import.meta.url)) },
          include: ['src/**/*.test.ts'],
          environment: 'node',
        },
      },
      {
        test: {
          name: 'tooling',
          include: ['tools/**/*.test.ts'],
          environment: 'node',
          // ESLint with type information needs a moment to boot.
          testTimeout: 30_000,
        },
      },
    ],
  },
});
