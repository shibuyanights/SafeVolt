import type { Door, TileLayers } from '@safevolt/schema/tiled';
import { describe, expect, it } from 'vitest';
import { loadGameContent } from '../content';
import { buildRoomShell, decorAreas, type Area } from './roomShell';

/**
 * Builds tile layers from rows: `#` wall, `.` floor, `D` door gap (floor, no wall),
 * `d` decor on floor.
 */
function layers(rows: readonly string[]): TileLayers {
  const width = rows[0]?.length ?? 0;
  const cells = rows.flatMap((row) => [...row]);
  return {
    width,
    height: rows.length,
    tileSize: 16,
    ground: cells.map((c) => (c === '#' ? 0 : 1)),
    walls: cells.map((c) => (c === '#' ? 4 : 0)),
    decor: cells.map((c) => (c === 'd' ? 7 : 0)),
    collision: cells.map((c) => (c === '#' || c === 'd' ? 9 : 0)),
  };
}

const door = (tx: number, ty: number, to = 'room.x'): Door => ({
  x: tx * 16,
  y: ty * 16,
  width: 16,
  height: 16,
  to,
  spawn: null,
  ref: null,
});

const T = 0.25;
const contains = (outer: Area, inner: Area) =>
  inner.x0 >= outer.x0 && inner.x1 <= outer.x1 && inner.z0 >= outer.z0 && inner.z1 <= outer.z1;

describe('buildRoomShell: wall rule', () => {
  // A 3 × 2 room with walls all around.
  const room = layers(['#####', '#...#', '#...#', '#####']);
  const shell = buildRoomShell(room, [], { thickness: T });

  it('floor is every ground tile without a wall', () => {
    expect(shell.floor).toHaveLength(6);
  });

  it('north wall: one full-height slab on the inner edge, reaching into the corners', () => {
    expect(shell.slabs).toContainEqual({ x0: 1 - T, z0: 1 - T, x1: 4 + T, z1: 1, cut: false });
  });

  it('south wall (floor north of it) is cut down', () => {
    expect(shell.slabs).toContainEqual({ x0: 1 - T, z0: 3, x1: 4 + T, z1: 3 + T, cut: true });
  });

  it('side walls are full height slabs on their inner edges', () => {
    expect(shell.slabs).toContainEqual({ x0: 1 - T, z0: 1, x1: 1, z1: 3, cut: false });
    expect(shell.slabs).toContainEqual({ x0: 4, z0: 1, x1: 4 + T, z1: 3, cut: false });
    expect(shell.slabs).toHaveLength(4);
  });

  it('bounds cover floor and slabs', () => {
    expect(shell.bounds).toEqual({ x0: 1 - T, z0: 1 - T, x1: 4 + T, z1: 3 + T });
  });

  it('a thick (two-tile) wall only gets a slab on the edge facing the floor', () => {
    const thick = buildRoomShell(layers(['####', '####', '#..#', '####']), [], { thickness: T });
    const north = thick.slabs.filter((s) => s.z1 <= 2);
    expect(north).toEqual([{ x0: 1 - T, z0: 2 - T, x1: 3 + T, z1: 2, cut: false }]);
  });
});

