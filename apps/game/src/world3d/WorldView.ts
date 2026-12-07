/**
 * The 3D world view (ADR-0015). A view: it renders core state and sends commands. The room
 * shown is always `state.player.room`; doors only *ask* the core to change it. Movement,
 * collision, doors, focus and framing are pure functions in ../world/; this class wires
 * them to Three.js, the keyboard and the store.
 */
import {
  availableVerbs,
  inputModeOf,
  type Content,
  type GameState,
  type GameStore,
} from '@safevolt/core';
import { DEFAULT_SPAWN } from '@safevolt/schema/tiled';
import * as THREE from 'three';
import type { WorldProbe } from '../debug';
import {
  dayPhaseLight,
  entityAppearance,
  visibleParts,
  type Appearance,
} from '../world/appearance';
import {
  feetBox,
  moveFeet,
  solidFromLayer,
  TILE,
  type Point,
  type SolidAt,
} from '../world/collision';
import type { World } from '../world/config';
import { requestRoomChange, touchedDoor } from '../world/doors';
import { pickFocus } from '../world/focus';
import { frameRoom, roomRect, type Frame } from '../world/framing';
import { HeldKeys } from '../world/keys';
import { cornerAssist, facingFor, velocityFor, type Facing } from '../world/movement';
import { castsShadows, type Quality } from '../world/quality';
import type { ModelLibrary } from './models';
import { buildRoomScene, type RoomScene } from './roomScene';
import { toonMaterial } from './toon';

const CORNER_ASSIST_PX = 6;
/** Longest frame step; slower frames move less instead of jumping. */
const MAX_DT = 0.05;
const CAMERA_DISTANCE = 60;
const FOCUS_GLOW = 0.32;

/** The browser cannot create a WebGL 2 context (old device, blocked GPU). */
export class WebGLUnavailableError extends Error {
  override readonly name = 'WebGLUnavailableError';
}

export interface WorldViewOptions {
  readonly quality: Quality;
  /** Loaded model catalogue (WP-20). */
  readonly models: ModelLibrary;
}

interface ActiveRoom {
  readonly scene: RoomScene;
  readonly solid: SolidAt;
  frame: Frame;
  readonly appearances: Map<string, Appearance>;
  /** Visible named parts per object (probe). */
  readonly visible: Map<string, readonly string[]>;
}

function createRenderer(): THREE.WebGLRenderer {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', { antialias: true });
  if (!context) throw new WebGLUnavailableError('WebGL 2 is not available');
  try {
    return new THREE.WebGLRenderer({ canvas, context, antialias: true });
  } catch (error) {
    throw new WebGLUnavailableError(String(error));
  }
}

export class WorldView {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.OrthographicCamera();
  private readonly hemisphere: THREE.HemisphereLight;
  private readonly sun: THREE.DirectionalLight;
  private readonly player = new THREE.Group();
  private room: ActiveRoom | null = null;
  private feet: Point = { x: 0, y: 0 };
  private lastSafe: Point = { x: 0, y: 0 };
  private facing: Facing = 'down';
  private heading = 0;
  private focus: string | null = null;
  private readonly keys = new HeldKeys();
  /** How often held keys were reset (focus lost, tab hidden); reported by the probe. */
  private inputResets = 0;
  /** E / J presses since the last frame (key events, so quick taps are never lost). */
  private pressed = { interact: false, journal: false };
  /**
   * When world mode last began (performance clock). The E that confirms a menu entry was
   * pressed *before* the menu closed and must not reopen it (ADR-0015, point 6).
   */
  private worldSince = 0;
  private stateInWorld = false;
  private transitioning = false;
  private pendingSpawn: string | null = null;
  private lastFrame = performance.now();
  private frames = 0;
  private fpsSince = performance.now();
  private fps = 0;
  private quality: Quality;
  private readonly models: ModelLibrary;
  private readonly cleanup: (() => void)[] = [];

