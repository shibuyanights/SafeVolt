import Phaser from 'phaser';
import type { World } from '../world/config';
import { FACINGS } from '../world/movement';

export const PLAYER_FRAME = { width: 16, height: 24, perFacing: 3 } as const;

/** Loads textures and maps, defines animations, then starts the world. */
export class BootScene extends Phaser.Scene {
  constructor(private readonly world: World) {
    super('boot');
  }

  preload(): void {
    const { textures, rooms } = this.world;
    this.load.image('tiles', textures.tiles);
    this.load.spritesheet('objects', textures.objects, { frameWidth: 16, frameHeight: 16 });
    this.load.spritesheet('player', textures.player, {
      frameWidth: PLAYER_FRAME.width,
      frameHeight: PLAYER_FRAME.height,
    });
    for (const [roomId, room] of Object.entries(rooms)) {
      this.load.tilemapTiledJSON(roomId, room.tiled as object);
    }
  }

  create(): void {
    FACINGS.forEach((facing, row) => {
      const first = row * PLAYER_FRAME.perFacing;
      this.anims.create({
        key: `walk-${facing}`,
        frames: this.anims.generateFrameNumbers('player', {
          frames: [first + 1, first, first + 2, first],
        }),
        frameRate: 8,
        repeat: -1,
      });
    });
    this.scene.start('world');
  }
}
