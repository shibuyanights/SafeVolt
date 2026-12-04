import type { Content } from '@safevolt/core';

/**
 * Placeholder content until the content pipeline compiles `content/` to JSON.
 * TODO(WP-06): load the compiled content instead.
 */
export const devContent: Content = {
  version: '0.0.0-dev',
  rooms: ['room.dev_a', 'room.dev_b'],
};
