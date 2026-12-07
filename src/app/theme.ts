import { useCallback, useSyncExternalStore } from 'react';

/**
 * Light / dark theme. With no choice saved the app follows the phone's setting; tapping the
 * toggle saves an explicit choice in this browser. The `dark` class on <html> switches the colour
 * variables in styles/index.css. index.html applies the saved choice before the first paint (no
 * flash of the wrong theme) with the same storage key and rule as `resolveTheme`.
 */
export type Theme = 'light' | 'dark';
export type ThemePreference = Theme | 'system';

export const THEME_STORAGE_KEY = 'fpl-analysis:theme';
const CHANGE_EVENT = 'fpl-analysis:theme-change';
const DARK_QUERY = '(prefers-color-scheme: dark)';

export function parseThemePreference(value: string | null | undefined): ThemePreference {
  return value === 'light' || value === 'dark' ? value : 'system';
}

/** The theme to show for a preference, given the system setting. */
export function resolveTheme(preference: ThemePreference, systemDark: boolean): Theme {
  if (preference === 'system') return systemDark ? 'dark' : 'light';
  return preference;
}

/** This page's choice, for browsers where storage is disabled. */
let memoryPreference: ThemePreference = 'system';

function readPreference(): ThemePreference {
  try {
    return parseThemePreference(window.localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return memoryPreference; // storage disabled
  }
}

function systemDark(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia(DARK_QUERY).matches;
}

function currentTheme(): Theme {
  return resolveTheme(readPreference(), systemDark());
}

function applyTheme(theme: Theme) {
  document.documentElement.classList.toggle('dark', theme === 'dark');
}

function subscribe(onChange: () => void): () => void {
  const update = () => {
    applyTheme(currentTheme());
    onChange();
  };
  const media = typeof window.matchMedia === 'function' ? window.matchMedia(DARK_QUERY) : null;
  media?.addEventListener('change', update);
  window.addEventListener(CHANGE_EVENT, update);
  window.addEventListener('storage', update); // another tab changed it
  return () => {
    media?.removeEventListener('change', update);
    window.removeEventListener(CHANGE_EVENT, update);
    window.removeEventListener('storage', update);
  };
}

/** The theme on screen, and a toggle that saves the opposite one as this browser's choice. */
export function useTheme() {
  const theme = useSyncExternalStore(subscribe, currentTheme, (): Theme => 'light');
  const toggle = useCallback(() => {
    const next: Theme = currentTheme() === 'dark' ? 'light' : 'dark';
    memoryPreference = next;
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // storage disabled: the choice lasts until the page reloads
    }
    applyTheme(next);
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, []);
  return { theme, toggle };
}
