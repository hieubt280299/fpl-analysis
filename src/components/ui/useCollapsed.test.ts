import { describe, expect, it } from 'vitest';
import { parseCollapsed } from './useCollapsed';

describe('parseCollapsed', () => {
  it('reads a saved choice', () => {
    expect(parseCollapsed('1', false)).toBe(true);
    expect(parseCollapsed('0', true)).toBe(false);
  });

  it('falls back to the default without a valid choice', () => {
    expect(parseCollapsed(null, false)).toBe(false);
    expect(parseCollapsed(null, true)).toBe(true);
    expect(parseCollapsed('yes', false)).toBe(false);
  });
});
