/**
 * Throwaway generator for placeholder art (WP-03). Replaced by real art in WP-17.
 * Writes deterministic PNGs to assets/sprites/placeholder/. Run: pnpm art:placeholder
 *
 * Muted workshop tones only: yellow, red and green are reserved for safety-relevant
 * content (ASSET_STRATEGY.md §1).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

type Rgba = readonly [number, number, number, number?];

class Canvas {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8Array;
  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.data = new Uint8Array(width * height * 4);
  }

  rect(x: number, y: number, w: number, h: number, [r, g, b, a = 255]: Rgba): void {
    for (let py = y; py < y + h; py++) {
      for (let px = x; px < x + w; px++) {
        const i = (py * this.width + px) * 4;
        this.data.set([r, g, b, a], i);
      }
    }
  }
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (const byte of bytes) c = (CRC_TABLE[(c ^ byte) & 0xff] ?? 0) ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, body: Uint8Array): Buffer {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(body.length, 0);
  head.write(type, 4, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), body])), 0);
  return Buffer.concat([head, body, crc]);
}

function png(canvas: Canvas): Buffer {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(canvas.width, 0);
  header.writeUInt32BE(canvas.height, 4);
  header.set([8, 6, 0, 0, 0], 8); // 8-bit RGBA
  const rows = Buffer.alloc((canvas.width * 4 + 1) * canvas.height);
  for (let y = 0; y < canvas.height; y++) {
    const row = canvas.data.subarray(y * canvas.width * 4, (y + 1) * canvas.width * 4);
    rows.set(row, y * (canvas.width * 4 + 1) + 1);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(rows, { level: 9 })),
    chunk('IEND', new Uint8Array()),
  ]);
}

const T = 16;

/** Tileset: index = tile ID - 1 in Tiled (see assets/maps/README.md). */
function tiles(): Canvas {
  const c = new Canvas(T * 8, T * 2);
  const at = (i: number) => [(i % 8) * T, Math.floor(i / 8) * T] as const;
  const floor = (i: number, base: Rgba, line: Rgba) => {
    const [x, y] = at(i);
    c.rect(x, y, T, T, base);
    c.rect(x, y + T - 1, T, 1, line);
    c.rect(x + T - 1, y, 1, T, line);
  };
  floor(0, [138, 122, 102], [124, 108, 90]); // 1 floor.office
  floor(1, [112, 116, 122], [100, 104, 110]); // 2 floor.corridor
  floor(2, [98, 100, 96], [88, 90, 86]); // 3 floor.storage
  let [x, y] = at(3); // 4 wall.top
  c.rect(x, y, T, T, [52, 56, 66]);
  [x, y] = at(4); // 5 wall.face
  c.rect(x, y, T, T, [84, 90, 104]);
  c.rect(x, y + T - 2, T, 2, [64, 68, 80]);
  [x, y] = at(5); // 6 desk
  c.rect(x, y, T, T, [138, 122, 102]);
  c.rect(x + 1, y + 2, T - 2, T - 4, [110, 82, 58]);
  c.rect(x + 1, y + T - 3, T - 2, 1, [86, 64, 46]);
  [x, y] = at(6); // 7 shelf
  c.rect(x, y, T, T, [88, 66, 48]);
  for (const py of [4, 9, 14]) c.rect(x, y + py, T, 1, [66, 50, 36]);
  [x, y] = at(7); // 8 cabinet
  c.rect(x, y, T, T, [92, 104, 118]);
  c.rect(x + 7, y + 1, 1, T - 2, [70, 80, 92]);
  [x, y] = at(8); // 9 collision marker (hidden in game)
  c.rect(x, y, T, T, [150, 90, 170, 110]);
  [x, y] = at(9); // 10 threshold
  c.rect(x, y, T, T, [70, 74, 82]);
  return c;
}

/** Objects: frame 0 door, frame 1 door locked. */
function objects(): Canvas {
  const c = new Canvas(T * 2, T);
  for (const frame of [0, 1]) {
    const x = frame * T;
    c.rect(x, 0, T, T, [60, 50, 40]);
    c.rect(x + 2, 1, T - 4, T - 1, [120, 90, 60]);
    c.rect(x + 11, 8, 2, 2, [170, 170, 170]);
  }
  c.rect(T + 2, 6, T - 4, 2, [150, 150, 156]); // hasp
  c.rect(T + 6, 8, 4, 4, [128, 128, 138]); // padlock body
  c.rect(T + 7, 9, 2, 1, [70, 70, 76]);
  return c;
}

/** Player 16x24: rows down, left, right, up; columns idle, step a, step b. */
function player(): Canvas {
  const W = 16;
  const H = 24;
  const c = new Canvas(W * 3, H * 4);
  const skin: Rgba = [224, 184, 150];
  const hair: Rgba = [70, 50, 40];
  const shirt: Rgba = [60, 80, 120];
  const trousers: Rgba = [40, 48, 64];
  const eye: Rgba = [30, 30, 36];
  ['down', 'left', 'right', 'up'].forEach((dir, row) => {
    for (let col = 0; col < 3; col++) {
      const x = col * W;
      const y = row * H;
      c.rect(x + 5, y + 2, 6, 6, skin);
      c.rect(x + 5, y + 1, 6, dir === 'up' ? 6 : 2, hair);
      if (dir === 'down') {
        c.rect(x + 6, y + 5, 1, 1, eye);
        c.rect(x + 9, y + 5, 1, 1, eye);
      }
      if (dir === 'left') c.rect(x + 6, y + 5, 1, 1, eye);
      if (dir === 'right') c.rect(x + 9, y + 5, 1, 1, eye);
      c.rect(x + 4, y + 8, 8, 9, shirt);
      const lift = (leg: number) => (col === 0 ? 0 : col === leg ? 1 : 0);
      c.rect(x + 5, y + 17, 2, 6 - lift(1), trousers);
      c.rect(x + 9, y + 17, 2, 6 - lift(2), trousers);
    }
  });
  return c;
}

const out = new URL('../../assets/sprites/placeholder/', import.meta.url);
mkdirSync(out, { recursive: true });
for (const [name, canvas] of [
  ['tiles', tiles()],
  ['objects', objects()],
  ['player', player()],
] as const) {
  writeFileSync(new URL(`${name}.png`, out), png(canvas));
}
console.log('placeholder art written to assets/sprites/placeholder/');
