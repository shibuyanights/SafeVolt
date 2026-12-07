/**
 * Three.js meshes for one room, built from the pure room shell (../world/roomShell.ts).
 * Everything created here belongs to the room and is released by `dispose()` when the
 * room changes: geometries, materials and textures (WP-19).
 */
import type { RoomMap } from '@safevolt/schema/tiled';
import * as THREE from 'three';
import type { World } from '../world/config';
import { areaOf, buildRoomShell, type Area, type RoomShell } from '../world/roomShell';
import { yawOf, type Allocator, type ModelLibrary } from './models';
import { toonMaterial } from './toon';

/** A content object in the world: its model, named parts and own materials (focus glow). */
export interface EntityMesh {
  readonly ref: string;
  readonly root: THREE.Object3D;
  readonly parts: ReadonlyMap<string, readonly THREE.Object3D[]>;
  readonly materials: readonly THREE.MeshToonMaterial[];
}

export interface RoomScene {
  readonly id: string;
  readonly map: RoomMap;
  readonly shell: RoomShell;
  readonly group: THREE.Group;
  /** Every `ref` object of the map, doors included (appearance and focus). */
  readonly entities: ReadonlyMap<string, EntityMesh>;
  dispose(): void;
}

/** Owns everything the room allocates, so nothing leaks across room changes. */
class Allocations {
  private readonly geometries = new Set<THREE.BufferGeometry>();
  private readonly materials = new Set<THREE.Material>();
  private readonly textures = new Set<THREE.Texture>();
  private readonly byColor = new Map<number, THREE.MeshToonMaterial>();

  geometry<T extends THREE.BufferGeometry>(geometry: T): T {
    this.geometries.add(geometry);
    return geometry;
  }

  /** Shared per room and colour. */
  material(color: number): THREE.MeshToonMaterial {
    let material = this.byColor.get(color);
    if (!material) {
      material = this.own(toonMaterial(color));
      this.byColor.set(color, material);
    }
    return material;
  }

  own<T extends THREE.Material>(material: T): T {
    this.materials.add(material);
    return material;
  }

  texture<T extends THREE.Texture>(texture: T): T {
    this.textures.add(texture);
    return texture;
  }

  dispose(): void {
    for (const geometry of this.geometries) geometry.dispose();
    for (const material of this.materials) material.dispose();
    for (const texture of this.textures) texture.dispose();
    this.geometries.clear();
    this.materials.clear();
    this.textures.clear();
    this.byColor.clear();
  }
}

function boxOn(
  alloc: Allocations,
  area: Area,
  bottom: number,
  height: number,
  material: THREE.Material | THREE.Material[],
): THREE.Mesh {
  const mesh = new THREE.Mesh(
    alloc.geometry(new THREE.BoxGeometry(area.x1 - area.x0, height, area.z1 - area.z0)),
    material,
  );
  mesh.position.set((area.x0 + area.x1) / 2, bottom + height / 2, (area.z0 + area.z1) / 2);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

const inset = (area: Area, by: number): Area => ({
  x0: area.x0 + by,
  z0: area.z0 + by,
  x1: area.x1 - by,
  z1: area.z1 - by,
});

function floorTexture(alloc: Allocations, shell: RoomShell, config: World): THREE.Texture {
  const px = 32;
  const { bounds } = shell;
  const x0 = Math.floor(bounds.x0);
  const z0 = Math.floor(bounds.z0);
  const cols = Math.ceil(bounds.x1) - x0;
  const rows = Math.ceil(bounds.z1) - z0;
  const canvas = document.createElement('canvas');
  canvas.width = cols * px;
  canvas.height = rows * px;
  const g = canvas.getContext('2d');
  const hex = (color: number) => `#${color.toString(16).padStart(6, '0')}`;
  if (g) {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        g.fillStyle = hex(
          (c + x0 + r + z0) % 2 === 0 ? config.palette.floor : config.palette.floorAlt,
        );
        g.fillRect(c * px, r * px, px, px);
        g.fillStyle = hex(config.palette.floorLine);
        g.fillRect(c * px, r * px + px - 1, px, 1);
        g.fillRect(c * px + px - 1, r * px, 1, px);
      }
    }
  }
  const texture = alloc.texture(new THREE.CanvasTexture(canvas));
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.userData = { x0, z0, cols, rows };
  return texture;
}

function buildFloor(alloc: Allocations, shell: RoomShell, config: World): THREE.Mesh {
  const texture = floorTexture(alloc, shell, config);
  const { x0, z0, cols, rows } = texture.userData as Record<'x0' | 'z0' | 'cols' | 'rows', number>;
  const positions: number[] = [];
  const uvs: number[] = [];
  for (const { x, y } of shell.floor) {
    for (const [qx, qz] of [
      [x, y],
      [x, y + 1],
      [x + 1, y + 1],
      [x, y],
      [x + 1, y + 1],
      [x + 1, y],
    ] as const) {
      positions.push(qx, 0, qz);
      uvs.push((qx - x0) / cols, 1 - (qz - z0) / rows);
    }
  }
  const geometry = alloc.geometry(new THREE.BufferGeometry());
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.computeVertexNormals();
  const floor = new THREE.Mesh(geometry, alloc.own(toonMaterial(0xffffff, { map: texture })));
  floor.receiveShadow = true;
  return floor;
}