  constructor(
    private readonly container: HTMLElement,
    private readonly store: GameStore,
    private readonly world: World,
    private readonly content: Content,
    options: WorldViewOptions,
  ) {
    this.quality = options.quality;
    this.models = options.models;
    this.renderer = createRenderer();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.domElement.style.display = 'block';
    container.appendChild(this.renderer.domElement);
    container.style.transition = `opacity ${world.fadeMs}ms linear`;

    const { palette } = world;
    this.scene.background = new THREE.Color(palette.background);
    this.hemisphere = new THREE.HemisphereLight(palette.sky, palette.ground, 1.4);
    this.sun = new THREE.DirectionalLight(0xffffff, 2);
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0005;
    this.sun.shadow.normalBias = 0.02;
    this.scene.add(this.hemisphere, this.sun, this.sun.target, this.player);
    this.buildPlayer();
    this.applyQuality();
  }

  start(): void {
    this.installInput();
    const unsubscribe = this.store.subscribe(() => this.sync());
    const onResize = () => this.resize();
    window.addEventListener('resize', onResize);
    this.cleanup.push(unsubscribe, () => window.removeEventListener('resize', onResize));
    this.sync();
    this.resize();
    this.renderer.setAnimationLoop(() => this.frame());
  }

  /** The player: a capsule with a face, placeholder until the figure of WP-21. */
  private buildPlayer(): void {
    const body = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.24, 0.7, 4, 12),
      toonMaterial(this.world.palette.player),
    );
    body.position.y = 0.6;
    const face = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.16, 0.12),
      toonMaterial(this.world.palette.playerFace),
    );
    face.position.set(0, 0.95, 0.2);
    for (const mesh of [body, face]) {
      mesh.castShadow = true;
      this.player.add(mesh);
    }
  }

  // ------------------------------------------------------------------ input

  private installInput(): void {
    const fresh = (event: KeyboardEvent) =>
      !event.repeat && this.stateInWorld && event.timeStamp >= this.worldSince;
    const down = (event: KeyboardEvent) => {
      this.keys.press(event.code);
      if (event.code === 'KeyE' && fresh(event)) this.pressed.interact = true;
      if (event.code === 'KeyJ' && fresh(event)) this.pressed.journal = true;
    };
    const up = (event: KeyboardEvent) => this.keys.release(event.code);
    const forget = () => {
      this.keys.clear();
      this.inputResets++;
    };
    const hidden = () => {
      if (document.visibilityState === 'hidden') forget();
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', forget);
    document.addEventListener('visibilitychange', hidden);
    this.cleanup.push(() => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', forget);
      document.removeEventListener('visibilitychange', hidden);
    });
  }

  // ------------------------------------------------------------------ state → view

  private sync(): void {
    const state = this.store.getSnapshot();
    const inWorld = inputModeOf(state.player.view) === 'world';
    if (inWorld && !this.stateInWorld) this.worldSince = performance.now();
    this.stateInWorld = inWorld;
    if (state.player.room !== this.room?.scene.id) {
      this.showRoom(state.player.room, this.pendingSpawn ?? DEFAULT_SPAWN);
      this.pendingSpawn = null;
    }
    this.applyAppearances(state);
    this.sun.color.setHex(dayPhaseLight(state.clock.dayPhase, this.world.dayPhaseLights));
  }

  private showRoom(roomId: string, spawnId: string): void {
    const source = this.world.rooms[roomId];
    if (!source) throw new Error(`No map for ${roomId}`);
    this.room?.scene.dispose();
    this.focus = null;

    const { map } = source;
    const scene = buildRoomScene(roomId, map, this.world, this.models);
    this.scene.add(scene.group);
    const spawn = map.spawns[spawnId] ?? map.spawns[DEFAULT_SPAWN];
    if (!spawn) throw new Error(`${roomId}: no spawn`);
    this.feet = { x: spawn.x, y: spawn.y };
    this.lastSafe = this.feet;
    this.room = {
      scene,
      solid: solidFromLayer(map.tiles.collision, map.tiles.width, map.tiles.height),
      frame: this.frameFor(scene),
      appearances: new Map(),
      visible: new Map(),
    };
    this.fitLight(scene);
    this.placeCamera();
    if (this.transitioning) {
      this.container.style.opacity = '1';
      window.setTimeout(() => {
        this.transitioning = false;
      }, this.world.fadeMs);
    }
  }

  /** Generic rule (WP-03/04): the look follows what the player can know (ADR-0013). */
  private applyAppearances(state: GameState): void {
    if (!this.room) return;
    for (const [ref, entity] of this.room.scene.entities) {
      const type = this.world.objectTypes[ref.split('.')[0] ?? ''];
      if (!type) continue;
      const appearance = entityAppearance(ref, type, state, this.content);
      this.room.appearances.set(ref, appearance);
      entity.root.visible = appearance.visible;
      const shown = visibleParts(entity.parts.keys(), type, appearance);
      for (const [name, objects] of entity.parts) {
        for (const object of objects) object.visible = shown.has(name);
      }
      this.room.visible.set(ref, [...shown].sort());
    }
  }

  // ------------------------------------------------------------------ camera, light, quality

  private frameFor(scene: RoomScene): Frame {
    const { width, height } = this.viewSize();
    return frameRoom(
      scene.shell.bounds,
      this.world.walls.height,
      this.world.cameraPitch,
      width / height,
    );
  }

  private placeCamera(): void {
    if (!this.room) return;
    const pitch = (this.world.cameraPitch * Math.PI) / 180;
    // On the line through the origin, so camera space matches ../world/framing.ts.
    this.camera.position.set(
      0,
      Math.sin(pitch) * CAMERA_DISTANCE,
      Math.cos(pitch) * CAMERA_DISTANCE,
    );
    this.camera.up.set(0, 1, 0);
    this.camera.lookAt(0, 0, 0);
    const { frame } = this.room;
    Object.assign(this.camera, {
      left: frame.left,
      right: frame.right,
      top: frame.top,
      bottom: frame.bottom,
      near: 0.1,
      far: CAMERA_DISTANCE * 3,
    });
    this.camera.updateProjectionMatrix();
  }

  private fitLight(scene: RoomScene): void {
    const { x0, z0, x1, z1 } = scene.shell.bounds;
    const centre = new THREE.Vector3((x0 + x1) / 2, 0, (z0 + z1) / 2);
    const reach = Math.max(x1 - x0, z1 - z0);
    this.sun.position
      .copy(centre)
      .add(new THREE.Vector3(-0.2, 1.6, 0.45).normalize().multiplyScalar(reach * 1.5));
    this.sun.target.position.copy(centre);
    const cam = this.sun.shadow.camera;
    cam.left = -reach;
    cam.right = reach;
    cam.top = reach;
    cam.bottom = -reach;
    cam.near = 0.1;
    cam.far = reach * 4;
    cam.updateProjectionMatrix();
  }

  private applyQuality(): void {
    const shadows = castsShadows(this.quality);
    this.renderer.shadowMap.enabled = shadows;
    this.sun.castShadow = shadows;
  }

  private viewSize(): { width: number; height: number } {
    return { width: Math.max(1, window.innerWidth), height: Math.max(1, window.innerHeight) };
  }

  private resize(): void {
    const { width, height } = this.viewSize();
    this.renderer.setSize(width, height);
    if (this.room) {
      this.room.frame = this.frameFor(this.room.scene);
      this.placeCamera();
    }
  }

  // ------------------------------------------------------------------ frame

  private frame(): void {
    const now = performance.now();
    const dt = Math.min((now - this.lastFrame) / 1000, MAX_DT);
    this.lastFrame = now;
    const state = this.store.getSnapshot();
    const inWorld = !this.transitioning && inputModeOf(state.player.view) === 'world';
    const { interact, journal } = this.pressed;
    this.pressed = { interact: false, journal: false };

    if (inWorld && this.room) this.step(state, dt, interact, journal);
    else this.setFocus(null);

    this.player.position.set(this.feet.x / TILE, 0, this.feet.y / TILE);
    const turn = Math.atan2(
      Math.sin(this.heading - this.player.rotation.y),
      Math.cos(this.heading - this.player.rotation.y),
    );
    this.player.rotation.y += turn * Math.min(1, dt * 14);

    this.renderer.render(this.scene, this.camera);
    this.countFrame(now);
  }

  private step(state: GameState, dt: number, interact: boolean, journal: boolean): void {
    const room = this.room;
    if (!room) return;
    this.lastSafe = this.feet;
    const speed = this.world.playerSpeed;
    let velocity = velocityFor(this.keys.directions(), speed);
    const slide = cornerAssist(feetBox(this.feet), velocity, room.solid, TILE, CORNER_ASSIST_PX);
    if (slide !== 0)
      velocity = velocity.vx === 0 ? { vx: slide * speed, vy: 0 } : { vx: 0, vy: slide * speed };
    if (velocity.vx !== 0 || velocity.vy !== 0) {
      this.feet = moveFeet(this.feet, velocity.vx * dt, velocity.vy * dt, room.solid);
      this.heading = Math.atan2(velocity.vx, velocity.vy);
    }
    this.facing = facingFor(velocity, this.facing);

    const door = touchedDoor(feetBox(this.feet), room.scene.map.doors);
    if (door) {
      this.enterDoor(door);
      return;
    }

    this.setFocus(this.findFocus(state));
    if (interact && this.focus) this.store.dispatch({ type: 'open_verbs', target: this.focus });
    else if (journal) this.store.dispatch({ type: 'open_journal' });
  }

  /** Fade out, then ask the core. Rejected: back to the last safe position, fade in. */
  private enterDoor(door: Parameters<typeof requestRoomChange>[1]): void {
    if (this.transitioning || !this.room) return;
    const from = this.room.scene.id;
    this.transitioning = true;
    this.setFocus(null);
    this.container.style.opacity = '0';
    window.setTimeout(() => {
      this.pendingSpawn = door.spawn ?? from;
      const result = requestRoomChange(this.store, door);
      if (!result.accepted) {
        this.pendingSpawn = null;
        this.feet = this.lastSafe;
        this.container.style.opacity = '1';
        window.setTimeout(() => {
          this.transitioning = false;
        }, this.world.fadeMs);
      }
    }, this.world.fadeMs);
  }

  /** Nearest object in front of the player that has verbs right now (core decides). */
  private findFocus(state: GameState): string | null {
    const candidates = (this.room?.scene.map.entities ?? []).filter(
      (entity) => availableVerbs(state, this.content, entity.ref).length > 0,
    );
    return pickFocus(this.feet, this.facing, candidates);
  }

  /** Focus: the object is lit up (says *that*, never *whether*; ADR-0016). */
  private setFocus(ref: string | null): void {
    if (ref === this.focus) return;
    for (const [id, glow] of [
      [this.focus, 0],
      [ref, FOCUS_GLOW],
    ] as const) {
      const entity = id ? this.room?.scene.entities.get(id) : undefined;
      if (!entity) continue;
      for (const material of entity.materials) {
        material.emissive.setHex(glow > 0 ? this.world.palette.focus : 0x000000);
        material.emissiveIntensity = glow;
      }
    }
    this.focus = ref;
  }

  private countFrame(now: number): void {
    this.frames++;
    if (now - this.fpsSince >= 500) {
      this.fps = (this.frames * 1000) / (now - this.fpsSince);
      this.frames = 0;
      this.fpsSince = now;
    }
  }

  // ------------------------------------------------------------------ debug

  /** Debug/test view of the world (exposed via `window.safevolt.world()`). */
  probe(): WorldProbe {
    const entities: Record<string, { state: string; visible: boolean; parts: readonly string[] }> =
      {};
    for (const [ref, { state, visible }] of this.room?.appearances ?? []) {
      entities[ref] = { state, visible, parts: this.room?.visible.get(ref) ?? [] };
    }
    const { width, height } = this.viewSize();
    const rect = this.room
      ? roomRect(
          this.room.scene.shell.bounds,
          this.world.walls.height,
          this.world.cameraPitch,
          this.room.frame,
          width,
          height,
        )
      : null;
    const canvas = this.renderer.domElement;
    const { memory } = this.renderer.info;
    return {
      room: this.room?.scene.id ?? null,
      player: { x: Math.round(this.feet.x), y: Math.round(this.feet.y), facing: this.facing },
      entities,
      focus: this.focus,
      fps: Math.round(this.fps),
      quality: this.quality,
      transitioning: this.transitioning,
      roomRect: rect,
      canvas: [canvas.clientWidth, canvas.clientHeight, canvas.width, canvas.height],
      pixelRatio: this.renderer.getPixelRatio(),
      memory: { geometries: memory.geometries, textures: memory.textures },
      shadows: this.renderer.shadowMap.enabled,
      input: { held: this.keys.size, resets: this.inputResets },
    };
  }
}
