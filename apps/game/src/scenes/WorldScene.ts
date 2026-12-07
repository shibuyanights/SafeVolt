import {
  availableVerbs,
  inputModeOf,
  type Content,
  type GameState,
  type GameStore,
} from '@safevolt/core';
import Phaser from 'phaser';
import type { WorldProbe } from '../debug';
import { dayPhaseTint, entityAppearance, type Appearance } from '../world/appearance';
import type { World } from '../world/config';
import { pickFocus } from '../world/focus';
import { cornerAssist, facingFor, FACINGS, velocityFor, type Facing } from '../world/movement';
import { DEFAULT_SPAWN, TILE_LAYERS, type Door, type RoomMap } from '@safevolt/schema/tiled';
import { cameraBounds } from '../world/viewport';
import { PLAYER_FRAME } from './BootScene';

const FADE_MS = 160;
const TILE = 16;
/** Feet hitbox inside the 16x24 frame. */
const BODY = { width: 10, height: 6, offsetX: 3, offsetY: 18 } as const;
const CORNER_ASSIST_PX = 6;
const DEPTH = { player: 10, outline: 11, tint: 1000 } as const;
const OUTLINE_COLOR = 0xd8dee9;

interface RoomView {
  readonly id: string;
  readonly map: RoomMap;
  readonly tilemap: Phaser.Tilemaps.Tilemap;
  readonly collision: Phaser.Tilemaps.TilemapLayer;
  readonly colliders: Phaser.Physics.Arcade.Collider[];
  readonly doorZones: Phaser.GameObjects.Zone[];
  readonly entities: Map<string, { sprite: Phaser.GameObjects.Sprite; appearance: Appearance }>;
}

/**
 * One scene for all rooms (TECHNICAL_ARCHITECTURE.md §4). A view: it renders core state
 * and sends commands. The room shown is always `state.player.room`; doors only *ask*
 * the core to change it.
 */
export class WorldScene extends Phaser.Scene {
  private room: RoomView | null = null;
  private player!: Phaser.Physics.Arcade.Sprite;
  private tint!: Phaser.GameObjects.Rectangle;
  private keys!: Record<
    'up' | 'down' | 'left' | 'right' | 'w' | 'a' | 's' | 'd',
    Phaser.Input.Keyboard.Key
  >;
  /**
   * Presses of E / J since the last update. Key events, not `JustDown`: a tap whose
   * keydown and keyup arrive in the same frame would otherwise be lost.
   */
  private pressed = { interact: false, journal: false };
  private outline!: Phaser.GameObjects.Graphics;
  private focus: string | null = null;
  /**
   * When world mode last began (performance clock). Phaser handles key events a frame
   * late, React immediately: the E that confirms a menu entry happened *before* the menu
   * closed and must not reopen it. Presses from before this moment are ignored.
   */
  private worldSince = 0;
  private stateInWorld = false;
  private facing: Facing = 'down';
  private transitioning = false;
  private pendingSpawn: string | null = null;
  private lastSafe = { x: 0, y: 0 };

  constructor(
    private readonly store: GameStore,
    private readonly world: World,
    private readonly content: Content,
  ) {
    super('world');
  }

  create(): void {
    const keyboard = this.input.keyboard;
    if (!keyboard) throw new Error('Keyboard input is not available');
    const K = Phaser.Input.Keyboard.KeyCodes;
    this.keys = keyboard.addKeys({
      up: K.UP,
      down: K.DOWN,
      left: K.LEFT,
      right: K.RIGHT,
      w: K.W,
      a: K.A,
      s: K.S,
      d: K.D,
    }) as typeof this.keys;
    // Phaser may report a key synchronously (before React handled it) or a frame later:
    // accept it only if world mode is active now *and* was already active at the press.
    const fresh = (event: KeyboardEvent) =>
      !event.repeat && this.stateInWorld && event.timeStamp >= this.worldSince;
    keyboard.on('keydown-E', (event: KeyboardEvent) => {
      if (fresh(event)) this.pressed.interact = true;
    });
    keyboard.on('keydown-J', (event: KeyboardEvent) => {
      if (fresh(event)) this.pressed.journal = true;
    });

    this.player = this.physics.add
      .sprite(0, 0, 'player', 0)
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.player);
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    body.setSize(BODY.width, BODY.height, false).setOffset(BODY.offsetX, BODY.offsetY);

    this.outline = this.add.graphics().setDepth(DEPTH.outline);

    this.tint = this.add
      .rectangle(0, 0, this.scale.width, this.scale.height, 0xffffff)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(DEPTH.tint)
      .setBlendMode(Phaser.BlendModes.MULTIPLY);

