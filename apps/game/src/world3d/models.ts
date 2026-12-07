/**
 * Model factory (WP-20): instances of the catalogue models (`assets/models/catalog.yaml`).
 * glTF files are loaded once and kept (their geometry is shared by every instance); `parts`
 * models are built from primitives. Materials come from the palette and are created by the
 * caller's allocator, so a room releases what it made (WP-19).
 */
import type { CatalogFile, ModelEntry, PaletteFile, Part } from '@safevolt/schema';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/** Creates (and owns) what an instance needs; the room disposes it. */
export interface Allocator {
  material(color: number): THREE.MeshToonMaterial;
  geometry<T extends THREE.BufferGeometry>(geometry: T): T;
}

export interface ModelInstance {
  /** Origin: centre of the footprint on the floor; front faces +z (south, the camera). */
  readonly root: THREE.Group;
  /** Named parts (for `show`/`hide`); several objects may share a name. */
  readonly parts: ReadonlyMap<string, readonly THREE.Object3D[]>;
  readonly materials: readonly THREE.MeshToonMaterial[];
}

interface GltfTemplate {
  readonly scene: THREE.Object3D;
  /** Moves the model's footprint centre / bottom to the origin (model units). */
  readonly offset: THREE.Vector3;
}

const DEG = Math.PI / 180;
const SEGMENTS = 16;

export class ModelLibrary {
  private constructor(
    private readonly catalog: CatalogFile,
    private readonly colors: PaletteFile['colors'],
    private readonly gltf: ReadonlyMap<string, GltfTemplate>,
  ) {}

  /** Loads every glTF file of the catalogue (once, in parallel). */
  static async load(
    catalog: CatalogFile,
    colors: PaletteFile['colors'],
    url: (file: string) => string,
  ): Promise<ModelLibrary> {
    const loader = new GLTFLoader();
    const entries = Object.entries<ModelEntry>(catalog.models).flatMap(([id, model]) =>
      model.kind === 'gltf' ? [[id, model.file] as const] : [],
    );
    const templates = await Promise.all(
      entries.map(async ([id, file]) => {
        const { scene } = await loader.loadAsync(url(file));
        const box = new THREE.Box3().setFromObject(scene);
        const centre = box.getCenter(new THREE.Vector3());
        return [
          id,
          { scene, offset: new THREE.Vector3(-centre.x, -box.min.y, -centre.z) },
        ] as const;
      }),
    );
    return new ModelLibrary(catalog, colors, new Map(templates));
  }

  /** A library for `parts` models only (tests, or before glTF files are needed). */
  static partsOnly(catalog: CatalogFile, colors: PaletteFile['colors']): ModelLibrary {
    return new ModelLibrary(catalog, colors, new Map());
  }

  has(id: string): boolean {
    return id in this.catalog.models;
  }

  private color(name: string | undefined): number {
    const hex = name ? this.colors[name]?.hex : undefined;
    return hex ? Number.parseInt(hex.slice(1), 16) : 0xff00ff;
  }

  instantiate(id: string, alloc: Allocator): ModelInstance {
    const model = this.catalog.models[id];
    if (!model) throw new Error(`unknown model ${id}`);
    const root = new THREE.Group();
    root.name = id;
    const parts = new Map<string, THREE.Object3D[]>();
    const materials: THREE.MeshToonMaterial[] = [];
    const material = (color: number) => {
      const made = alloc.material(color);
      if (!materials.includes(made)) materials.push(made);
      return made;
    };

    if (model.kind === 'gltf') {
      const template = this.gltf.get(id);
      if (!template) throw new Error(`model ${id} is not loaded`);
      const scaled = new THREE.Group();
      scaled.scale.setScalar(model.scale);
      const copy = template.scene.clone(true);
      copy.position.copy(template.offset);
      copy.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return;
        const recolor = (m: THREE.Material) => material(this.color(model.materials[m.name]));
        object.material = Array.isArray(object.material)
          ? object.material.map(recolor)
          : recolor(object.material as THREE.Material);
        object.castShadow = true;
        object.receiveShadow = true;
      });
      scaled.add(copy);
      root.add(scaled);
      return { root, parts, materials };
    }

    const add = (part: Part, parent: THREE.Object3D) => {
      let object: THREE.Object3D;
      if (part.shape === 'group') {
        object = new THREE.Group();
        for (const child of part.parts) add(child, object);
      } else {
        const geometry =
          part.shape === 'box'
            ? alloc.geometry(new THREE.BoxGeometry(...part.size))
            : alloc.geometry(
                new THREE.CylinderGeometry(part.radius, part.radius, part.height, SEGMENTS),
              );
        const mesh = new THREE.Mesh(geometry, material(this.color(part.color)));
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        object = mesh;
      }
      object.name = part.name;
      const [x = 0, y = 0, z = 0] = part.position ?? [];
      const [rx = 0, ry = 0, rz = 0] = part.rotation ?? [];
      object.position.set(x, y, z);
      object.rotation.set(rx * DEG, ry * DEG, rz * DEG);
      parent.add(object);
      parts.set(part.name, [...(parts.get(part.name) ?? []), object]);
    };
    for (const part of model.parts) add(part, root);
    return { root, parts, materials };
  }
}

/** Tiled rotation (degrees clockwise seen from above) → rotation about +y. */
export function yawOf(rotation: number): number {
  return -rotation * DEG;
}
