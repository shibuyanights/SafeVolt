import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const CORE_VIEW_MESSAGE =
  'packages/core is a headless, deterministic reducer: no Phaser, React, DOM or Node imports (ADR-0001).';
const CORE_DETERMINISM_MESSAGE =
  'packages/core must be deterministic: use the seeded RNG / clock from the state (CLAUDE.md).';
const CORE_DEPENDENCY_MESSAGE =
  'packages/core/src may only import relative modules, zod and @safevolt/schema (WP-02).';

const coreViewRestrictions = {
  paths: [
    { name: 'phaser', message: CORE_VIEW_MESSAGE },
    { name: 'react', message: CORE_VIEW_MESSAGE },
    { name: 'react-dom', message: CORE_VIEW_MESSAGE },
  ],
  patterns: [
    {
      group: ['phaser/*', 'react/*', 'react-dom/*', 'node:*'],
      message: CORE_VIEW_MESSAGE,
    },
  ],
};

export default defineConfig(
  globalIgnores([
    '**/dist/',
    '**/node_modules/',
    '**/playwright-report/',
    '**/test-results/',
    'coverage/',
    'reference/',
  ]),

  js.configs.recommended,
  tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },

  // Plain JS config files are not part of any tsconfig.
  {
    files: ['**/*.js'],
    extends: [tseslint.configs.disableTypeChecked],
    languageOptions: { globals: globals.node },
  },

  // Node-side TypeScript: build configs, tooling, Playwright specs.
  {
    files: ['**/*.config.ts', 'tools/**/*.ts', 'apps/*/e2e/**/*.ts'],
    languageOptions: { globals: globals.node },
  },

  // Browser views (Phaser scenes, React overlay).
  {
    files: ['apps/game/src/**/*.{ts,tsx}'],
    extends: [reactHooks.configs.flat['recommended-latest']],
    languageOptions: { globals: globals.browser },
  },

  // Architecture invariant: the core never touches views, DOM or wall-clock randomness.
  {
    files: ['packages/core/**/*.ts'],
    rules: {
      'no-restricted-imports': ['error', coreViewRestrictions],
      'no-restricted-properties': [
        'error',
        { object: 'Math', property: 'random', message: CORE_DETERMINISM_MESSAGE },
        { object: 'Date', property: 'now', message: CORE_DETERMINISM_MESSAGE },
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector: "NewExpression[callee.name='Date'][arguments.length=0]",
          message: CORE_DETERMINISM_MESSAGE,
        },
      ],
    },
  },

  // Core sources: no runtime dependency besides the standard library and Zod types (WP-02).
  // Tests may use Vitest and fast-check.
  {
    files: ['packages/core/src/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: coreViewRestrictions.paths,
          patterns: [
            ...coreViewRestrictions.patterns,
            {
              regex: '^(?!\\.{1,2}/|zod$|@safevolt/schema$)',
              message: CORE_DEPENDENCY_MESSAGE,
            },
          ],
        },
      ],
    },
  },
);
