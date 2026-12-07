/**
 * Room shell from the Tiled tile layers, as plain data (no Three.js, no DOM): floor tiles,
 * wall slabs, door marks and placeholder blocks. Units are tiles; map x → world x,
 * map y → world z. Wall rule and door marks: `assets/maps/README.md` (WP-19).
 */
import type { Door, Rect, TileLayers } from '@safevolt/schema/tiled';

export interface TileXY {
  readonly x: number;
  readonly y: number;
}

/** Axis-aligned area on the floor in tile units (x0 < x1, z0 < z1). */
export interface Area {
  readonly x0: number;
  readonly z0: number;
  readonly x1: number;
  readonly z1: number;
}

export interface WallSlab extends Area {
  /** Cut down: the wall stands between the camera and the floor (floor north of it). */
  readonly cut: boolean;
}

/** Which wall of the room a door sits in. Only `north` faces the camera. */
export type WallSide = 'north' | 'south' | 'east' | 'west';

export interface DoorShell {
  readonly door: Door;
  readonly side: WallSide;
  /**
   * Door leaf footprint. North wall: closed, in the wall line, full door height.
   * South wall (cut): closed, a low stub like the wall. East/west wall: seen edge-on, so the
   * leaf stands open outside the room, across the wall, its face towards the camera.
   */
  readonly leaf: Area;
  /** The leaf is a low stub (south wall). */
  readonly cut: boolean;
  /** The leaf stands open outside the room (east/west wall). */
  readonly open: boolean;
  /** Extra marks for doors that do not face the camera: threshold and floor mark. */
  readonly threshold: Area | null;
  readonly floorMark: Area | null;
}

export interface RoomShell {
  readonly floor: readonly TileXY[];
  readonly slabs: readonly WallSlab[];
  readonly doors: readonly DoorShell[];
  /** Floor extent plus surrounding slabs and door leaves (for framing the camera). */
  readonly bounds: Area;
}

export interface ShellOptions {
  /** Wall slab thickness in tiles. */
  readonly thickness: number;
}

const tileAt = (layer: readonly number[], tiles: TileLayers, x: number, y: number) =>
  x < 0 || y < 0 || x >= tiles.width || y >= tiles.height ? 0 : (layer[y * tiles.width + x] ?? 0);

export function buildRoomShell(
  tiles: TileLayers,
  doors: readonly Door[],
  { thickness: t }: ShellOptions,
): RoomShell {
  const isWall = (x: number, y: number) => tileAt(tiles.walls, tiles, x, y) > 0;
  const isFloor = (x: number, y: number) => tileAt(tiles.ground, tiles, x, y) > 0 && !isWall(x, y);
  // Door tiles sit in the wall line; the leaf closes them. For the wall rule they count as
  // neither floor nor wall, so no slabs form a niche around them.
  const doorTiles = new Set(doors.map((d) => doorTileKey(d, tiles.tileSize)));
  const isRoomFloor = (x: number, y: number) => isFloor(x, y) && !doorTiles.has(`${x},${y}`);
  /** Floor north of a wall: the wall stands between camera and room. */
  const isCut = (x: number, y: number) => isRoomFloor(x, y - 1);

  const floor: TileXY[] = [];
  for (let y = 0; y < tiles.height; y++)
    for (let x = 0; x < tiles.width; x++) if (isFloor(x, y)) floor.push({ x, y });

  const slabs: WallSlab[] = [];
  // Slabs along the north/south edges of wall tiles, merged along x.
  for (const side of [1, -1] as const) {
    for (let y = 0; y < tiles.height; y++) {
      const edge = (x: number) => isWall(x, y) && isRoomFloor(x, y + side);
      let x = 0;
      while (x < tiles.width) {
        if (!edge(x)) {
          x++;
          continue;
        }
        const cut = isCut(x, y);
        let end = x;
        while (edge(end + 1) && isCut(end + 1, y) === cut) end++;
        // Reach into a corner wall tile so that slabs meet.
        const corner = (cx: number) => isWall(cx, y) && !isRoomFloor(cx, y + side);
        const x0 = corner(x - 1) ? x - t : x;
        const x1 = corner(end + 1) ? end + 1 + t : end + 1;
        const z0 = side === 1 ? y + 1 - t : y;
        slabs.push({ x0, z0, x1, z1: z0 + t, cut });
        x = end + 1;
      }
    }
  }
  // Slabs along the east/west edges of wall tiles, merged along y.
  for (const side of [1, -1] as const) {
    for (let x = 0; x < tiles.width; x++) {
      const edge = (y: number) => isWall(x, y) && isRoomFloor(x + side, y);
      let y = 0;
      while (y < tiles.height) {
        if (!edge(y)) {
          y++;
          continue;
        }
        const cut = isCut(x, y);
        let end = y;
        while (edge(end + 1) && isCut(x, end + 1) === cut) end++;
        const x0 = side === 1 ? x + 1 - t : x;
        slabs.push({ x0, z0: y, x1: x0 + t, z1: end + 1, cut });
        y = end + 1;
      }
    }
  }

  const doorShells = doors.map((door) => doorShell(door, tiles.tileSize, isWall, isFloor, t));

  let bx0 = Infinity;
  let bz0 = Infinity;
  let bx1 = -Infinity;
  let bz1 = -Infinity;
  for (const area of [
    ...floor.map((f) => ({ x0: f.x, z0: f.y, x1: f.x + 1, z1: f.y + 1 })),
    ...slabs,
    ...doorShells.map((d) => d.leaf),
  ]) {
    bx0 = Math.min(bx0, area.x0);
    bz0 = Math.min(bz0, area.z0);
    bx1 = Math.max(bx1, area.x1);
    bz1 = Math.max(bz1, area.z1);
  }
  const bounds =
    floor.length > 0 ? { x0: bx0, z0: bz0, x1: bx1, z1: bz1 } : { x0: 0, z0: 0, x1: 0, z1: 0 };
  return { floor, slabs, doors: doorShells, bounds };
}

