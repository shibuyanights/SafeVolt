import { describe, expect, it } from 'vitest';
import { HeldKeys } from './keys';

describe('HeldKeys', () => {
  it('maps arrows and WASD to directions', () => {
    const keys = new HeldKeys();
    keys.press('ArrowUp');
    keys.press('KeyD');
    expect(keys.directions()).toEqual({ up: true, down: false, left: false, right: true });
  });

  it('releases a key on keyup', () => {
    const keys = new HeldKeys();
    keys.press('ArrowLeft');
    keys.release('ArrowLeft');
    expect(keys.directions().left).toBe(false);
  });

  it('a direction stays held while one of its keys is still down', () => {
    const keys = new HeldKeys();
    keys.press('ArrowUp');
    keys.press('KeyW');
    keys.release('ArrowUp');
    expect(keys.directions().up).toBe(true);
  });

  it('clear() (focus lost, tab hidden) resets every held key', () => {
    const keys = new HeldKeys();
    for (const code of ['ArrowUp', 'KeyA', 'ShiftLeft']) keys.press(code);
    keys.clear();
    expect(keys.size).toBe(0);
    expect(keys.directions()).toEqual({ up: false, down: false, left: false, right: false });
  });

  it('a keyup that arrives after clear() is harmless', () => {
    const keys = new HeldKeys();
    keys.press('KeyS');
    keys.clear();
    keys.release('KeyS');
    expect(keys.size).toBe(0);
  });
});
