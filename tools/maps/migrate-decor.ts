/**
 * One-time migration to the 3D map convention (WP-20): the tile layer `decor` is removed,
 * furniture becomes objects with `model` / `rotation` / `elevation` in the layer `entities`.
 * Collision of the former decor tiles is cleared first, then every furniture footprint gets
 * collision tiles (furniture may stand elsewhere than the old decor). Idempotent: a map without `decor` is
 * left untouched. Kept as a record of how the maps were converted; the maps are edited in
 * Tiled from now on.
 *
 *   node tools/maps/migrate-decor.ts assets/maps/*.json tools/content/fixtures/**\/test.json
 */
import { readFileSync, writeFileSync } from 'node:fs';

interface Item {
  /** Footprint in tiles: [x, y, width, height]. */
  readonly at: readonly [number, number, number, number];
  readonly model: string;
  readonly rotation?: 0 | 90 | 180 | 270;
  readonly elevation?: number;
  readonly name: string;
}

/** Furniture per room, replacing the former decor tiles (and a few new pieces). */
const LAYOUT: Readonly<Record<string, readonly Item[]>> = {
  'room.storage': [
    { at: [1, 2, 1, 1], model: 'bookcase_open', name: 'Regal offen links' },
    { at: [2, 2, 1, 1], model: 'bookcase_open', name: 'Regal offen' },
    { at: [5, 2, 2, 1], model: 'bookcase_closed_wide', name: 'Regal breit' },
    { at: [9, 2, 1, 1], model: 'bookcase_closed_doors', name: 'Regal mit Türen' },
    { at: [10, 2, 1, 1], model: 'bookcase_closed_doors', name: 'Regal mit Türen rechts' },
    { at: [2, 5, 1, 1], model: 'kitchen_cabinet', rotation: 180, name: 'Unterschrank' },
    { at: [3, 5, 1, 1], model: 'kitchen_cabinet', rotation: 180, name: 'Unterschrank' },
    { at: [2, 6, 1, 1], model: 'kitchen_cabinet', name: 'Unterschrank' },
    { at: [3, 6, 1, 1], model: 'kitchen_cabinet', name: 'Unterschrank' },
  ],
  'room.office': [
    // Desk with screen against the north wall: the screen reaches 1.5 (taller than the figure).
    { at: [2, 2, 2, 1], model: 'desk', name: 'Pult' },
    { at: [2, 2, 2, 1], model: 'computer_screen', elevation: 0.85, name: 'Bildschirm' },
    { at: [2, 3, 2, 1], model: 'desk_chair', rotation: 180, name: 'Stuhl' },
    { at: [8, 3, 1, 1], model: 'kitchen_cabinet', rotation: 90, name: 'Unterschrank' },
    { at: [8, 4, 1, 1], model: 'kitchen_cabinet', rotation: 90, name: 'Unterschrank' },
    { at: [3, 7, 2, 1], model: 'side_table_drawers', rotation: 180, name: 'Kommode' },
    { at: [10, 2, 1, 1], model: 'coat_rack_standing', name: 'Garderobe' },
  ],
  'room.corridor': [
    { at: [3, 2, 1, 1], model: 'coat_rack_standing', name: 'Garderobe' },
    { at: [15, 2, 2, 1], model: 'side_table', name: 'Beistelltisch' },
  ],
};

const COLLISION_TILE = 9;
const TILE = 16;

interface Layer {
  id: number;
  name: string;
  type: string;
  data?: number[];
  objects?: Record<string, unknown>[];
}

interface TiledMap {
  width: number;
  nextobjectid: number;
  properties?: { name: string; value: unknown }[];
  layers: Layer[];
}

function migrate(file: string): string {
  const map = JSON.parse(readFileSync(file, 'utf8')) as TiledMap;
  const decor = map.layers.find((layer) => layer.name === 'decor');
  if (!decor) return 'schon migriert';
  const room = map.properties?.find((p) => p.name === 'room')?.value;
  const layout = typeof room === 'string' ? LAYOUT[room] : undefined;
  if (!layout && decor.data?.some((id) => id !== 0)) {
    throw new Error(`${file}: decor ist nicht leer und für ${String(room)} gibt es kein LAYOUT`);
  }
  map.layers = map.layers.filter((layer) => layer !== decor);
  const collision = map.layers.find((layer) => layer.name === 'collision');
  const entities = map.layers.find((layer) => layer.name === 'entities');
  if (!collision?.data || !entities?.objects) throw new Error(`${file}: Layer fehlen`);
  decor.data?.forEach((id, index) => {
    if (id !== 0) collision.data![index] = 0;
  });
  for (const item of layout ?? []) {
    const [x, y, w, h] = item.at;
    for (let ty = y; ty < y + h; ty++)
      for (let tx = x; tx < x + w; tx++) collision.data[ty * map.width + tx] = COLLISION_TILE;
    const properties: { name: string; type: string; value: unknown }[] = [
      { name: 'model', type: 'string', value: item.model },
    ];
    if (item.rotation) properties.push({ name: 'rotation', type: 'int', value: item.rotation });
    if (item.elevation)
      properties.push({ name: 'elevation', type: 'float', value: item.elevation });
    entities.objects.push({
      id: map.nextobjectid++,
      name: item.name,
      type: '',
      x: x * TILE,
      y: y * TILE,
      width: w * TILE,
      height: h * TILE,
      rotation: 0,
      visible: true,
      properties,
    });
  }
  writeFileSync(file, JSON.stringify(map));
  return `migriert (${layout?.length ?? 0} Möbel)`;
}

for (const file of process.argv.slice(2)) console.log(`${file}: ${migrate(file)}`);
