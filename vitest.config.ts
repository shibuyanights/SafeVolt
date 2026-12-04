import { defineConfig } from 'vitest/config';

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
        test: {
          name: 'game',
          root: './apps/game',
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
