/**
 * Reads a Tiled JSON map according to the project convention (assets/maps/README.md).
 * Pure: no rendering. The tile layers are passed on as plain id grids (the 3D view builds
 * floor, walls and collision from them); everything with meaning (spawns, doors,
 * entities, slots) comes from here. Checked by `pnpm content:check`,
 * read at build time into the content bundle.
 */

export const TILE_LAYERS = ['ground', 'walls', 'decor', 'collision'] as const;
export const OBJECT_LAYER = 'entities';
export const DEFAULT_SPAWN = 'default';
/** Tile size in pixels; the view and the collision rely on it. */
export const TILE_SIZE = 16;

export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface Spawn {
  readonly x: number;
  readonly y: number;
}

export interface Door extends Rect {
  readonly to: string;
  /** Spawn ID in the target room; `null` means "the room I come from". */
  readonly spawn: string | null;
  readonly ref: string | null;
}

export interface Entity extends Rect {
  readonly ref: string;
  /** First segment of `ref`: `door.storage` -> `door`. */
  readonly type: string;
}

/** The tile layers as row-major id grids (0 = empty), `width × height` tiles. */
export interface TileLayers {
  readonly width: number;
  readonly height: number;
  readonly tileSize: number;
  readonly ground: readonly number[];
  readonly walls: readonly number[];
  readonly decor: readonly number[];
  readonly collision: readonly number[];
}

export interface Slot extends Rect {
  readonly slot: string;
}

export interface RoomMap {
  readonly room: string;
  readonly widthPx: number;
  readonly heightPx: number;
  readonly spawns: Readonly<Record<string, Spawn>>;
  readonly doors: readonly Door[];
  readonly entities: readonly Entity[];
  readonly slots: readonly Slot[];
  readonly tiles: TileLayers;
}

export class MapError extends Error {
  override readonly name = 'MapError';
}

type Json = Record<string, unknown>;

/** Throws a `MapError` listing all convention problems. */
export function parseRoomMap(source: unknown, label = 'map'): RoomMap {
  const { map, problems } = readRoomMap(source);
  if (!map) throw new MapError(`${label}: ${problems.join('; ')}`);
  return map;
}

/** Reads a map; `map` is `null` if the convention is violated (see `problems`). */
export function readRoomMap(source: unknown): { map: RoomMap | null; problems: string[] } {
  const problems: string[] = [];
  const map = asRecord(source);
  if (!map) return { map: null, problems: ['not an object'] };

  const room = property(map, 'room');
  if (typeof room !== 'string' || room === '') problems.push('map property "room" missing');

  const layers = Array.isArray(map['layers']) ? map['layers'].map(asRecord) : [];
  const layerNamed = (name: string) => layers.find((layer) => layer?.['name'] === name);
  for (const name of TILE_LAYERS) {
    if (layerNamed(name)?.['type'] !== 'tilelayer') problems.push(`tile layer "${name}" missing`);
  }
  const entitiesLayer = layerNamed(OBJECT_LAYER);
  if (entitiesLayer?.['type'] !== 'objectgroup')
    problems.push(`object layer "${OBJECT_LAYER}" missing`);

  const spawns: Record<string, Spawn> = {};
  const doors: Door[] = [];
  const entities: Entity[] = [];
  const slots: Slot[] = [];
  const objects = Array.isArray(entitiesLayer?.['objects']) ? entitiesLayer['objects'] : [];

  for (const raw of objects) {
    const object = asRecord(raw);
    if (!object) continue;
    const id = String(object['id']);
    const rect = {
      x: num(object['x']),
      y: num(object['y']),
      width: num(object['width']),
      height: num(object['height']),
    };
    const spawn = property(object, 'spawn');
    const doorTo = property(object, 'door_to');
    const ref = property(object, 'ref');
    const slot = property(object, 'slot');

    if (typeof doorTo === 'string') {
      doors.push({
        ...rect,
        to: doorTo,
        spawn: typeof spawn === 'string' ? spawn : null,
        ref: typeof ref === 'string' ? ref : null,
      });
    } else if (typeof spawn === 'string') {
      if (spawns[spawn]) problems.push(`spawn "${spawn}" defined twice`);
      spawns[spawn] = { x: rect.x, y: rect.y };
    }
    if (typeof ref === 'string') {
      const [type] = ref.split('.');
      if (!type || !ref.includes('.'))
        problems.push(`object ${id}: ref "${ref}" needs a type prefix`);
      else entities.push({ ...rect, ref, type });
    }
    if (typeof slot === 'string') slots.push({ ...rect, slot });
    if (doorTo === undefined && spawn === undefined && ref === undefined && slot === undefined) {
      problems.push(`object ${id}: none of ref, slot, door_to, spawn`);
    }
  }
  if (!spawns[DEFAULT_SPAWN]) problems.push(`spawn "${DEFAULT_SPAWN}" missing`);

  const width = num(map['width']);
  const height = num(map['height']);
  const grid = (name: (typeof TILE_LAYERS)[number]) => {
    const layer = layerNamed(name);
    const data = layer?.['data'];
    const ids = Array.isArray(data) ? data.map((id) => (typeof id === 'number' ? id : 0)) : [];
    if (layer && ids.length !== width * height)
      problems.push(`tile layer "${name}" must have ${width * height} tiles`);
    return ids;
  };
  if (num(map['tilewidth']) !== TILE_SIZE || num(map['tileheight']) !== TILE_SIZE)
    problems.push(`tiles must be ${TILE_SIZE} × ${TILE_SIZE} px`);
  const tiles: TileLayers = {
    width,
    height,
    tileSize: num(map['tilewidth']),
    ground: grid('ground'),
    walls: grid('walls'),
    decor: grid('decor'),
    collision: grid('collision'),
  };

  if (problems.length > 0 || typeof room !== 'string') return { map: null, problems };
  const roomMap: RoomMap = {
    room,
    widthPx: num(map['width']) * num(map['tilewidth']),
    heightPx: num(map['height']) * num(map['tileheight']),
    spawns,
    doors,
    entities,
    slots,
    tiles,
  };
  return { map: roomMap, problems };
}

function asRecord(value: unknown): Json | undefined {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Json)
    : undefined;
}

/** Tiled custom properties: `[{ name, type, value }]`. */
function property(owner: Json, name: string): unknown {
  const list = owner['properties'];
  if (!Array.isArray(list)) return undefined;
  return list.map(asRecord).find((entry) => entry?.['name'] === name)?.['value'];
}

function num(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}
