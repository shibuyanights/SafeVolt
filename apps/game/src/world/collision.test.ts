import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  FEET,
  feetBox,
  moveFeet,
  overlapsSolid,
  solidFromLayer,
  TILE,
  type Point,
} from './collision';
import { cornerAssist } from './movement';

/** Builds a grid from rows: `#` solid, `.` free. */
function grid(rows: readonly string[]) {
  const width = rows[0]?.length ?? 0;
  const data = rows.flatMap((row) => [...row].map((c) => (c === '#' ? 1 : 0)));
  return solidFromLayer(data, width, rows.length);
}

// 6 × 5 room: walls all around, one free tile in the bottom wall at x=2 (a door gap).
const room = grid(['######', '#....#', '#....#', '#....#', '##.###']);
const centre = (tx: number, ty: number): Point => ({ x: tx * TILE + 8, y: ty * TILE + 12 });

describe('moveFeet', () => {
  it('moves freely where nothing is in the way', () => {
    expect(moveFeet(centre(2, 2), 3, -2, room)).toEqual({ x: 43, y: 42 });
  });

  it.each([
    ['left', -100, 0, { x: 16 + FEET.halfWidth, y: 44 }],
    ['right', 100, 0, { x: 80 - FEET.halfWidth, y: 44 }],
    ['up', 0, -100, { x: 40, y: 16 + FEET.height }],
  ] as const)('stops flush at a wall to the %s', (_side, dx, dy, expected) => {
    expect(moveFeet(centre(2, 2), dx, dy, room)).toEqual(expected);
  });

  it('stops flush at a wall below (outside the door gap)', () => {
    expect(moveFeet(centre(1, 3), 0, 100, room)).toEqual({ x: 24, y: 64 });
  });

  it('slides along a wall when moving diagonally into it', () => {
    const end = moveFeet(centre(2, 2), -100, -4, room);
    expect(end.x).toBe(16 + FEET.halfWidth);
    expect(end.y).toBeCloseTo(40);
  });

  it('stops in a corner on both axes', () => {
    expect(moveFeet(centre(2, 2), -100, -100, room)).toEqual({
      x: 16 + FEET.halfWidth,
      y: 16 + FEET.height,
    });
  });

  it('passes through a one-tile gap and stops at the closed map edge', () => {
    // Centred on the gap (x 32..48): the feet (10 px) fit through.
    const end = moveFeet({ x: 40, y: 60 }, 0, 100, room);
    expect(end).toEqual({ x: 40, y: 5 * TILE });
  });

  it('does not tunnel through a wall with a huge time step', () => {
    const thin = grid(['#######', '#..#..#', '#######']);
    const end = moveFeet(centre(1, 1), 200, 0, thin);
    expect(end.x).toBe(3 * TILE - FEET.halfWidth);
  });

  it('a step that ends exactly on a tile edge is not a collision', () => {
    const start = { x: 80 - FEET.halfWidth - 3, y: 44 };
    const end = moveFeet(start, 3, 0, room);
    expect(end.x).toBe(80 - FEET.halfWidth);
    expect(overlapsSolid(feetBox(end), room)).toBe(false);
    // …and the next step does not move further.
    expect(moveFeet(end, 0.5, 0, room).x).toBe(80 - FEET.halfWidth);
  });

  it('treats tiles outside the map as solid', () => {
    const open = grid(['...', '...']);
    expect(moveFeet(centre(1, 0), 0, -100, open).y).toBe(FEET.height);
    expect(moveFeet(centre(1, 0), 100, 0, open).x).toBe(3 * TILE - FEET.halfWidth);
  });

  it('extra solid tiles (e.g. a standing NPC) block like collision tiles', () => {
    const data = [0, 0, 0, 0];
    const solid = solidFromLayer(data, 4, 1, (tx) => tx === 2);
    expect(moveFeet(centre(0, 0), 100, 0, solid).x).toBe(2 * TILE - FEET.halfWidth);
  });
});

describe('door edge assistance (counter-check from WP-03)', () => {
  // Walking straight down into the gap, 5 px off-centre: the feet overlap the wall edge.
  const offCentre = { x: 40 - 8 + 2, y: 60 };

  it('without assistance the player snags on the wall edge', () => {
    const end = moveFeet(offCentre, 0, 40, room);
    expect(end.y).toBe(64);
  });

  it('with cornerAssist the player slides into the gap and passes', () => {
    let position: Point = offCentre;
    for (let frame = 0; frame < 60; frame++) {
      let velocity = { vx: 0, vy: 72 };
      const slide = cornerAssist(feetBox(position), velocity, room, TILE, 6);
      if (slide !== 0) velocity = { vx: slide * 72, vy: 0 };
      position = moveFeet(position, velocity.vx / 60, velocity.vy / 60, room);
    }
    expect(position.y).toBe(5 * TILE);
  });
});

describe('property: the feet never end up inside a solid tile', () => {
  const rows = 8;
  const cols = 10;
  const arbitraryGrid = fc
    .array(fc.boolean(), { minLength: rows * cols, maxLength: rows * cols })
    .map((cells) => cells.map((solid) => (solid ? 1 : 0)));

  it('for any grid, free start tile and input sequence', () => {
    fc.assert(
      fc.property(
        arbitraryGrid,
        fc.nat({ max: rows * cols - 1 }),
        fc.array(
          fc.tuple(
            fc.double({ min: -40, max: 40, noNaN: true }),
            fc.double({ min: -40, max: 40, noNaN: true }),
          ),
          { maxLength: 40 },
        ),
        (cells, startIndex, moves) => {
          cells[startIndex] = 0;
          const solid = solidFromLayer(cells, cols, rows);
          let position = centre(startIndex % cols, Math.floor(startIndex / cols));
          for (const [dx, dy] of moves) {
            position = moveFeet(position, dx, dy, solid);
            if (overlapsSolid(feetBox(position), solid)) return false;
          }
          return true;
        },
      ),
      { numRuns: 300 },
    );
  });
});
