import { describe, expect, it } from 'vitest';
import { TEAM_COLORS } from '@/config/teams';
import {
  contrastRatio,
  DARK_SURFACE,
  DARK_TINT_MAX_LUMINANCE,
  mix,
  mixWithWhite,
  relativeLuminance,
  ROW_TINT_MIN_LUMINANCE,
  rowTint,
  rowTintDark,
} from './color';

/** Tailwind text colours used on tinted name cells. */
const SLATE_900 = '#0f172a';
const SLATE_600 = '#475569';
/** The same text colours in dark mode (styles/index.css `.dark`). */
const DARK_TEXT = '#f1f5f9';
const DARK_MUTED_TEXT = '#aab6c6';

describe('relativeLuminance / contrastRatio', () => {
  it('matches the WCAG reference values', () => {
    expect(relativeLuminance('#000000')).toBe(0);
    expect(relativeLuminance('#ffffff')).toBeCloseTo(1, 10);
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 10);
    expect(contrastRatio('#ffffff', '#000000')).toBeCloseTo(21, 10);
    // Tailwind slate-500 on white: the well-known 4.76:1.
    expect(contrastRatio('#64748b', '#ffffff')).toBeCloseTo(4.76, 2);
  });

  it('rejects colours that are not #rrggbb', () => {
    expect(() => relativeLuminance('red')).toThrow();
    expect(() => relativeLuminance('#fff')).toThrow();
  });
});

describe('mixWithWhite', () => {
  it('blends towards white', () => {
    expect(mixWithWhite('#DA291C', 0)).toBe('#ffffff');
    expect(mixWithWhite('#DA291C', 1)).toBe('#da291c');
    expect(mixWithWhite('#000000', 0.5)).toBe('#808080');
  });
});

describe('rowTint', () => {
  it('keeps the plain 14 % tint for mid and light colours', () => {
    expect(rowTint('#6CABDD')).toBe(mixWithWhite('#6CABDD', 0.14)); // Man City
    expect(rowTint('#DA291C')).toBe(mixWithWhite('#DA291C', 0.14)); // Man Utd
  });

  it('lightens dark colours further', () => {
    const fulham = rowTint('#000000');
    expect(relativeLuminance(fulham)).toBeGreaterThanOrEqual(ROW_TINT_MIN_LUMINANCE);
    expect(fulham).not.toBe('#ffffff');
  });

  it.each(Object.entries(TEAM_COLORS))(
    'team %s: tinted name cells stay readable',
    (_code, colors) => {
      const tint = rowTint(colors.primary);
      expect(tint).not.toBe('#ffffff');
      expect(relativeLuminance(tint)).toBeGreaterThanOrEqual(ROW_TINT_MIN_LUMINANCE);
      expect(contrastRatio(SLATE_900, tint)).toBeGreaterThanOrEqual(7); // AAA body text
      expect(contrastRatio(SLATE_600, tint)).toBeGreaterThanOrEqual(4.5); // AA muted text
    },
  );
});

describe('rowTintDark', () => {
  it('mixes the team colour into the dark surface', () => {
    expect(mix('#DA291C', DARK_SURFACE, 0)).toBe(DARK_SURFACE);
    expect(mix('#DA291C', DARK_SURFACE, 1)).toBe('#da291c');
    expect(rowTintDark('#DA291C')).not.toBe(DARK_SURFACE);
  });

  it.each(Object.entries(TEAM_COLORS))(
    'team %s: dark tinted name cells stay readable',
    (_code, colors) => {
      const tint = rowTintDark(colors.primary);
      expect(tint).not.toBe(DARK_SURFACE);
      expect(relativeLuminance(tint)).toBeLessThanOrEqual(DARK_TINT_MAX_LUMINANCE);
      expect(contrastRatio(DARK_TEXT, tint)).toBeGreaterThanOrEqual(7);
      expect(contrastRatio(DARK_MUTED_TEXT, tint)).toBeGreaterThanOrEqual(4.5);
    },
  );
});