function doorTileKey(door: Door, tileSize: number): string {
  const tx = Math.floor((door.x + door.width / 2) / tileSize);
  const ty = Math.floor((door.y + door.height / 2) / tileSize);
  return `${tx},${ty}`;
}

function doorShell(
  door: Door,
  tileSize: number,
  isWall: (x: number, y: number) => boolean,
  isFloor: (x: number, y: number) => boolean,
  t: number,
): DoorShell {
  const tx = Math.floor((door.x + door.width / 2) / tileSize);
  const ty = Math.floor((door.y + door.height / 2) / tileSize);
  const inRow = isWall(tx - 1, ty) || isWall(tx + 1, ty);
  const side: WallSide = inRow
    ? isFloor(tx, ty + 1)
      ? 'north'
      : 'south'
    : isFloor(tx + 1, ty)
      ? 'west'
      : 'east';
  const LEAF = { length: 0.9, depth: 0.08 };
  if (side === 'north') {
    const leaf = { x0: tx, z0: ty + 1 - t, x1: tx + 1, z1: ty + 1 };
    return { door, side, leaf, cut: false, open: false, threshold: null, floorMark: null };
  }
  const threshold: Area = { x0: tx, z0: ty, x1: tx + 1, z1: ty + 1 };
  const inside: TileXY =
    side === 'south'
      ? { x: tx, y: ty - 1 }
      : side === 'west'
        ? { x: tx + 1, y: ty }
        : { x: tx - 1, y: ty };
  const floorMark: Area = {
    x0: inside.x + 0.15,
    z0: inside.y + 0.15,
    x1: inside.x + 0.85,
    z1: inside.y + 0.85,
  };
  if (side === 'south') {
    const leaf = { x0: tx, z0: ty, x1: tx + 1, z1: ty + t };
    return { door, side, leaf, cut: true, open: false, threshold, floorMark };
  }
  // Hinged at the wall line on the north edge of the door tile, swung outwards.
  const hinge = side === 'east' ? tx + t : tx + 1 - t;
  const leaf =
    side === 'east'
      ? { x0: hinge, z0: ty, x1: hinge + LEAF.length, z1: ty + LEAF.depth }
      : { x0: hinge - LEAF.length, z0: ty, x1: hinge, z1: ty + LEAF.depth };
  return { door, side, leaf, cut: false, open: true, threshold, floorMark };
}

/** Rectangles of equal decor tiles (furniture placeholders until WP-20). */
export function decorAreas(tiles: TileLayers): Area[] {
  const seen = new Set<number>();
  const areas: Area[] = [];
  const id = (x: number, y: number) => tileAt(tiles.decor, tiles, x, y);
  for (let y = 0; y < tiles.height; y++) {
    for (let x = 0; x < tiles.width; x++) {
      const value = id(x, y);
      if (value === 0 || seen.has(y * tiles.width + x)) continue;
      let w = 1;
      while (id(x + w, y) === value && !seen.has(y * tiles.width + x + w)) w++;
      let h = 1;
      const rowMatches = (row: number) =>
        Array.from({ length: w }, (_, k) => id(x + k, row) === value).every(Boolean);
      while (rowMatches(y + h)) h++;
      for (let dy = 0; dy < h; dy++)
        for (let dx = 0; dx < w; dx++) seen.add((y + dy) * tiles.width + x + dx);
      areas.push({ x0: x, z0: y, x1: x + w, z1: y + h });
    }
  }
  return areas;
}

/** A Tiled rectangle in pixels as an area in tiles. */
export function areaOf(rect: Rect, tileSize: number): Area {
  return {
    x0: rect.x / tileSize,
    z0: rect.y / tileSize,
    x1: (rect.x + rect.width) / tileSize,
    z1: (rect.y + rect.height) / tileSize,
  };
}
