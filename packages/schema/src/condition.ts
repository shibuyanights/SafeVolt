/**
 * Condition and effect DSL (QUEST_ENGINE.md §2–3) as Zod schemas. Annotated with the
 * core's own types (no casts): if schema and engine drift apart, this file stops compiling.
 */
import type { Condition as CoreCondition, Effect as CoreEffect } from '@safevolt/core';
import { z } from 'zod';
import { Scalar, ScalarOrList } from './common.ts';

const Where = z.record(z.string(), ScalarOrList);
const EventMatcher = z.strictObject({ event: z.string().min(1), where: Where.exactOptional() });
const EventRef = z.union([z.string().min(1), EventMatcher]);
const FactKey = z.string().min(1);

export const Condition: z.ZodType<CoreCondition> = z.lazy(() =>
  z.union([
    z.strictObject({ fact: FactKey, eq: Scalar }),
    z.strictObject({ fact: FactKey, neq: Scalar }),
    z.strictObject({ fact: FactKey, gte: z.number() }),
    z.strictObject({ fact: FactKey, lte: z.number() }),
    z.strictObject({ fact: FactKey, in: z.array(Scalar) }),
    z.strictObject({ count: EventMatcher, eq: Scalar }),
    z.strictObject({ count: EventMatcher, neq: Scalar }),
    z.strictObject({ count: EventMatcher, gte: z.number() }),
    z.strictObject({ count: EventMatcher, lte: z.number() }),
    z.strictObject({ count: EventMatcher, in: z.array(Scalar) }),
    z.strictObject({
      event: z.string().min(1),
      where: Where.exactOptional(),
      after: EventRef.exactOptional(),
      before: EventRef.exactOptional(),
    }),
    z.strictObject({
      check: z.string().min(1),
      args: z.record(z.string(), ScalarOrList).exactOptional(),
    }),
    z.strictObject({ all: z.array(Condition) }),
    z.strictObject({ any: z.array(Condition) }),
    z.strictObject({ not: Condition }),
  ]),
);

export const Effect: z.ZodType<CoreEffect> = z.union([
  z.strictObject({ set: z.string().min(1), to: Scalar }),
  z.strictObject({ add_finding: z.string().min(1) }),
  z.strictObject({
    emit: z.string().min(1),
    data: z.record(z.string(), ScalarOrList).exactOptional(),
  }),
]);
