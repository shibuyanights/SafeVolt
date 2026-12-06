import type { Content, GameStore } from '@safevolt/core';
import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { WorldScene } from './scenes/WorldScene';
import type { World } from './world/config';
import { computeViewport, type Viewport } from './world/viewport';

export interface GameView {
  readonly game: Phaser.Game;
  readonly world: WorldScene;
}

export function startGame(
  parent: HTMLElement,
  store: GameStore,
  world: World,
  content: Content,
): GameView {
  const viewport = currentViewport(world);
  const worldScene = new WorldScene(store, world, content);
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: viewport.width,
    height: viewport.height,
    pixelArt: true,
    roundPixels: true,
    backgroundColor: '#101418',
    scale: { mode: Phaser.Scale.NONE, zoom: viewport.zoom },
    physics: { default: 'arcade', arcade: { debug: false } },
    scene: [new BootScene(world), worldScene],
  });
  return { game, world: worldScene };
}

export function currentViewport(world: World): Viewport {
  return computeViewport(
    window.innerWidth,
    window.innerHeight,
    window.devicePixelRatio,
    world.minView.width,
    world.minView.height,
  );
}

/**
 * Keeps canvas and DOM overlay on the same integer-scaled, device-pixel-aligned rectangle.
 * The overlay gets `--pixel-scale` (CSS pixels per game pixel) for pixel-true UI.
 */
export function fitToWindow(game: Phaser.Game, overlay: HTMLElement, world: World): void {
  const apply = () => {
    const viewport = currentViewport(world);
    game.scale.setZoom(viewport.zoom);
    game.scale.resize(viewport.width, viewport.height);
    for (const element of [game.canvas, overlay]) {
      Object.assign(element.style, {
        position: 'absolute',
        left: `${viewport.cssLeft}px`,
        top: `${viewport.cssTop}px`,
        width: `${viewport.cssWidth}px`,
        height: `${viewport.cssHeight}px`,
      });
    }
    overlay.style.setProperty('--pixel-scale', String(viewport.zoom));
  };
  apply();
  window.addEventListener('resize', apply);
}
