/**
 * Minimal reader for binary glTF (GLB): only the JSON chunk. Enough for the checks:
 * material and animation names, whether textures are used, and the bounding box of the
 * default scene (node transforms applied, skinning ignored).
 */
import { readFileSync } from 'node:fs';

export interface GlbInfo {
  readonly materials: readonly string[];
  readonly animations: readonly string[];
  readonly images: number;
  /** Bounding box in model units: [minX, minY, minZ], [maxX, maxY, maxZ]. */
  readonly min: readonly [number, number, number];
  readonly max: readonly [number, number, number];
}

type Mat4 = number[];

interface GltfNode {
  mesh?: number;
  children?: number[];
  matrix?: number[];
  translation?: number[];
  rotation?: number[];
  scale?: number[];
}

interface Gltf {
  scene?: number;
  scenes?: { nodes?: number[] }[];
  nodes?: GltfNode[];
  meshes?: { primitives: { attributes: Record<string, number> }[] }[];
  accessors?: { min?: number[]; max?: number[] }[];
  materials?: { name?: string }[];
  animations?: { name?: string }[];
  images?: unknown[];
}

const IDENTITY: Mat4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

/** Column-major 4×4 multiply (glTF convention): a · b. */
function multiply(a: Mat4, b: Mat4): Mat4 {
  const out = new Array<number>(16).fill(0);
  for (let col = 0; col < 4; col++)
    for (let row = 0; row < 4; row++)
      for (let k = 0; k < 4; k++) out[col * 4 + row]! += a[k * 4 + row]! * b[col * 4 + k]!;
  return out;
}

function localMatrix(node: GltfNode): Mat4 {
  if (node.matrix?.length === 16) return node.matrix;
  const [tx = 0, ty = 0, tz = 0] = node.translation ?? [];
  const [x = 0, y = 0, z = 0, w = 1] = node.rotation ?? [];
  const [sx = 1, sy = 1, sz = 1] = node.scale ?? [];
  // Rotation matrix from the unit quaternion, scaled per axis, then translated.
  return [
    (1 - 2 * (y * y + z * z)) * sx,
    2 * (x * y + z * w) * sx,
    2 * (x * z - y * w) * sx,
    0,
    2 * (x * y - z * w) * sy,
    (1 - 2 * (x * x + z * z)) * sy,
    2 * (y * z + x * w) * sy,
    0,
    2 * (x * z + y * w) * sz,
    2 * (y * z - x * w) * sz,
    (1 - 2 * (x * x + y * y)) * sz,
    0,
    tx,
    ty,
    tz,
    1,
  ];
}

const apply = (m: Mat4, [x, y, z]: readonly number[]) =>
  [0, 1, 2].map((r) => m[r]! * x! + m[4 + r]! * y! + m[8 + r]! * z! + m[12 + r]!);

/** Throws if the file is not a GLB with a JSON chunk. */
export function readGlb(path: string): GlbInfo {
  const bytes = readFileSync(path);
  if (bytes.length < 20 || bytes.toString('latin1', 0, 4) !== 'glTF') throw new Error('kein GLB');
  const length = bytes.readUInt32LE(12);
  if (bytes.readUInt32LE(16) !== 0x4e4f534a) throw new Error('GLB ohne JSON-Block');
  const gltf = JSON.parse(bytes.toString('utf8', 20, 20 + length)) as Gltf;

  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  const visit = (index: number, parent: Mat4) => {
    const node = gltf.nodes?.[index];
    if (!node) return;
    const world = multiply(parent, localMatrix(node));
    for (const primitive of node.mesh === undefined
      ? []
      : (gltf.meshes?.[node.mesh]?.primitives ?? [])) {
      const accessor = gltf.accessors?.[primitive.attributes['POSITION'] ?? -1];
      if (!accessor?.min || !accessor.max) continue;
      const [a, b] = [accessor.min, accessor.max];
      for (const corner of [0, 1, 2, 3, 4, 5, 6, 7]) {
        const p = apply(world, [
          corner & 1 ? b[0]! : a[0]!,
          corner & 2 ? b[1]! : a[1]!,
          corner & 4 ? b[2]! : a[2]!,
        ]);
        p.forEach((v, i) => {
          min[i] = Math.min(min[i]!, v);
          max[i] = Math.max(max[i]!, v);
        });
      }
    }
    for (const child of node.children ?? []) visit(child, world);
  };
  const scene = gltf.scenes?.[gltf.scene ?? 0];
  for (const root of scene?.nodes ?? []) visit(root, IDENTITY);

  return {
    materials: (gltf.materials ?? []).map((m, i) => m.name ?? `material_${i}`),
    animations: (gltf.animations ?? []).map((a, i) => a.name ?? `animation_${i}`),
    images: gltf.images?.length ?? 0,
    min: [min[0]!, min[1]!, min[2]!],
    max: [max[0]!, max[1]!, max[2]!],
  };
}
