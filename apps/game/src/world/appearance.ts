import {
  bindTemplate,
  evaluate,
  readFact,
  type Content,
  type DayPhase,
  type GameState,
} from '@safevolt/core';
import type { ObjectView } from '@safevolt/schema';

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
    state: rule?.name ?? 'default',
    frame: rule?.frame ?? view.world.frame,
    visible: readFact(state, `${ref}.hidden`) !== true,
  };
}

/** Light colour per time of day (0xRRGGBB), a view setting (ASSET_STRATEGY.md §1). */
export type DayPhaseLights = Readonly<Record<DayPhase, number>>;

/** Colour of the sun light for the core's day phase. */
export function dayPhaseLight(phase: DayPhase, lights: DayPhaseLights): number {
  return lights[phase];
}
