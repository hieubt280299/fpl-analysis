import { describe, expect, it } from 'vitest';
import { placeClass, positionLabel } from './positions';

describe('positionLabel', () => {
  it('marks shared places and pending GWs', () => {
    expect(positionLabel(3, 1)).toBe('3');
    expect(positionLabel(2, 2)).toBe('=2');
    expect(positionLabel(null, 1)).toBe('–');
  });
});

describe('placeClass', () => {
  it('highlights only 1st and 2nd', () => {
    expect(placeClass(1)).toContain('bg-emerald-300');
    expect(placeClass(2)).toContain('bg-emerald-100');
    expect(placeClass(3)).toBeUndefined();
    expect(placeClass(null)).toBeUndefined();
  });
});
