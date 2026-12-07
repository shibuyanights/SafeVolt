import { describe, expect, it } from 'vitest';
import {
  adaptSaveToContent,
  canonicalJson,
  hashState,
  parseSave,
  serializeSave,
  step,
  type Content,
} from '../src';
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

  it('reports another content version and hands out the saved state', () => {
    const state = played();
    expect(parseSave(serializeSave(state), { ...content, version: 'test-2' })).toEqual({
      ok: false,
      reason: 'content_version',
      state,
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

describe('adaptSaveToContent (development only)', () => {
  const inspected = () => {
    let state = played();
    state = step(state, { type: 'enter_room', room: 'room.start' }, content).state;
    state = step(state, { type: 'inspect', target: 'crate.here' }, content).state;
    return step(state, { type: 'inspect', target: 'crate.here', point: 'lid' }, content).state;
  };

  it('keeps what still fits and takes the new content version', () => {
    const state = inspected();
    const next: Content = { ...content, version: 'test-2' };
    const adapted = adaptSaveToContent(state, next);
    expect(adapted.meta.contentVersion).toBe('test-2');
    expect(adapted.objects['crate.here']).toEqual(state.objects['crate.here']);
    expect(adapted.player).toEqual(state.player);
    expect(adapted.log).toBe(state.log);
  });

  it('adds new objects, drops removed ones, closes views on them, leaves unknown rooms', () => {
    const state = inspected();
    const others = Object.fromEntries(
      Object.entries(content.objects).filter(([ref]) => ref !== 'crate.here'),
    );
    const next: Content = {
      ...content,
      version: 'test-2',
      rooms: content.rooms
        .filter((room) => room.id !== 'room.start')
        .concat({ id: 'room.new', start: true }),
      objects: { ...others, 'crate.new': { type: 'crate', rooms: ['room.a'] } },
    };
    const adapted = adaptSaveToContent(state, next);
    expect(Object.keys(adapted.objects).sort()).toEqual(['crate.away', 'crate.new', 'sign.here']);
    expect(adapted.objects['crate.new']).toEqual({ variant: 'ok', inspected: {} });
    expect(adapted.player).toEqual({ room: 'room.new', view: null });
  });

  it('resets an object whose variant no longer exists', () => {
    const state = inspected();
    const crate = content.objectTypes['crate'];
    if (!crate) throw new Error('crate type missing');
    const next: Content = {
      ...content,
      version: 'test-2',
      objectTypes: {
        ...content.objectTypes,
        crate: { ...crate, variants: { fine: { lid: 'ok', body: 'ok' } }, defaultVariant: 'fine' },
      },
    };
    expect(adaptSaveToContent(state, next).objects['crate.here']).toEqual({
      variant: 'fine',
      inspected: {},
    });
  });
});
