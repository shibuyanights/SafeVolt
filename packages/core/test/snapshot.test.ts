import { describe, expect, it } from 'vitest';
import { canonicalJson, hashState, parseSave, serializeSave, step } from '../src';
import { ATTEMPT_A, content, initialState } from './helpers';

const played = () => {
  let state = initialState();
  state = step(state, { type: 'enter_room', room: 'room.a' }, content).state;
  state = step(
    state,
    { type: 'start_attempt', attemptId: ATTEMPT_A, missionId: 'm', seed: 3 },
    content,
  ).state;
  return step(state, { type: 'enter_room', room: 'room.b' }, content).state;
};

describe('serializeSave / parseSave', () => {
  it('round-trips the full state including the log', () => {
    const state = played();
    expect(parseSave(serializeSave(state), content)).toEqual({ ok: true, state });
  });

  it.each([
    '',
    'not json',
    '{}',
    '[]',
    '{"format":"safevolt-save","saveVersion":1,"contentVersion":"test-1"}',
  ])('reports corrupt saves: %j', (text) => {
    expect(parseSave(text, content)).toEqual({ ok: false, reason: 'corrupt' });
  });

  it('refuses another save version', () => {
    const text = serializeSave({ ...played(), meta: { ...played().meta, saveVersion: 0 } });
    expect(parseSave(text, content)).toEqual({ ok: false, reason: 'save_version' });
  });

  it('refuses another content version (restart instead of migration)', () => {
    expect(parseSave(serializeSave(played()), { ...content, version: 'test-2' })).toEqual({
      ok: false,
      reason: 'content_version',
    });
  });
});

describe('canonicalJson / hashState', () => {
  it('ignores key order', () => {
    expect(canonicalJson({ b: 1, a: { d: [2, { y: 1, x: 2 }], c: null } })).toBe(
      '{"a":{"c":null,"d":[2,{"x":2,"y":1}]},"b":1}',
    );
  });

  it('is stable and sensitive to changes', () => {
    const state = played();
    expect(hashState(state)).toBe(hashState(JSON.parse(JSON.stringify(state)) as typeof state));
    expect(hashState(state)).toMatch(/^[0-9a-f]{14}$/);
    expect(hashState({ ...state, facts: { x: 1 } })).not.toBe(hashState(state));
  });
});