export function buildRoomScene(
  id: string,
  map: RoomMap,
  config: World,
  library: ModelLibrary,
): RoomScene {
  const alloc = new Allocations();
  const { palette, walls } = config;
  const shell = buildRoomShell(map.tiles, map.doors, { thickness: walls.thickness });
  const group = new THREE.Group();
  group.name = id;
  group.add(buildFloor(alloc, shell, config));

  // Walls: light face, darker cap (BoxGeometry groups: +x, -x, +y, -y, +z, -z).
  const face = alloc.material(palette.wallFace);
  const cap = alloc.material(palette.wallCap);
  const wallMaterials = [face, face, cap, face, face, face];
  for (const slab of shell.slabs) {
    group.add(boxOn(alloc, slab, 0, slab.cut ? walls.cutHeight : walls.height, wallMaterials));
  }

  // Shared per room and colour (furniture) / own per object (focus glow on that object only).
  const shared: Allocator = {
    material: (color) => alloc.material(color),
    geometry: (geometry) => alloc.geometry(geometry),
  };
  const own: Allocator = {
    material: (color) => alloc.own(toonMaterial(color)),
    geometry: (geometry) => alloc.geometry(geometry),
  };
  const typeModel = (type: string) => config.objectTypes[type]?.world.model;
  const entities = new Map<string, EntityMesh>();

  // Doors: leaf in the wall line; lintel above doors in the north wall; marks off the north
  // wall. A door with `ref` gets the fittings of its type on the camera side of the leaf.
  for (const door of shell.doors) {
    const height = door.cut ? walls.cutHeight : walls.doorHeight;
    const doorGroup = new THREE.Group();
    const leafMaterial = alloc.own(toonMaterial(palette.door));
    doorGroup.add(boxOn(alloc, door.leaf, 0, height, leafMaterial));
    group.add(doorGroup);
    if (door.side === 'north') {
      group.add(
        boxOn(alloc, door.leaf, walls.doorHeight, walls.height - walls.doorHeight, wallMaterials),
      );
    }
    if (door.threshold)
      group.add(boxOn(alloc, door.threshold, 0, 0.05, alloc.material(palette.threshold)));
    if (door.floorMark)
      group.add(boxOn(alloc, door.floorMark, 0, 0.02, alloc.material(palette.floorMark)));
    const ref = door.door.ref;
    const model = ref ? typeModel(ref.split('.')[0] ?? '') : undefined;
    if (!ref) continue;
    const fittings = model && library.has(model) ? library.instantiate(model, own) : null;
    if (fittings) {
      // Mount point: middle of the leaf, on its camera side (+z); handle height, or the top
      // edge of a stub leaf (WP-20).
      fittings.root.position.set(
        (door.leaf.x0 + door.leaf.x1) / 2,
        door.cut ? height : Math.min(config.catalog.handle_height, height - 0.1),
        door.leaf.z1,
      );
      doorGroup.add(fittings.root);
    }
    entities.set(ref, {
      ref,
      root: doorGroup,
      parts: fittings?.parts ?? new Map(),
      materials: [leafMaterial, ...(fittings?.materials ?? [])],
    });
  }

  // Furniture: catalogue models, centred in their rectangle, turned and raised.
  for (const item of map.furniture) {
    const area = areaOf(item, map.tiles.tileSize);
    const { root } = library.instantiate(item.model, shared);
    root.position.set((area.x0 + area.x1) / 2, item.elevation, (area.z0 + area.z1) / 2);
    root.rotation.y = yawOf(item.rotation);
    group.add(root);
  }

  // Objects with a content `ref` (doors are done): the model of their type.
  for (const entity of map.entities) {
    if (entities.has(entity.ref)) continue;
    const area = areaOf(entity, map.tiles.tileSize);
    const model = typeModel(entity.type);
    if (model && library.has(model)) {
      const instance = library.instantiate(model, own);
      instance.root.position.set((area.x0 + area.x1) / 2, 0, (area.z0 + area.z1) / 2);
      instance.root.name = entity.ref;
      group.add(instance.root);
      entities.set(entity.ref, { ref: entity.ref, ...instance });
      continue;
    }
    const material = alloc.own(toonMaterial(palette.block));
    const mesh = boxOn(alloc, inset(area, 0.12), 0, 1, material);
    mesh.name = entity.ref;
    group.add(mesh);
    entities.set(entity.ref, {
      ref: entity.ref,
      root: mesh,
      parts: new Map(),
      materials: [material],
    });
  }

  return {
    id,
    map,
    shell,
    group,
    entities,
    dispose() {
      group.removeFromParent();
      alloc.dispose();
    },
  };
}
