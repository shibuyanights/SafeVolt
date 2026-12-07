import { coreCommands, type CommandRegistry, type RawCommand } from './commands.ts';
import {
  coreChecks,
  evaluate,
  type CheckRegistry,
  type Condition,
  type EvaluationScope,
} from './conditions.ts';
import { applyEffects, coreEffects, type EffectRegistry, type EffectSpec } from './effects.ts';
import { applyEvent, CoreEvent, type GameEvent } from './events.ts';
import { objectCommands } from './objects.ts';
import { rngValue } from './rng.ts';
import { logIdOf, type GameState } from './state.ts';
import type { Tx } from './tx.ts';
import { lookup, type Content, type EventData } from './types.ts';

export interface StepResult {
  readonly state: GameState;
  /** Events of this step, in order. Appended to `state.log` and to be persisted append-only. */
  readonly events: readonly GameEvent[];
}

export interface Engine {
  step(state: GameState, command: RawCommand, content: Content): StepResult;
}

export interface EngineRegistries {
  readonly commands: CommandRegistry;
  readonly checks: CheckRegistry;
  readonly effects: EffectRegistry;
}

/** Builds an engine; extra registries are merged over the core ones (later modules, tests). */
export function createEngine(extra: Partial<EngineRegistries> = {}): Engine {
  const registries: EngineRegistries = {
    commands: { ...coreCommands, ...objectCommands, ...extra.commands },
    checks: { ...coreChecks, ...extra.checks },
    effects: { ...coreEffects, ...extra.effects },
  };

  return {
    step(state, command, content) {
      const type: unknown = command.type;
      const handler = typeof type === 'string' ? lookup(registries.commands, type) : undefined;
      if (typeof type !== 'string' || !handler) {
        return reject(
          state,
          content,
          registries,
          typeof type === 'string' ? type : null,
          'unknown_command',
        );
      }

      const tx = new Transaction(state, content, state.clock.tick + 1, registries);
      const rejection = handler(tx, command);
      if (rejection !== null) {
        if (tx.events.length > 0) {
          throw new Error(`Command ${type} emitted events before rejecting (${rejection})`);
        }
        return reject(state, content, registries, type, rejection);
      }
      if (tx.events.length === 0) {
        throw new Error(`Command ${type} was accepted but emitted no event`);
      }
      return { state: tx.state, events: tx.events };
    },
  };
}

/** The engine with core registries only. */
export const engine: Engine = createEngine();

/** `engine.step`: `(State, Command, Content) -> { State, Event[] }`. */
export function step(state: GameState, command: RawCommand, content: Content): StepResult {
  return engine.step(state, command, content);
}

/** A rejected command changes nothing but the log, and does not advance the tick. */
function reject(
  state: GameState,
  content: Content,
  registries: EngineRegistries,
  command: string | null,
  reason: string,
): StepResult {
  const tx = new Transaction(state, content, state.clock.tick, registries);
  tx.emit(CoreEvent.commandRejected, { command, reason });
  return { state: tx.state, events: tx.events };
}

class Transaction implements Tx {
  #state: GameState;
  readonly #events: GameEvent[] = [];

  readonly content: Content;
  readonly #tick: number;
  readonly #registries: EngineRegistries;

  constructor(state: GameState, content: Content, tick: number, registries: EngineRegistries) {
    this.#state = state;
    this.content = content;
    this.#tick = tick;
    this.#registries = registries;
  }

  get state(): GameState {
    return this.#state;
  }

  get events(): readonly GameEvent[] {
    return this.#events;
  }

  emit(type: string, data: EventData = {}): GameEvent {
    const startsLog = type === CoreEvent.attemptStarted;
    const attemptId = startsLog ? String(data['attemptId']) : this.#state.log.attemptId;
    const seq = startsLog ? 0 : this.#state.log.events.length;
    const event: GameEvent = {
      id: `${logIdOf(this.#state, attemptId)}:${seq}`,
      attemptId,
      seq,
      tick: this.#tick,
      type,
      data,
    };
    this.#state = applyEvent(this.#state, event);
    this.#events.push(event);
    return event;
  }

  random(purpose: string): number {
    const { seed, cursor } = this.#state.rng;
    const value = rngValue(seed, cursor);
    this.emit(CoreEvent.rngDrawn, { purpose, cursor });
    return value;
  }

  evaluate(condition: Condition, scope: EvaluationScope): boolean {
    return evaluate(
      condition,
      { state: this.#state, content: this.content, scope },
      this.#registries.checks,
    );
  }

  applyEffects(effects: readonly EffectSpec[]): void {
    applyEffects(this, effects, this.#registries.effects);
  }
}
