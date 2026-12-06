/**
 * @safevolt/core – headless game engine (ADR-0001, ADR-0011).
 *
 * Deterministic reducer `(State, Command, Content) -> { State, Event[] }`. State changes only
 * by applying events. Never imports Phaser, React, DOM or Node APIs (enforced by ESLint and tsconfig).
 */
export * from './commands';
export * from './conditions';
export * from './effects';
export * from './engine';
export * from './events';
export * from './objects';
export * from './rng';
export * from './snapshot';
export * from './state';
export * from './store';
export * from './template';
export type { Tx } from './tx';
export * from './types';
