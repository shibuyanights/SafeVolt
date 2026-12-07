import { MapError, parseRoomMap } from '@safevolt/schema';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { repoRoot } from './helpers';

const officeMap: unknown = JSON.parse(
  readFileSync(join(repoRoot, 'assets/maps/office.json'), 'utf8'),
);

type Prop = { name: string; type: string; value: string | boolean | number };
const prop = (name: string, value: string): Prop => ({ name, type: 'string', value });
const tileLayer = (name: string, tiles = 12) => ({
  name,
  type: 'tilelayer',
  data: Array<number>(tiles).fill(0),
});

function mapWith(objects: unknown[], overrides: Record<string, unknown> = {}) {
  return {
    width: 4,
    height: 3,
    tilewidth: 16,
    tileheight: 16,
    properties: [prop('room', 'room.test')],
    layers: [
      tileLayer('ground'),
      tileLayer('walls'),
      tileLayer('collision'),
      { name: 'entities', type: 'objectgroup', objects },
    ],
    ...overrides,
  };
}

const spawn = (id: string, x = 8, y = 14) => ({
  id: 1,
  x,
  y,
  width: 0,
  height: 0,
  point: true,
  properties: [prop('spawn', id)],
});

describe('parseRoomMap', () => {
  it('reads the office map', () => {
    const map = parseRoomMap(officeMap);
    expect(map.room).toBe('room.office');
    expect(map.widthPx).toBe(12 * 16);
    expect(map.heightPx).toBe(9 * 16);
    expect(map.tiles).toMatchObject({ width: 12, height: 9, tileSize: 16 });
    expect(map.tiles.collision).toHaveLength(12 * 9);
    expect(map.tiles.walls.slice(0, 12).every((id) => id > 0)).toBe(true);
    expect(Object.keys(map.spawns).sort()).toEqual(['default', 'room.corridor']);
    expect(map.doors).toEqual([
      {
        x: 176,
        y: 80,
        width: 16,
        height: 16,
        to: 'room.corridor',
        spawn: null,
        ref: 'door.office',
      },
    ]);
    expect(map.entities).toEqual([
      { x: 176, y: 80, width: 16, height: 16, ref: 'door.office', type: 'door' },
    ]);
  });

  it('reads doors with explicit spawn, slots and plain entities', () => {
    const map = parseRoomMap(
      mapWith([
        spawn('default'),
        {
          id: 2,
          x: 0,
          y: 16,
          width: 16,
          height: 16,
          properties: [prop('door_to', 'room.b'), prop('spawn', 'side')],
        },
        { id: 3, x: 32, y: 16, width: 16, height: 16, properties: [prop('slot', 'test.s1')] },
        { id: 4, x: 48, y: 0, width: 16, height: 16, properties: [prop('ref', 'shelf.left')] },
      ]),
    );
    expect(map.doors[0]).toMatchObject({ to: 'room.b', spawn: 'side', ref: null });
    expect(map.spawns).toEqual({ default: { x: 8, y: 14 } });
    expect(map.slots).toEqual([{ x: 32, y: 16, width: 16, height: 16, slot: 'test.s1' }]);
    expect(map.entities).toEqual([
      { x: 48, y: 0, width: 16, height: 16, ref: 'shelf.left', type: 'shelf' },
    ]);
  });

  it('reads furniture objects with model, rotation and elevation (WP-20)', () => {
    const furniture = (id: number, properties: Prop[]) => ({
      id,
      x: 16,
      y: 16,
      width: 32,
      height: 16,
      properties,
    });
    const intProp = (name: string, value: number) => ({ name, type: 'int', value });
    const map = parseRoomMap(
      mapWith([
        spawn('default'),
        furniture(2, [prop('model', 'desk')]),
        furniture(3, [
          prop('model', 'computer_screen'),
          intProp('rotation', 90),
          { name: 'elevation', type: 'float', value: 0.85 },
        ]),
      ]),
    );
    expect(map.furniture).toEqual([
      { x: 16, y: 16, width: 32, height: 16, model: 'desk', rotation: 0, elevation: 0 },
      {
        x: 16,
        y: 16,
        width: 32,
        height: 16,
        model: 'computer_screen',
        rotation: 90,
        elevation: 0.85,
      },
    ]);
    expect(map.entities).toEqual([]);
  });

  it.each<[string, unknown, RegExp]>([
    ['no object', 'x', /not an object/],
    ['missing room', mapWith([spawn('default')], { properties: [] }), /"room" missing/],
    [
      'missing layer',
      mapWith([spawn('default')], { layers: [tileLayer('ground')] }),
      /"walls" missing/,
    ],
    ['missing default spawn', mapWith([spawn('side')]), /"default" missing/],
    [
      'the removed decor layer',
      mapWith([spawn('default')], {
        layers: [
          tileLayer('ground'),
          tileLayer('walls'),
          tileLayer('decor'),
          tileLayer('collision'),
          { name: 'entities', type: 'objectgroup', objects: [spawn('default')] },
        ],
      }),
      /"decor" gibt es nicht mehr/,
    ],
    [
      'a furniture rotation other than 0/90/180/270',
      mapWith([
        spawn('default'),
        {
          id: 9,
          x: 0,
          y: 0,
          properties: [prop('model', 'desk'), { name: 'rotation', type: 'int', value: 45 }],
        },
      ]),
      /rotation 45/,
    ],
    [
      'model together with ref',
      mapWith([
        spawn('default'),
        { id: 9, x: 0, y: 0, properties: [prop('model', 'desk'), prop('ref', 'door.x')] },
      ]),
      /model steht allein/,
    ],
    [
      'a tile layer of the wrong size',
      mapWith([spawn('default')], {
        layers: [
          tileLayer('ground', 11),
          tileLayer('walls'),
          tileLayer('collision'),
          { name: 'entities', type: 'objectgroup', objects: [] },
        ],
      }),
      /"ground" must have 12 tiles/,
    ],
    ['tiles other than 16 px', mapWith([spawn('default')], { tilewidth: 32 }), /16 × 16 px/],
    ['duplicate spawn', mapWith([spawn('default'), spawn('default')]), /defined twice/],
    [
      'object without convention',
      mapWith([spawn('default'), { id: 9, x: 0, y: 0, properties: [] }]),
      /none of ref/,
    ],
    [
      'ref without type prefix',
      mapWith([spawn('default'), { id: 9, x: 0, y: 0, properties: [prop('ref', 'door')] }]),
      /type prefix/,
    ],
  ])('rejects %s', (_label, source, message) => {
    expect(() => parseRoomMap(source)).toThrow(MapError);
    expect(() => parseRoomMap(source)).toThrow(message);
  });
});
