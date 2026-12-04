/** Player movement in the view: input to velocity, facing, and corner assistance. */

export type Facing = 'down' | 'left' | 'right' | 'up';
export const FACINGS: readonly Facing[] = ['down', 'left', 'right', 'up'];

export interface DirectionKeys {
  readonly up: boolean;
  readonly down: boolean;
  readonly left: boolean;
  readonly right: boolean;
}

export interface Velocity {
  readonly vx: number;
  readonly vy: number;
}

/** Opposite keys cancel; diagonals keep the same speed as straight movement. */
export function velocityFor(keys: DirectionKeys, speed: number): Velocity {
  const dx = Number(keys.right) - Number(keys.left);
  const dy = Number(keys.down) - Number(keys.up);
  if (dx === 0 && dy === 0) return { vx: 0, vy: 0 };
  const scale = dx !== 0 && dy !== 0 ? speed / Math.SQRT2 : speed;
  return { vx: dx * scale, vy: dy * scale };
}

/** Facing follows the dominant axis; on a tie the current facing wins if it fits. */
export function facingFor({ vx, vy }: Velocity, current: Facing): Facing {
  if (vx === 0 && vy === 0) return current;
  const horizontal: Facing = vx < 0 ? 'left' : 'right';
  const vertical: Facing = vy < 0 ? 'up' : 'down';
  if (Math.abs(vx) > Math.abs(vy)) return horizontal;
  if (Math.abs(vy) > Math.abs(vx)) return vertical;
  return current === horizontal || current === vertical ? current : vertical;
}

export interface Box {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

/**
 * When moving straight into a wall edge a few pixels off an opening (e.g. a door),
 * returns -1/+1 to slide sideways into the opening, else 0. Prevents snagging on corners.
 */
export function cornerAssist(
  body: Box,
  velocity: Velocity,
  isSolidTile: (tileX: number, tileY: number) => boolean,
  tileSize: number,
  maxShift: number,
): -1 | 0 | 1 {
  const { vx, vy } = velocity;
  const vertical = vx === 0 && vy !== 0;
  const horizontal = vy === 0 && vx !== 0;
  if (!vertical && !horizontal) return 0;

  // The tile row (or column) directly ahead of the body, and the body's extent across it.
  const ahead = vertical
    ? Math.floor((vy < 0 ? body.top - 1 : body.bottom + 1) / tileSize)
    : Math.floor((vx < 0 ? body.left - 1 : body.right + 1) / tileSize);
  const from = vertical ? body.left : body.top;
  const to = vertical ? body.right : body.bottom;

  const blocked = (offset: number) => {
    const first = Math.floor((from + offset) / tileSize);
    const last = Math.floor((to - 1 + offset) / tileSize);
    for (let t = first; t <= last; t++) {
      if (vertical ? isSolidTile(t, ahead) : isSolidTile(ahead, t)) return true;
    }
    return false;
  };

  if (!blocked(0)) return 0;
  for (let shift = 1; shift <= maxShift; shift++) {
    if (!blocked(-shift)) return -1;
    if (!blocked(shift)) return 1;
  }
  return 0;
}