describe('buildRoomShell: doors', () => {
  const rows = ['###D###', '#.....#', 'D.....D', '#.....#', '###D###'];
  const shell = buildRoomShell(
    layers(rows),
    [door(3, 0, 'n'), door(3, 4, 's'), door(0, 2, 'w'), door(6, 2, 'e')],
    { thickness: T },
  );
  const byTarget = (to: string) => shell.doors.find((d) => d.door.to === to);

  it('classifies the wall side of each door', () => {
    expect(['n', 's', 'w', 'e'].map((to) => byTarget(to)?.side)).toEqual([
      'north',
      'south',
      'west',
      'east',
    ]);
  });

  it('a door in the north wall faces the camera: full-height leaf, no extra marks', () => {
    expect(byTarget('n')).toMatchObject({
      cut: false,
      threshold: null,
      floorMark: null,
      leaf: { x0: 3, z0: 1 - T, x1: 4, z1: 1 },
    });
  });

  it('a door in the cut south wall has a cut leaf, a threshold and a floor mark inside', () => {
    const south = byTarget('s');
    expect(south?.cut).toBe(true);
    expect(south?.leaf).toEqual({ x0: 3, z0: 4, x1: 4, z1: 4 + T });
    expect(south?.threshold).toEqual({ x0: 3, z0: 4, x1: 4, z1: 5 });
    expect(south?.floorMark && contains({ x0: 3, z0: 3, x1: 4, z1: 4 }, south.floorMark)).toBe(
      true,
    );
  });

  it('every door outside the north wall has threshold and floor mark', () => {
    for (const d of shell.doors.filter((d) => d.side !== 'north')) {
      expect(d.threshold, d.door.to).not.toBeNull();
      expect(d.floorMark, d.door.to).not.toBeNull();
    }
    expect(
      byTarget('w')?.floorMark &&
        contains({ x0: 1, z0: 2, x1: 2, z1: 3 }, byTarget('w')!.floorMark!),
    ).toBe(true);
    expect(
      byTarget('e')?.floorMark &&
        contains({ x0: 5, z0: 2, x1: 6, z1: 3 }, byTarget('e')!.floorMark!),
    ).toBe(true);
  });

  it('doors in side walls stand open outside the room, across the wall line', () => {
    const west = byTarget('w');
    const east = byTarget('e');
    expect(west).toMatchObject({ open: true, cut: false });
    expect(east).toMatchObject({ open: true, cut: false });
    expect(west?.leaf.x1).toBeCloseTo(1 - T);
    expect(west?.leaf.x0).toBeLessThan(1 - T);
    expect(east?.leaf.x0).toBeCloseTo(6 + T);
    expect(east?.leaf.x1).toBeGreaterThan(6 + T);
  });

  it('no slabs form a niche around a door tile', () => {
    // Slabs touching the north door tile (x 3..4, z 0..1) from the side would be a niche.
    const niche = shell.slabs.filter((s) => s.z0 < 1 && s.x0 < 4 && s.x1 > 3);
    expect(niche).toEqual([]);
  });

  it('the wall slabs leave the door gap open', () => {
    const southSlabs = shell.slabs.filter((s) => s.cut && s.z0 === 4);
    for (const slab of southSlabs) expect(slab.x1 <= 3 || slab.x0 >= 4).toBe(true);
  });
});

describe('the real maps', () => {
  const game = loadGameContent();

  it('every door outside a north wall gets a threshold and a floor mark', () => {
    for (const [id, { map }] of Object.entries(game.world.rooms)) {
      const shell = buildRoomShell(map.tiles, map.doors, { thickness: T });
      expect(shell.doors, id).toHaveLength(map.doors.length);
      for (const d of shell.doors) {
        if (d.side === 'north') continue;
        expect(d.threshold, `${id} → ${d.door.to}`).not.toBeNull();
        expect(d.floorMark, `${id} → ${d.door.to}`).not.toBeNull();
      }
    }
  });

  it('the storage door is in the cut south wall', () => {
    const { map } = game.world.rooms['room.storage']!;
    const shell = buildRoomShell(map.tiles, map.doors, { thickness: T });
    expect(shell.doors[0]?.side).toBe('south');
    expect(shell.doors[0]?.cut).toBe(true);
  });
});

describe('decorAreas', () => {
  it('merges equal decor tiles into rectangles', () => {
    const areas = decorAreas(layers(['#####', '#dd.#', '#dd.#', '#..d#', '#####']));
    expect(areas).toEqual([
      { x0: 1, z0: 1, x1: 3, z1: 3 },
      { x0: 3, z0: 3, x1: 4, z1: 4 },
    ]);
  });
});
