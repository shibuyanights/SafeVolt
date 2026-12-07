import { describe, expect, it } from 'vitest';
import { loadGameContent } from '../content';
import { worldConfig } from '../worldConfig';
import { PALETTE_ROLES, resolvePalette } from './config';

const { world } = loadGameContent();

describe('palette roles (assets/models/palette.yaml, WP-20)', () => {
  it('every role of the room shell resolves to a palette colour', () => {
    const palette = resolvePalette(worldConfig.paletteRoles, world.colors);
    for (const role of PALETTE_ROLES) expect(palette[role]).toBeTypeOf('number');
  });

  it('no role of the room shell uses a signal colour', () => {
    for (const role of PALETTE_ROLES) {
      expect(world.colors[worldConfig.paletteRoles[role]]?.signal, role).not.toBe(true);
    }
  });

  it('refuses a signal colour and an unknown name', () => {
    const roles = { ...worldConfig.paletteRoles, door: 'signal_red' };
    expect(() => resolvePalette(roles, world.colors)).toThrow(/signal colour/);
    expect(() =>
      resolvePalette({ ...worldConfig.paletteRoles, floor: 'nope' }, world.colors),
    ).toThrow(/unknown colour/);
  });
});
