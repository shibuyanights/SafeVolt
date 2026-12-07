/**
 * Held keys for movement (pure; the view feeds it key events). Cleared when the window
 * loses focus or the tab is hidden, so no key stays "stuck" after its keyup was missed.
 */
import type { DirectionKeys } from './movement';

const DIRECTION_CODES: Readonly<Record<keyof DirectionKeys, readonly string[]>> = {
  up: ['ArrowUp', 'KeyW'],
  down: ['ArrowDown', 'KeyS'],
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
};

export class HeldKeys {
  private readonly held = new Set<string>();

  press(code: string): void {
    this.held.add(code);
  }

  release(code: string): void {
    this.held.delete(code);
  }

  /** Window blur, hidden tab: forget everything. */
  clear(): void {
    this.held.clear();
  }

  has(code: string): boolean {
    return this.held.has(code);
  }

  get size(): number {
    return this.held.size;
  }

  directions(): DirectionKeys {
    const any = (codes: readonly string[]) => codes.some((code) => this.held.has(code));
    return {
      up: any(DIRECTION_CODES.up),
      down: any(DIRECTION_CODES.down),
      left: any(DIRECTION_CODES.left),
      right: any(DIRECTION_CODES.right),
    };
  }
}
