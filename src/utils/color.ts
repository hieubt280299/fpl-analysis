/**
 * Colour helpers for team-coloured UI, with WCAG 2.x contrast maths so tints stay readable.
 * Colours are `#rrggbb` strings.
 */

type Rgb = readonly [number, number, number];

/** How much of the team colour goes into a tint (the rest is white). */
const ROW_TINT_SHARE = 0.14;

/**
 * Darkest a tint may be (as luminance): keeps body text (slate-900) above 14:1 and muted text
 * (slate-600) near 6:1 even for black or navy clubs.
 */
export const ROW_TINT_MIN_LUMINANCE = 0.78;

function parseHex(hex: string): Rgb {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!match?.[1]) throw new Error(`Not a #rrggbb colour: ${hex}`);
  const n = Number.parseInt(match[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function toHex([r, g, b]: Rgb): string {
  return `#${[r, g, b].map((c) => Math.round(c).toString(16).padStart(2, '0')).join('')}`;
}

/** WCAG relative luminance, 0 (black) … 1 (white). */
export function relativeLuminance(hex: string): number {
  const linear = (c: number) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  const [r, g, b] = parseHex(hex);
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

/** WCAG contrast ratio, 1 … 21. Text needs ≥ 4.5 (AA), large text ≥ 3. */
export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** `share` of the colour mixed with white: 0 → white, 1 → the colour itself. */
export function mixWithWhite(hex: string, share: number): string {
  const s = Math.min(1, Math.max(0, share));
  const mix = (c: number) => 255 - (255 - c) * s;
  const [r, g, b] = parseHex(hex);
  return toHex([mix(r), mix(g), mix(b)]);
}

/**
 * A light background tint of a team colour (ownership matrix name cells). Dark colours are lightened further
 * until the tint reaches ROW_TINT_MIN_LUMINANCE, so every club's name reads equally well.
 */
export function rowTint(hex: string): string {
  let share = ROW_TINT_SHARE;
  let tint = mixWithWhite(hex, share);
  while (share > 0 && relativeLuminance(tint) < ROW_TINT_MIN_LUMINANCE) {
    share -= 0.01;
    tint = mixWithWhite(hex, share);
  }
  return tint;
}

/** Dark-mode card surface (Tailwind slate-900): dark tints are mixed into it. */
export const DARK_SURFACE = '#0f172a';

/** How much of the team colour goes into a dark-mode tint (the rest is the dark surface). */
const DARK_TINT_SHARE = 0.3;

/**
 * Lightest a dark-mode tint may be (as luminance): keeps light body text (#f1f5f9) above 7:1 and
 * light muted text (#aab6c6) above 4.5:1 even for white or yellow clubs.
 */
export const DARK_TINT_MAX_LUMINANCE = 0.06;

/** `share` of `hex` mixed into `base`: 0 → base, 1 → the colour itself. */
export function mix(hex: string, base: string, share: number): string {
  const s = Math.min(1, Math.max(0, share));
  const [ar, ag, ab] = parseHex(hex);
  const [br, bg, bb] = parseHex(base);
  const blend = (c: number, b: number) => b + (c - b) * s;
  return toHex([blend(ar, br), blend(ag, bg), blend(ab, bb)]);
}

/** The dark-mode twin of `rowTint`: a dark tint of the team colour that light text reads on. */
export function rowTintDark(hex: string): string {
  let share = DARK_TINT_SHARE;
  let tint = mix(hex, DARK_SURFACE, share);
  while (share > 0 && relativeLuminance(tint) > DARK_TINT_MAX_LUMINANCE) {
    share -= 0.01;
    tint = mix(hex, DARK_SURFACE, share);
  }
  return tint;
}
