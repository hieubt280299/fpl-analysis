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
