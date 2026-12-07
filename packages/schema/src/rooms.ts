import { z } from 'zod';
import { FileName, Text } from './common.ts';

export const RoomId = z.string().regex(/^room\.[a-z][a-z0-9_]*$/, 'erwartet room.<name>');

/** `content/rooms.yaml` – the rooms of the world; exactly one is the start room. */
export const RoomsFile = z.strictObject({
  rooms: z
    .array(
      z.strictObject({
        id: RoomId,
        name: Text,
        /** Tiled map in assets/maps/. */
        map: FileName,
        start: z.boolean().exactOptional(),
      }),
    )
    .min(1),
});
export type RoomsFile = z.infer<typeof RoomsFile>;
