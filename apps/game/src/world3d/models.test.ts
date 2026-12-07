import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { loadGameContent } from '../content';
import { ModelLibrary, yawOf, type Allocator } from './models';

const { world } = loadGameContent();
const library = ModelLibrary.partsOnly(world.catalog, world.colors);

function tracking(): Allocator & { geometries: number; materials: number } {
  const counts = { geometries: 0, materials: 0 };
  return {
    get geometries() {
      return counts.geometries;
    },
    get materials() {
      return counts.materials;
    },
    material: (color) => {
      counts.materials++;
      return new THREE.MeshToonMaterial({ color });
    },
    geometry: (geometry) => {
      counts.geometries++;
      return geometry;
    },
  };
}

describe('ModelLibrary: parts models (headless, no WebGL)', () => {
  it('builds the ladder with named parts', () => {
    const { root, parts } = library.instantiate('ladder', tracking());
    expect(parts.get('rung')).toHaveLength(7);
    expect(parts.get('rail')).toHaveLength(2);
    expect(parts.get('tag')).toHaveLength(2);
    expect(parts.get('ladder')).toHaveLength(1); // the leaning group
    root.updateMatrixWorld(true);
    const height = new THREE.Box3().setFromObject(root).getSize(new THREE.Vector3()).y;
    expect(height).toBeGreaterThan(2.0);
    expect(height).toBeLessThan(2.1); // same as content:check computes (tools/content/test)
  });

  it('colours parts from the palette; signal colours only on safety-relevant parts', () => {
    const { parts } = library.instantiate('door_fittings', tracking());
    const padlock = parts.get('padlock')?.[0] as THREE.Mesh;
    const color = (padlock.material as THREE.MeshToonMaterial).color.getHexString();
    expect(`#${color}`).toBe(
      new THREE.Color(world.colors['signal_red']?.hex).getHexString().replace(/^/, '#'),
    );
  });

  it('takes every geometry and material from the allocator (released with the room)', () => {
    const alloc = tracking();
    const { materials } = library.instantiate('cable_reel', alloc);
    expect(alloc.geometries).toBeGreaterThan(10);
    expect(materials.length).toBeGreaterThan(0);
    expect(alloc.materials).toBeGreaterThanOrEqual(materials.length);
  });

  it('refuses glTF models that were not loaded and unknown IDs', () => {
    expect(() => library.instantiate('desk', tracking())).toThrow(/not loaded/);
    expect(() => library.instantiate('nope', tracking())).toThrow(/unknown model/);
  });
});

describe('catalogue → bundle → view (roundtrip)', () => {
  it('builds every parts model of the catalogue', () => {
    for (const [id, model] of Object.entries(world.catalog.models)) {
      if (model.kind !== 'parts') continue;
      expect(() => library.instantiate(id, tracking()), id).not.toThrow();
    }
  });

  it('has a URL for every glTF file', () => {
    for (const model of Object.values(world.catalog.models)) {
      if (model.kind === 'gltf') expect(world.modelUrl(model.file), model.file).not.toBe('');
    }
  });
});

describe('yawOf', () => {
  it('turns clockwise seen from above: 90 → front to the west', () => {
    const front = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), yawOf(90));
    expect(front.x).toBeCloseTo(-1);
    expect(front.z).toBeCloseTo(0);
  });
});
