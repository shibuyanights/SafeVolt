import textsYaml from '@content/texts/de.yaml';
import type { Content, ObjectDef } from '@safevolt/core';
import { devContentVersion, devRooms, devWorldSource } from '../devContent';
import { buildWorld, checkWorld, type World } from '../world/config';
import { loadObjectTypes, type ObjectView } from './objectTypes';
import { loadTexts, type UiTexts } from './texts';

/** Every object type in content/objects/ – a new file needs no code change. */
const objectFiles = import.meta.glob('@content/objects/*.yaml', { eager: true, import: 'default' });
/** Close-up illustrations and overlays, referenced from YAML by file name. */
const inspectImages = import.meta.glob<string>('@assets/inspect/*.png', {
  eager: true,
  import: 'default',
  query: '?url',
});

export interface GameContent {
  /** What the core needs. */
  readonly content: Content;
  readonly world: World;
  readonly objects: Readonly<Record<string, ObjectView>>;
  readonly texts: UiTexts;
}

export function loadGameContent(): GameContent {
  const images = Object.fromEntries(
    Object.entries(inspectImages).map(([path, url]) => [path.split('/').pop() ?? path, url]),
  );
  const objectTypes = loadObjectTypes(objectFiles, images);
  const world = buildWorld({ ...devWorldSource, objectTypes: objectTypes.views });
  const content: Content = {
    version: devContentVersion,
    rooms: devRooms,
    objectTypes: objectTypes.core,
    objects: objectsFromMaps(world),
    npcs: [],
  };
  const problems = checkWorld(world, content);
  if (problems.length > 0)
    throw new Error(`Content does not fit together:\n${problems.join('\n')}`);
  return { content, world, objects: objectTypes.views, texts: loadTexts(textsYaml) };
}

/** Object instances come from the Tiled maps: `ref` -> type and the rooms it appears in. */
export function objectsFromMaps(world: World): Record<string, ObjectDef> {
  const objects: Record<string, { type: string; rooms: string[] }> = {};
  for (const [roomId, { map }] of Object.entries(world.rooms)) {
    for (const entity of map.entities) {
      const existing = objects[entity.ref];
      if (existing && existing.type !== entity.type) throw new Error(`${entity.ref}: two types`);
      objects[entity.ref] = { type: entity.type, rooms: [...(existing?.rooms ?? []), roomId] };
    }
  }
  return objects;
}
