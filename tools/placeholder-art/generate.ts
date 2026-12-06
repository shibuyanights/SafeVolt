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

/**
 * Objects: 0 door, 1 door locked, 2 ladder, 3 ladder tagged, 4 cable reel, 5 cable reel tagged.
 * Defect variants never get their own world frame (WP-04, criterion 5).
 */
function objects(): Canvas {
  const c = new Canvas(T * 6, T);
  for (const frame of [0, 1]) {
    const x = frame * T;
    c.rect(x, 0, T, T, [60, 50, 40]);
    c.rect(x + 2, 1, T - 4, T - 1, [120, 90, 60]);
    c.rect(x + 11, 8, 2, 2, [170, 170, 170]);
  }
  c.rect(T + 2, 6, T - 4, 2, [150, 150, 156]); // hasp
  c.rect(T + 6, 8, 4, 4, [128, 128, 138]); // padlock body
  c.rect(T + 7, 9, 2, 1, [70, 70, 76]);
  const tag = (x: number) => {
    c.rect(x + 10, 3, 5, 6, [214, 206, 190]); // paper tag (neutral, no signal colour)
    c.rect(x + 11, 5, 3, 1, [90, 84, 76]);
    c.rect(x + 9, 3, 1, 1, [60, 60, 60]);
  };
  for (const x of [2 * T, 3 * T]) {
    c.rect(x + 3, 0, 2, T, [150, 126, 92]); // rails
    c.rect(x + 11, 0, 2, T, [150, 126, 92]);
    for (const y of [2, 6, 10, 14]) c.rect(x + 5, y, 6, 1, [128, 104, 76]);
  }
  tag(3 * T);
  for (const x of [4 * T, 5 * T]) {
    c.rect(x + 2, 3, 12, 11, [70, 74, 86]); // drum
    c.rect(x + 4, 5, 8, 7, [52, 54, 62]);
    c.rect(x + 6, 7, 4, 3, [96, 100, 112]);
    c.rect(x + 12, 12, 3, 2, [40, 40, 46]); // cable end
  }
  tag(5 * T);
  return c;
}

const CLOSEUP_W = 160;
const CLOSEUP_H = 120;
const BG: Rgba = [36, 40, 48];

/** Ladder close-up: rails x 50–57 and 103–110, six rungs. */
function ladderCloseup(): Canvas {
  const c = new Canvas(CLOSEUP_W, CLOSEUP_H);
  c.rect(0, 0, CLOSEUP_W, CLOSEUP_H, BG);
  for (const x of [50, 103]) {
    c.rect(x, 6, 8, 108, [168, 140, 100]);
    c.rect(x, 6, 2, 108, [196, 168, 124]);
    c.rect(x + 6, 6, 2, 108, [132, 108, 76]);
  }
  for (let i = 0; i < 6; i++) {
    const y = 16 + i * 16;
    c.rect(58, y, 45, 5, [150, 122, 88]);
    c.rect(58, y, 45, 1, [178, 150, 110]);
    c.rect(58, y + 4, 45, 1, [116, 92, 66]);
  }
  return c;
}

/** Overlay: crack in the third rung (y 48–52). */
function ladderRungCracked(): Canvas {
  const c = new Canvas(CLOSEUP_W, CLOSEUP_H);
  const crack: Rgba = [40, 30, 24];
  const steps = [
    [72, 48],
    [73, 49],
    [74, 49],
    [75, 50],
    [76, 51],
    [77, 51],
    [78, 52],
    [79, 51],
    [80, 50],
    [81, 50],
    [82, 49],
  ];
  for (const [x, y] of steps) c.rect(x ?? 0, y ?? 0, 1, 2, crack);
  c.rect(76, 48, 3, 5, [24, 20, 18]);
  return c;
}

/** Cable reel close-up: drum (x 20–100), cable (x 100–130), plug (x 130–154). */
function cableReelCloseup(): Canvas {
  const c = new Canvas(CLOSEUP_W, CLOSEUP_H);
  c.rect(0, 0, CLOSEUP_W, CLOSEUP_H, BG);
  for (let y = 0; y < CLOSEUP_H; y++) {
    for (let x = 0; x < 100; x++) {
      const d = Math.hypot(x - 60, y - 60);
      if (d <= 38)
        c.rect(x, y, 1, 1, d > 34 ? [56, 60, 72] : d > 14 ? [84, 88, 102] : [120, 124, 136]);
    }
  }
  c.rect(96, 62, 36, 6, [44, 46, 52]); // cable
  c.rect(96, 62, 36, 1, [70, 72, 80]);
  c.rect(130, 52, 22, 26, [190, 188, 182]); // plug body
  c.rect(130, 52, 22, 2, [214, 212, 206]);
  c.rect(152, 58, 4, 3, [150, 150, 156]); // pins
  c.rect(152, 68, 4, 3, [150, 150, 156]);
  return c;
}

/** Overlay: damaged cable jacket with exposed conductors. */
function cableDamaged(): Canvas {
  const c = new Canvas(CLOSEUP_W, CLOSEUP_H);
  c.rect(110, 61, 10, 8, [36, 40, 48]);
  c.rect(110, 62, 10, 2, [184, 116, 64]); // copper
  c.rect(111, 65, 9, 2, [92, 110, 150]);
  c.rect(109, 61, 1, 8, [44, 46, 52]);
  c.rect(120, 61, 1, 8, [44, 46, 52]);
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

const sprites = new URL('../../assets/sprites/placeholder/', import.meta.url);
const inspect = new URL('../../assets/inspect/', import.meta.url);
mkdirSync(sprites, { recursive: true });
mkdirSync(inspect, { recursive: true });
const files: [URL, string, Canvas][] = [
  [sprites, 'tiles', tiles()],
  [sprites, 'objects', objects()],
  [sprites, 'player', player()],
  [inspect, 'ladder', ladderCloseup()],
  [inspect, 'ladder.rungs.cracked', ladderRungCracked()],
  [inspect, 'cable_reel', cableReelCloseup()],
  [inspect, 'cable_reel.cable.damaged', cableDamaged()],
];
for (const [dir, name, canvas] of files) writeFileSync(new URL(`${name}.png`, dir), png(canvas));
console.log('placeholder art written to assets/sprites/placeholder/ and assets/inspect/');
