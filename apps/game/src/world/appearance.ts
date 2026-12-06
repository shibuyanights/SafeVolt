import {
  bindTemplate,
  evaluate,
  readFact,
  type Content,
  type DayPhase,
  type GameState,
} from '@safevolt/core';
import type { ObjectView } from '../content/objectTypes';

export interface Appearance {
  /** Index of the matching appearance rule, or "default". */
  readonly state: string;
  readonly frame: number;
  readonly visible: boolean;
}

/**
 * Generic rule: an entity's look follows what the player can know about its `ref`
 * (knowledge context, ADR-0013): the first matching rule selects the frame,
 * `<ref>.hidden = true` hides it. No scene code knows individual objects, and the
 * hidden variant cannot influence the world sprite.
 */
export function entityAppearance(
  ref: string,
  view: ObjectView,
  state: GameState,
  content: Content,
): Appearance {
  const context = { state, content, scope: 'knowledge' as const };
  const index = view.world.states.findIndex((rule) =>
    evaluate(bindTemplate(rule.when, { ref }), context),
  );
  const rule = view.world.states[index];
  return {
    state: rule ? ruleName(rule.when, index) : 'default',
    frame: rule?.frame ?? view.world.frame,
    visible: readFact(state, `${ref}.hidden`) !== true,
  };
}

/** `{ fact: "{ref}.locked", eq: true }` (from `flag: locked`) is named "locked". */
function ruleName(when: object, index: number): string {
  const fact = (when as { fact?: unknown }).fact;
  return typeof fact === 'string' && fact.startsWith('{ref}.') ? fact.slice(6) : `rule${index}`;
}

export type DayPhaseTints = Readonly<Record<DayPhase, number>>;

/** Multiply colour laid over the camera for the time of day (ASSET_STRATEGY.md §1). */
export function dayPhaseTint(phase: DayPhase, tints: DayPhaseTints): number {
  return tints[phase];
}
