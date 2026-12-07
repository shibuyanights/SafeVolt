import type { Content } from '@safevolt/core';
import type { ObjectView, Texts } from '@safevolt/schema';
import bundle from 'virtual:safevolt-content';
import { resolvePalette, type World } from '../world/config';
import { worldConfig } from '../worldConfig';

export interface GameContent {
  /** What the core needs; `version` is the content hash. */
  readonly content: Content;
  readonly world: World;
  readonly objects: Readonly<Record<string, ObjectView>>;
  readonly texts: Texts;
  /** URL of an image in assets/inspect/ (as named in content). */
  readonly imageUrl: (file: string) => string;
}

/** The validated content bundle (pnpm content:check rules), compiled at build time. */
export function loadGameContent(): GameContent {
  return {
    content: bundle.core,
    world: {
      ...worldConfig,
      palette: resolvePalette(worldConfig.paletteRoles, bundle.palette),
      colors: bundle.palette,
      catalog: bundle.catalog,
      modelUrl: (file) => bundle.modelUrls[file] ?? '',
      rooms: bundle.rooms,
      objectTypes: bundle.objectViews,
    },
    objects: bundle.objectViews,
    texts: bundle.texts,
    imageUrl: (file) => bundle.imageUrls[file] ?? '',
  };
}
