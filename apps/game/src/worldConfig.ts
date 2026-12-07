import type { WorldConfig } from './world/config';

/**
 * Camera pitch above the floor in degrees; the camera is never turned (ADR-0015).
 * Chosen 2026-12-07 from 50°/40°/32° (WP-20, docs/screenshots/wp-20/camera.png).
 */
export const CAMERA_PITCH_DEG = 40;

/**
 * View settings of the world (art direction, feel) – not content. Rooms, maps and object
 * types come from the content bundle (content/, assets/maps/). Warm, restrained palette
 * (ADR-0016); no signal colours here.
 */
export const worldConfig: WorldConfig = {
  palette: {
    background: 0x2a221d,
    floor: 0xdfcda9,
    floorAlt: 0xd8c49e,
    floorLine: 0xc7b08a,
    wallFace: 0xf0e4cc,
    wallCap: 0x7a5e4c,
    door: 0xc08a58,
    threshold: 0x6f6259,
    floorMark: 0x7d6a5a,
    block: 0xb7b1a4,
    decor: 0xc9935f,
    player: 0x5f8fa6,
    playerFace: 0xe0b48f,
    focus: 0xfff2cc,
    sky: 0xfff1dc,
    ground: 0x9c8670,
  },
  dayPhaseLights: { morning: 0xffe9cf, noon: 0xfff6e8, evening: 0xffc896 },
  playerSpeed: 72,
  cameraPitch: CAMERA_PITCH_DEG,
  walls: { height: 2.2, cutHeight: 0.42, thickness: 0.24, doorHeight: 1.8 },
  fadeMs: 160,
  minView: { width: 320, height: 180 },
};
