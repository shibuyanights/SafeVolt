import { describe, expect, it } from 'vitest';
import { pickFocus } from './focus';

// Ladder at tile (3,2): x 48..64, y 32..48. Player feet below it at (56, 54).
const ladder = { ref: 'ladder.a', x: 48, y: 32, width: 16, height: 16 };
const shelf = { ref: 'shelf.b', x: 80, y: 32, width: 16, height: 16 };

describe('pickFocus', () => {
  it('focuses the object the player faces', () => {
    expect(pickFocus({ x: 56, y: 54 }, 'up', [ladder, shelf])).toBe('ladder.a');
  });

  it('ignores objects behind or beside the player', () => {
    expect(pickFocus({ x: 56, y: 54 }, 'down', [ladder])).toBeNull();
    expect(pickFocus({ x: 56, y: 54 }, 'right', [ladder])).toBeNull();
  });

  it('ignores objects out of reach', () => {
    expect(pickFocus({ x: 56, y: 80 }, 'up', [ladder])).toBeNull();
  });

  it('picks the closer of two', () => {
    const near = { ...ladder, ref: 'near', x: 50 };
    expect(pickFocus({ x: 56, y: 54 }, 'up', [shelf, near])).toBe('near');
  });
});
