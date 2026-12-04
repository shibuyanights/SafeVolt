import { describe, expect, it } from 'vitest';
import { CORE_PACKAGE } from '../src/index';

describe('@safevolt/core', () => {
  it('is importable headless', () => {
    expect(CORE_PACKAGE).toBe('@safevolt/core');
  });
});
