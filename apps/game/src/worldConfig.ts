import type { WorldConfig } from './world/config';

/**
 * Camera pitch above the floor in degrees; the camera is never turned (ADR-0015).
 * Chosen 2026-12-07 from 50°/40°/32° (WP-20, docs/screenshots/wp-20/camera.png).
 */
export const CAMERA_PITCH_DEG = 40;

/**
 * View settings of the world (art direction, feel) – not content. Rooms, maps and object
 * types come from the content bundle (content/, assets/maps/). Colours are names of
 * assets/models/palette.yaml (ADR-0016); no signal colours here.
 */
export const worldConfig: WorldConfig = {
  paletteRoles: {
    background: 'background',
    floor: 'floor',
    floorAlt: 'floor_alt',
    floorLine: 'floor_line',
    wallFace: 'wall_face',
    wallCap: 'wall_cap',
    door: 'door',
    threshold: 'threshold',
    floorMark: 'floor_mark',
    block: 'block',
    player: 'player',
    playerFace: 'player_face',
    focus: 'focus',
    sky: 'sky',
    ground: 'ground',
  },
  dayPhaseLights: { morning: 0xffe9cf, noon: 0xfff6e8, evening: 0xffc896 },
  playerSpeed: 72,
  cameraPitch: CAMERA_PITCH_DEG,
  walls: { height: 2.2, cutHeight: 0.42, thickness: 0.24, doorHeight: 1.8 },
  fadeMs: 160,
  minView: { width: 320, height: 180 },
};
