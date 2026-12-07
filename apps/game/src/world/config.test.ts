import { describe, expect, it } from 'vitest';
import { loadGameContent } from '../content';

// Map and content rules are checked by `pnpm content:check` (tools/content); here only what
// the world view relies on beyond them.
const game = loadGameContent();

describe('the world from the content bundle', () => {
  it('has a map for every room of the core content', () => {
    expect(Object.keys(game.world.rooms).sort()).toEqual(
      game.content.rooms.map((r) => r.id).sort(),
    );
  });

  it('connects every room with doors in both directions', () => {
    for (const [id, { map }] of Object.entries(game.world.rooms)) {
      for (const door of map.doors) {
        const back = game.world.rooms[door.to]?.map.doors.some((d) => d.to === id);
        expect(back, `${door.to} has a door back to ${id}`).toBe(true);
      }
    }
  });

  it('resolves every image of the close-ups to a URL', () => {
    for (const view of Object.values(game.objects)) {
      if (!view.inspect) continue;
      expect(game.imageUrl(view.inspect.image)).not.toBe('');
      for (const point of view.inspect.points) {
        for (const state of Object.values(point.states)) {
          if (state.overlay) expect(game.imageUrl(state.overlay)).not.toBe('');
        }
      }
    }
  });
});
