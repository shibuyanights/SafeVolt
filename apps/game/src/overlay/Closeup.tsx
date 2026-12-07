import type { GameStore } from '@safevolt/core';
import { useEffect, useRef, useState, type MouseEvent } from 'react';
import type { GameContent } from '../content';
import { pointAt } from '../content/hitTest';
import { CONFIRM_KEYS, gp, useKeys, useOverlayMetrics } from './layout';
import { useGameState } from './useGameState';

interface Props {
  readonly store: GameStore;
  readonly game: GameContent;
  readonly target: string;
  readonly root: HTMLElement;
}

/** Magnifier speed in illustration pixels per second. */
const CURSOR_SPEED = 60;
const TEXT_HEIGHT = 36;
const MOVE_KEYS: Readonly<Record<string, readonly [number, number]>> = {
  ArrowUp: [0, -1],
  KeyW: [0, -1],
  ArrowDown: [0, 1],
  KeyS: [0, 1],
  ArrowLeft: [-1, 0],
  KeyA: [-1, 0],
  ArrowRight: [1, 0],
  KeyD: [1, 0],
};

type Result = { readonly point: string } | 'nothing' | null;

/**
 * Close-up (GAME_DESIGN §3.1): an illustration and a free magnifier. There is no list of
 * check points and no hotspot element in the DOM; a checked point shows its state as an
 * overlay and a neutral text. The world keeps running behind it.
 */
export function Closeup({ store, game, target, root }: Props) {
  const inspected = useGameState(store, (s) => s.objects[target]?.inspected);
  const metrics = useOverlayMetrics(root);
  const type = game.content.objects[target]?.type ?? '';
  const view = game.objects[type];
  const inspect = view?.inspect;
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const [cursor, setCursor] = useState(() => {
    const [x, y, w, h] = inspect?.area ?? [0, 0, 0, 0];
    return { x: Math.floor(x + w / 2), y: Math.floor(y + h / 2) };
  });
  const [result, setResult] = useState<Result>(null);
  const held = useRef(new Set<string>());

  // Move the magnifier while direction keys are held.
  useEffect(() => {
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      let dx = 0;
      let dy = 0;
      for (const code of held.current) {
        const [x, y] = MOVE_KEYS[code] ?? [0, 0];
        dx += x;
        dy += y;
      }
      if ((dx !== 0 || dy !== 0) && size) {
        setCursor((c) => ({
          x: Math.max(0, Math.min(size.width - 1, c.x + dx * CURSOR_SPEED * dt)),
          y: Math.max(0, Math.min(size.height - 1, c.y + dy * CURSOR_SPEED * dt)),
        }));
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [size]);

  const examine = (x: number, y: number) => {
    if (!inspect) return;
    const point = pointAt(inspect.points, x, y);
    if (point) store.dispatch({ type: 'inspect', target, point });
    setResult(point ? { point } : 'nothing');
  };

  useKeys((event, down) => {
    if (MOVE_KEYS[event.code]) {
      if (down) held.current.add(event.code);
      else held.current.delete(event.code);
    } else if (down && CONFIRM_KEYS.includes(event.code) && !event.repeat) {
      examine(Math.floor(cursor.x), Math.floor(cursor.y));
    } else if (down && event.code === 'Escape') {
      store.dispatch({ type: 'close_view' });
    } else {
      return;
    }
    event.preventDefault();
  });

  if (!view || !inspect) return null;

  const localPoint = (event: MouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const width = size?.width ?? 1;
    const scale = rect.width / width;
    return {
      x: Math.floor((event.clientX - rect.left) / scale),
      y: Math.floor((event.clientY - rect.top) / scale),
    };
  };

  const width = size?.width ?? 0;
  const height = size?.height ?? 0;
  const left = Math.max(0, Math.floor((metrics.width - width) / 2));
  const top = Math.max(2, Math.floor((metrics.height - height - TEXT_HEIGHT - 4) / 2));

  let text = game.texts.ui.inspect_hint;
  if (result === 'nothing') text = game.texts.ui.inspect_nothing;
  else if (result) {
    const point = inspect.points.find((p) => p.id === result.point);
    const observed = inspected?.[result.point];
    const stateText = observed === undefined ? undefined : point?.states[observed]?.text;
    if (point && stateText) text = `${point.label}: ${stateText}`;
  }

  return (
    <div className="closeup" data-testid="closeup">
      <div
        className="closeup-image"
        data-testid="closeup-image"
        style={{ left: gp(left), top: gp(top), width: gp(width), height: gp(height) }}
        onMouseMove={(event) => setCursor(localPoint(event))}
        onClick={(event) => {
          const p = localPoint(event);
          setCursor(p);
          examine(p.x, p.y);
        }}
      >
        <img
          src={game.imageUrl(inspect.image)}
          alt={view.name}
          draggable={false}
          onLoad={(event) =>
            setSize({
              width: event.currentTarget.naturalWidth,
              height: event.currentTarget.naturalHeight,
            })
          }
        />
        {inspect.points.map((point) => {
          const observed = inspected?.[point.id];
          const overlay = observed === undefined ? undefined : point.states[observed]?.overlay;
          return overlay ? (
            <img key={point.id} src={game.imageUrl(overlay)} alt="" data-overlay={point.id} />
          ) : null;
        })}
        <div
          className="closeup-cursor"
          data-testid="closeup-cursor"
          style={{ left: gp(Math.floor(cursor.x) - 4), top: gp(Math.floor(cursor.y) - 4) }}
        />
      </div>
      <div
        className="panel closeup-text"
        data-testid="closeup-text"
        style={{ left: gp(left), top: gp(top + height + 4), width: gp(width) }}
      >
        <div className="panel-title">{view.name}</div>
        <div>{text}</div>
      </div>
    </div>
  );
}
