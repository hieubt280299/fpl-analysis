/**
 * Theme tokens that change in dark mode are CSS variables (`src/styles/index.css`, `:root` and
 * `.dark`), so components keep plain classes (`bg-surface`, `text-slate-500`) and still follow
 * the theme. Shades that sit under white text (buttons, chips, the green header) stay fixed.
 */
const themed = (name) => `rgb(var(--${name}) / <alpha-value>)`;
const shades = (palette, steps) =>
  Object.fromEntries(steps.map((step) => [step, themed(`${palette}-${step}`)]));

/** Light tints (backgrounds, borders) and dark shades (text) flip in dark mode. */
const TINT_AND_TEXT = [50, 100, 200, 300, 700, 800, 900];

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Cards, inputs, table rows.
        surface: themed('surface'),
        // The page behind the cards.
        page: themed('page'),
        // Links and brand-green text (light green in dark mode).
        accent: themed('accent'),
        // Dark text on fixed light fills (FDR colours) — never changes with the theme.
        ink: '#0f172a',
        slate: shades('slate', [50, 100, 200, 300, 400, 500, 600, 700, 800, 900]),
        emerald: shades('emerald', TINT_AND_TEXT),
        amber: shades('amber', TINT_AND_TEXT),
        red: shades('red', TINT_AND_TEXT),
        sky: shades('sky', TINT_AND_TEXT),
        brand: {
          50: '#eef7f1',
          100: '#d5ecdd',
          200: '#acd8bc',
          500: '#3c8a5e',
          600: '#2f7350',
          700: '#2a6045',
          800: '#244e39',
          900: '#1d3f2f',
        },
        // Fixture difficulty palette (matches the original spreadsheet's conditional formatting).
        fdr: {
          1: '#2e8b57',
          2: '#63be7b',
          3: '#ffe484',
          4: '#f8a36b',
          5: '#f06a6a',
          // Blank GW counts as 6 — worse than any real fixture.
          blank: '#7f1d1d',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
