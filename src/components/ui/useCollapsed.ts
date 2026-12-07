import { useCallback, useState } from 'react';

const STORAGE_PREFIX = 'fpl-analysis:collapsed:';

/** A saved choice ('1' = collapsed, '0' = open), or the default when nothing valid is saved. */
export function parseCollapsed(saved: string | null, defaultCollapsed: boolean): boolean {
  if (saved === '1') return true;
  if (saved === '0') return false;
  return defaultCollapsed;
}

function read(id: string, defaultCollapsed: boolean): boolean {
  try {
    return parseCollapsed(window.localStorage.getItem(STORAGE_PREFIX + id), defaultCollapsed);
  } catch {
    return defaultCollapsed; // storage disabled
  }
}

/**
 * Open / collapsed state of a section, remembered in this browser per section id (a section a
 * player closed stays closed on the next visit and on every month).
 */
export function useCollapsed(id: string, defaultCollapsed = false) {
  const [collapsed, setCollapsed] = useState(() => read(id, defaultCollapsed));
  const toggle = useCallback(() => {
    setCollapsed((value) => {
      const next = !value;
      try {
        window.localStorage.setItem(STORAGE_PREFIX + id, next ? '1' : '0');
      } catch {
        // storage disabled: the choice lasts until the page reloads
      }
      return next;
    });
  }, [id]);
  return { collapsed, toggle };
}
