import { readFact, type DayPhase, type GameState } from '@safevolt/core';

/** How an object type is drawn. Data, not code (moves to content/objects/ with WP-06). */
export interface ObjectTypeView {
  readonly texture: string;
  readonly defaultFrame: number;
  /** In priority order: the first flag whose fact `<ref>.<flag>` is true selects the frame. */
  readonly states: readonly { readonly flag: string; readonly frame: number }[];
}

export interface Appearance {
  /** Selected flag, or "default". */
  readonly state: string;
  readonly frame: number;
  readonly visible: boolean;
}

/**
 * Generic rule: an entity's look follows core facts about its `ref`.
 * `<ref>.<flag> = true` selects that state's frame; `<ref>.hidden = true` hides it.
 * No scene code knows individual objects.
 */
export function entityAppearance(ref: string, type: ObjectTypeView, state: GameState): Appearance {
  const active = type.states.find(({ flag }) => readFact(state, `${ref}.${flag}`) === true);
  return {
    state: active?.flag ?? 'default',
    frame: active?.frame ?? type.defaultFrame,
    visible: readFact(state, `${ref}.hidden`) !== true,
  };
}

export type DayPhaseTints = Readonly<Record<DayPhase, number>>;

/** Multiply colour laid over the camera for the time of day (ASSET_STRATEGY.md §1). */
export function dayPhaseTint(phase: DayPhase, tints: DayPhaseTints): number {
  return tints[phase];
}