    const onResize = (gameSize: Phaser.Structs.Size) => this.onResize(gameSize);
    this.scale.on(Phaser.Scale.Events.RESIZE, onResize);
    const unsubscribe = this.store.subscribe(() => this.sync());
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      unsubscribe();
      this.scale.off(Phaser.Scale.Events.RESIZE, onResize);
    });
    this.sync();
  }

  override update(): void {
    const state = this.store.getSnapshot();
    const inWorld = !this.transitioning && inputModeOf(state.player.view) === 'world';
    const { interact, journal } = this.pressed;
    this.pressed = { interact: false, journal: false };
    if (!inWorld) {
      this.player.setVelocity(0, 0);
      this.player.anims.stop();
      this.setFocus(null);
      return;
    }
    this.lastSafe = { x: this.player.x, y: this.player.y };

    const k = this.keys;
    let velocity = velocityFor(
      {
        up: k.up.isDown || k.w.isDown,
        down: k.down.isDown || k.s.isDown,
        left: k.left.isDown || k.a.isDown,
        right: k.right.isDown || k.d.isDown,
      },
      this.world.playerSpeed,
    );
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    const collision = this.room?.collision;
    if (collision) {
      const slide = cornerAssist(
        { left: body.left, top: body.top, right: body.right, bottom: body.bottom },
        velocity,
        (tx, ty) => collision.getTileAt(tx, ty)?.collides ?? false,
        TILE,
        CORNER_ASSIST_PX,
      );
      if (slide !== 0) {
        const speed = this.world.playerSpeed;
        velocity = velocity.vx === 0 ? { vx: slide * speed, vy: 0 } : { vx: 0, vy: slide * speed };
      }
    }
    this.player.setVelocity(velocity.vx, velocity.vy);
    this.updateAnimation(velocity.vx, velocity.vy);
    this.setFocus(this.findFocus(state));

    if (interact && this.focus) {
      this.store.dispatch({ type: 'open_verbs', target: this.focus });
    } else if (journal) {
      this.store.dispatch({ type: 'open_journal' });
    }
  }

  /** Nearest object in front of the player that has verbs right now (core decides). */
  private findFocus(state: GameState): string | null {
    const candidates = (this.room?.map.entities ?? []).filter(
      (entity) => availableVerbs(state, this.content, entity.ref).length > 0,
    );
    return pickFocus({ x: this.player.x, y: this.player.y }, this.facing, candidates);
  }

  /** Subtle outline: says *that* something can be examined, never *whether* it is faulty. */
  private setFocus(ref: string | null): void {
    this.focus = ref;
    this.outline.clear();
    const sprite = ref ? this.room?.entities.get(ref)?.sprite : undefined;
    if (!sprite) return;
    const bounds = sprite.getBounds();
    this.outline
      .lineStyle(1, OUTLINE_COLOR, 0.9)
      .strokeRect(bounds.x - 0.5, bounds.y - 0.5, bounds.width + 1, bounds.height + 1);
  }

  /** Debug/test view of the world (exposed via `window.safevolt.world()`). */
  probe(): WorldProbe {
    const entities: Record<string, { state: string; frame: number; visible: boolean }> = {};
    for (const [ref, { appearance }] of this.room?.entities ?? [])
      entities[ref] = { ...appearance };
    // May be called before create() has run.
    const player = this.player as Phaser.Physics.Arcade.Sprite | undefined;
    return {
      room: this.room?.id ?? null,
      player: { x: Math.round(player?.x ?? 0), y: Math.round(player?.y ?? 0), facing: this.facing },
      entities,
      focus: this.focus,
      fps: Math.round(this.game.loop.actualFps),
      zoom: this.scale.zoom,
      transitioning: this.transitioning,
    };
  }

  /** Re-renders from core state: room, entity appearance, time-of-day tint. */
  private sync(): void {
    const state = this.store.getSnapshot();
    const inWorld = inputModeOf(state.player.view) === 'world';
    if (inWorld && !this.stateInWorld) this.worldSince = performance.now();
    this.stateInWorld = inWorld;
    if (state.player.room !== this.room?.id) {
      this.buildRoom(state.player.room, this.pendingSpawn ?? DEFAULT_SPAWN);
      this.pendingSpawn = null;
    }
    this.applyAppearances(state);
    this.tint.setFillStyle(dayPhaseTint(state.clock.dayPhase, this.world.dayPhaseTints));
  }

  private buildRoom(roomId: string, spawnId: string): void {
    const source = this.world.rooms[roomId];
    if (!source) throw new Error(`No map for ${roomId}`);
    this.destroyRoom();

    const tilemap = this.make.tilemap({ key: roomId });
    const tileset = tilemap.addTilesetImage(this.world.tilesetName, 'tiles');
    if (!tileset) throw new Error(`${roomId}: tileset ${this.world.tilesetName} missing`);
    const layers = TILE_LAYERS.map((name) => {
      const layer = tilemap.createLayer(name, tileset);
      if (!layer) throw new Error(`${roomId}: layer ${name} missing`);
      return layer;
    });
    const collision = layers[TILE_LAYERS.indexOf('collision')];
    if (!(collision instanceof Phaser.Tilemaps.TilemapLayer)) {
      throw new Error(`${roomId}: collision layer must be a CPU tilemap layer`);
    }
    collision.setCollisionByExclusion([-1]).setVisible(false);

    const { map } = source;
    const spawn = map.spawns[spawnId] ?? map.spawns[DEFAULT_SPAWN];
    if (!spawn) throw new Error(`${roomId}: no spawn`);
    this.player.setPosition(spawn.x, spawn.y);
    (this.player.body as Phaser.Physics.Arcade.Body).reset(spawn.x, spawn.y);
    this.lastSafe = { x: spawn.x, y: spawn.y };

    const doorZones = map.doors.map((door) => {
      const zone = this.add.zone(door.x, door.y, door.width, door.height).setOrigin(0);
      this.physics.add.existing(zone, true);
      zone.setData('door', door);
      return zone;
    });
    const colliders = [
      this.physics.add.collider(this.player, collision),
      this.physics.add.overlap(this.player, doorZones, (_player, zone) => {
        const door = (zone as Phaser.GameObjects.Zone).getData('door') as Door;
        this.enterDoor(door);
      }),
    ];

    const entities = new Map<
      string,
      { sprite: Phaser.GameObjects.Sprite; appearance: Appearance }
    >();
    for (const entity of map.entities) {
      const type = this.world.objectTypes[entity.type];
      if (!type) throw new Error(`${roomId}: unknown object type ${entity.type}`);
      const sprite = this.add
        .sprite(
          entity.x + entity.width / 2,
          entity.y + entity.height / 2,
          'objects',
          type.world.frame,
        )
        .setDepth(DEPTH.player - 1);
      entities.set(entity.ref, {
        sprite,
        appearance: { state: 'default', frame: type.world.frame, visible: true },
      });
    }

    this.physics.world.setBounds(0, 0, map.widthPx, map.heightPx);
    this.room = { id: roomId, map, tilemap, collision, colliders, doorZones, entities };
    this.fitCamera();
    this.cameras.main.startFollow(this.player, true);
    if (this.transitioning) {
      this.cameras.main.fadeIn(FADE_MS);
      this.transitioning = false;
    }
  }

  private destroyRoom(): void {
    if (!this.room) return;
    for (const collider of this.room.colliders) collider.destroy();
    for (const zone of this.room.doorZones) zone.destroy();
    for (const { sprite } of this.room.entities.values()) sprite.destroy();
    this.room.tilemap.destroy();
    this.room = null;
  }

  /** Fade out, then ask the core to change rooms. The core's answer decides what happens. */
  private enterDoor(door: Door): void {
    if (this.transitioning || !this.room) return;
    const from = this.room.id;
    this.transitioning = true;
    this.player.setVelocity(0, 0);
    this.pendingSpawn = door.spawn ?? from;
    this.cameras.main.fadeOut(FADE_MS);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.store.dispatch({ type: 'enter_room', room: door.to });
      if (this.room?.id === from) {
        // Rejected: step back from the door and show the room again.
        this.pendingSpawn = null;
        this.player.setPosition(this.lastSafe.x, this.lastSafe.y);
        (this.player.body as Phaser.Physics.Arcade.Body).reset(this.lastSafe.x, this.lastSafe.y);
        this.cameras.main.fadeIn(FADE_MS);
        this.transitioning = false;
      }
    });
  }

  private applyAppearances(state: GameState): void {
    for (const [ref, entry] of this.room?.entities ?? []) {
      const type = this.world.objectTypes[ref.split('.')[0] ?? ''];
      if (!type) continue;
      entry.appearance = entityAppearance(ref, type, state, this.content);
      entry.sprite.setFrame(entry.appearance.frame).setVisible(entry.appearance.visible);
    }
  }

  private updateAnimation(vx: number, vy: number): void {
    this.facing = facingFor({ vx, vy }, this.facing);
    if (vx === 0 && vy === 0) {
      this.player.anims.stop();
      this.player.setFrame(FACINGS.indexOf(this.facing) * PLAYER_FRAME.perFacing);
      return;
    }
    this.player.anims.play(`walk-${this.facing}`, true);
  }

  private onResize(gameSize: Phaser.Structs.Size): void {
    this.tint.setSize(gameSize.width, gameSize.height);
    this.fitCamera();
  }

  private fitCamera(): void {
    if (!this.room) return;
    const camera = this.cameras.main;
    const bounds = cameraBounds(
      this.room.map.widthPx,
      this.room.map.heightPx,
      camera.width,
      camera.height,
    );
    camera.setBounds(bounds.x, bounds.y, bounds.width, bounds.height);
  }
}
