import { describe, expect, it } from 'vitest';
import { isDebugEnabled } from './debug';

describe('isDebugEnabled', () => {
  it.each([
    [{ flag: undefined, dev: true, search: '' }, true],
    [{ flag: undefined, dev: false, search: '' }, false],
    [{ flag: undefined, dev: false, search: '?debug' }, true],
    [{ flag: 'true', dev: false, search: '?x=1&debug=1' }, true],
    [{ flag: 'false', dev: true, search: '?debug' }, false],
    [{ flag: 'false', dev: false, search: '?debug' }, false],
  ])('%j -> %s', (switches, expected) => {
    expect(isDebugEnabled(switches)).toBe(expected);
  });
});
