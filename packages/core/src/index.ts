/**
 * @safevolt/core – headless game engine (ADR-0001, ADR-0011).
 *
 * Deterministic reducer `(State, Command, Content) -> { State, Event[] }`. State changes only
 * by applying events. Never imports Phaser, React, DOM or Node APIs (enforced by ESLint and tsconfig).
 */
export * from './commands.ts';
export * from './conditions.ts';
export * from './effects.ts';
export * from './engine.ts';
export * from './events.ts';
export * from './objects.ts';
export * from './rng.ts';
export * from './snapshot.ts';
export * from './state.ts';
export * from './store.ts';
export * from './template.ts';
export type { Tx } from './tx.ts';
export * from './types.ts';
