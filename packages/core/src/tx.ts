import type { Condition, EvaluationScope } from './conditions';
import type { EffectSpec } from './effects';
import type { GameEvent } from './events';
import type { GameState } from './state';
import type { Content, EventData } from './types';

/**
 * What command handlers and effects may do. There is deliberately no way to write
 * state: every change is an emitted event, applied immediately (ADR-0011).
 */
export interface Tx {
  /** State after all events emitted so far in this step. */
  readonly state: GameState;
  readonly content: Content;
  emit(type: string, data?: EventData): GameEvent;
  /** Next value in [0, 1) from the seeded RNG; recorded as an `rng.drawn` event. */
  random(purpose: string): number;
  evaluate(condition: Condition, scope: EvaluationScope): boolean;
  applyEffects(effects: readonly EffectSpec[]): void;
}
