/**
 * Quality level of the 3D view (ADR-0016). A view setting: not in the core, no events.
 * WP-19: only real shadows on/off; blob shadows and automatic choice follow in WP-21.
 */
export type Quality = 'voll' | 'leicht';
export const QUALITIES: readonly Quality[] = ['voll', 'leicht'];

/** `?quality=` value → level; anything else means the default "voll". */
export function parseQuality(value: string | null | undefined): Quality {
  return value === 'leicht' ? 'leicht' : 'voll';
}

export function castsShadows(quality: Quality): boolean {
  return quality === 'voll';
}
