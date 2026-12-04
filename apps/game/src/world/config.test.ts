import { describe, expect, it } from 'vitest';
import { devContent, devWorldSource } from '../devContent';
import { buildWorld, checkWorld, type World } from './config';

describe('the shipped maps', () => {
  it('match content, doors, spawns and object types', () => {
    expect(checkWorld(buildWorld(devWorldSource), devContent)).toEqual([]);
  });

  it('connect every room with doors in both directions', () => {
    const world = buildWorld(devWorldSource);
    for (const [id, { map }] of Object.entries(world.rooms)) {
      for (const door of map.doors) {
        const back = world.rooms[door.to]?.map.doors.some((d) => d.to === id);
        expect(back, `${door.to} has a door back to ${id}`).toBe(true);
      }
    }
  });
});

describe('checkWorld', () => {
  const world = buildWorld(devWorldSource);
  const office = world.rooms['room.office'];
  if (!office) throw new Error('office missing');

  it('reports rooms without map and maps without room', () => {
    const problems = checkWorld(world, {
      ...devContent,
      rooms: [{ id: 'room.office', start: true }, { id: 'room.x' }],
    });
    expect(problems).toContain('room.x: no map');
    expect(problems).toContain('room.corridor: map for a room not in content');
  });

  it('reports door targets and spawns that do not exist', () => {
    const broken: World = {
      ...world,
      rooms: {
        ...world.rooms,
        'room.office': {
          ...office,
          map: {
            ...office.map,
            doors: [
              { x: 0, y: 0, width: 16, height: 16, to: 'room.nowhere', spawn: null, ref: null },
              { x: 0, y: 0, width: 16, height: 16, to: 'room.storage', spawn: 'side', ref: null },
            ],
          },
        },
      },
    };
    expect(checkWorld(broken, devContent)).toEqual([
      'room.office: door to unknown room room.nowhere',
      'room.office: room.storage has no spawn "side"',
    ]);
  });

  it('reports unknown object types', () => {
    expect(checkWorld({ ...world, objectTypes: {} }, devContent)).toContain(
      'room.office: door.office has unknown object type door',
    );
  });
});
