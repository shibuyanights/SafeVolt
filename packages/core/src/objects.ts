/**
 * Interaction with world objects (WP-04): views, inspecting check points, object verbs,
 * reporting findings. The hidden truth (variant) is only read to answer an inspection
 * the player actually performs (ADR-0013).
 */
import { defineCommand, reject, type CommandRegistry } from './commands.ts';
import { coreChecks, evaluate, type CheckRegistry, type EvaluationScope } from './conditions.ts';
import { CoreEvent } from './events.ts';
import { type GameState } from './state.ts';
import { bindTemplate } from './template.ts';
import type { Tx } from './tx.ts';
import {
  lookup,
  type Content,
  type ObjectTypeDef,
  type ObjectVerb,
  type VerbDef,
} from './types.ts';

export type VerbChoice =
  { readonly verb: 'inspect' } | { readonly verb: ObjectVerb; readonly action?: string };

type Evaluate = (condition: NonNullable<VerbDef['when']>, scope: EvaluationScope) => boolean;

/** Type of an object that is in the player's current room, else `undefined`. */
function typeHere(state: GameState, content: Content, ref: unknown): ObjectTypeDef | undefined {
  if (typeof ref !== 'string') return undefined;
  const object = lookup(content.objects, ref);
  if (!object || !object.rooms.includes(state.player.room)) return undefined;
  return lookup(content.objectTypes, object.type);
}

function verbsOf(type: ObjectTypeDef, ref: string, evaluateIn: Evaluate): VerbChoice[] {
  const choices: VerbChoice[] = type.points.length > 0 ? [{ verb: 'inspect' }] : [];
  for (const def of type.verbs) {
    const when = def.when && bindTemplate(def.when, { ref });
    if (when && !evaluateIn(when, 'knowledge')) continue;
    choices.push(
      def.action === undefined ? { verb: def.verb } : { verb: def.verb, action: def.action },
    );
  }
  return choices;
}

/** Verbs the player can use on `ref` now (knowledge context). Empty if not here. */
export function availableVerbs(
  state: GameState,
  content: Content,
  ref: string,
  checks: CheckRegistry = coreChecks,
): VerbChoice[] {
  const type = typeHere(state, content, ref);
  if (!type) return [];
  return verbsOf(type, ref, (condition, scope) =>
    evaluate(condition, { state, content, scope }, checks),
  );
}

/** Views over the world may open only from the world, or switch from the verb menu. */
function viewAllowsAction(state: GameState, target: string): boolean {
  const view = state.player.view;
  return view === null || (view.kind === 'verbs' && view.target === target);
}

function closeViewIfOpen(tx: Tx): void {
  const view = tx.state.player.view;
  if (view) tx.emit(CoreEvent.viewClosed, { kind: view.kind });
}

const openVerbs = defineCommand<{ target: string }>({
  validate(state, { target }, content, { evaluate: evaluateIn }) {
    if (typeof target !== 'string') return reject('invalid_command');
    if (state.player.view !== null) return reject('view_open');
    const type = typeHere(state, content, target);
    if (!type) return reject('not_here');
    if (verbsOf(type, target, evaluateIn).length === 0) return reject('no_verbs');
    return { target };
  },
  execute(tx, { target }) {
    tx.emit(CoreEvent.viewOpened, { kind: 'verbs', target });
  },
});

const openJournal = defineCommand<Record<string, never>>({
  validate(state) {
    return state.player.view === null ? {} : reject('view_open');
  },
  execute(tx) {
    tx.emit(CoreEvent.viewOpened, { kind: 'journal', target: null });
  },
});

const closeView = defineCommand<Record<string, never>>({
  validate(state) {
    return state.player.view === null ? reject('no_view') : {};
  },
  execute(tx) {
    closeViewIfOpen(tx);
  },
});

/** `inspect {target}` opens the close-up; `inspect {target, point}` checks a point in it. */
const inspect = defineCommand<{ target: string; point: string | null; type: ObjectTypeDef }>({
  validate(state, { target, point }, content) {
    if (typeof target !== 'string' || (point !== undefined && typeof point !== 'string')) {
      return reject('invalid_command');
    }
    const type = typeHere(state, content, target);
    if (!type) return reject('not_here');
    if (type.points.length === 0) return reject('not_inspectable');
    if (point === undefined) {
      return viewAllowsAction(state, target) ? { target, point: null, type } : reject('view_open');
    }
    const view = state.player.view;
    if (view?.kind !== 'inspect' || view.target !== target) return reject('not_inspecting');
    if (!type.points.some((entry) => entry.id === point)) return reject('unknown_point');
    return { target, point, type };
  },
  execute(tx, { target, point, type }) {
    if (point === null) {
      tx.emit(CoreEvent.viewOpened, { kind: 'inspect', target });
      return;
    }
    // The only place the truth is read: to answer an inspection the player performs.
    const variant = lookup(tx.state.objects, target)?.variant ?? type.defaultVariant;
    const observed = lookup(lookup(type.variants, variant) ?? {}, point);
    const pointDef = type.points.find((entry) => entry.id === point);
    const stateDef = observed === undefined ? undefined : lookup(pointDef?.states ?? {}, observed);
    if (observed === undefined || stateDef === undefined) {
      throw new Error(`${target}: variant ${variant} has no valid state for point ${point}`);
    }
    tx.emit(CoreEvent.objectInspected, { target, point, state: observed });
    if (stateDef.finding !== undefined) {
      tx.applyEffects([{ add_finding: bindTemplate(stateDef.finding, { ref: target }) }]);
    }
  },
});

const VERB_EVENTS: Readonly<Record<ObjectVerb, string>> = {
  operate: CoreEvent.objectOperated,
  fix: CoreEvent.objectFixed,
  tag: CoreEvent.objectTagged,
};

function objectVerb(verb: ObjectVerb) {
  return defineCommand<{ target: string; def: VerbDef }>({
    validate(state, { target, action }, content, { evaluate: evaluateIn }) {
      if (typeof target !== 'string' || (action !== undefined && typeof action !== 'string')) {
        return reject('invalid_command');
      }
      const type = typeHere(state, content, target);
      if (!type) return reject('not_here');
      if (!viewAllowsAction(state, target)) return reject('view_open');
      const def = type.verbs.find(
        (entry) =>
          entry.verb === verb &&
          entry.action === action &&
          (!entry.when || evaluateIn(bindTemplate(entry.when, { ref: target }), 'knowledge')),
      );
      return def ? { target, def } : reject('verb_unavailable');
    },
    execute(tx, { target, def }) {
      tx.emit(
        VERB_EVENTS[verb],
        def.action === undefined ? { target } : { target, action: def.action },
      );
      tx.applyEffects(bindTemplate(def.effects ?? [], { ref: target }));
      closeViewIfOpen(tx);
    },
  });
}

const report = defineCommand<{ finding: string; to: string }>({
  validate(state, { finding, to }, content) {
    if (typeof finding !== 'string' || typeof to !== 'string') return reject('invalid_command');
    if (!state.findings.some((entry) => entry.id === finding)) return reject('unknown_finding');
    if (!content.npcs.some((npc) => npc.id === to)) return reject('unknown_person');
    return { finding, to };
  },
  execute(tx, { finding, to }) {
    tx.emit(CoreEvent.findingReported, { finding, to });
  },
});

export const objectCommands: CommandRegistry = {
  open_verbs: openVerbs,
  open_journal: openJournal,
  close_view: closeView,
  inspect,
  operate: objectVerb('operate'),
  fix: objectVerb('fix'),
  tag: objectVerb('tag'),
  report,
};
