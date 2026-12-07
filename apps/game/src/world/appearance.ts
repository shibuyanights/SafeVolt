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
  /** Name of the matching appearance rule, or "default". */
  readonly state: string;
  readonly visible: boolean;
  /** Model parts shown / hidden on top of the defaults (see `visibleParts`). */
  readonly show: readonly string[];
  readonly hide: readonly string[];
}

/**
 * Generic rule: an entity's look follows what the player can know about its `ref`
 * (knowledge context, ADR-0013): the first matching rule shows or hides model parts,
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
    visible: readFact(state, `${ref}.hidden`) !== true,
    show: rule?.show ?? [],
    hide: rule?.hide ?? [],
  };
}

/**
 * Which named parts of a model are visible (WP-20): all, except those that some rule of the
 * type shows (they only appear when that rule matches); the matching rule's `show` and
 * `hide` apply on top.
 */
export function visibleParts(
  parts: Iterable<string>,
  view: ObjectView,
  appearance: Appearance,
): Set<string> {
  const onlyOnDemand = new Set(view.world.states.flatMap((rule) => rule.show));
  const visible = new Set([...parts].filter((name) => !onlyOnDemand.has(name)));
  for (const name of appearance.show) visible.add(name);
  for (const name of appearance.hide) visible.delete(name);
  return visible;
}

/** Light colour per time of day (0xRRGGBB), a view setting (ASSET_STRATEGY.md §1). */
export type DayPhaseLights = Readonly<Record<DayPhase, number>>;

/** Colour of the sun light for the core's day phase. */
export function dayPhaseLight(phase: DayPhase, lights: DayPhaseLights): number {
  return lights[phase];
}
