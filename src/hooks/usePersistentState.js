import { useState, useEffect } from 'react';

/**
 * useState that is saved in localStorage, so the value survives a page reload.
 * `validate` can reject stale or corrupted values (falls back to `initialValue`).
 */
export function usePersistentState(key, initialValue, validate = () => true) {
  const storageKey = `carryon:${key}`;
  const [value, setValue] = useState(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw === null) return initialValue;
      const parsed = JSON.parse(raw);
      return validate(parsed) ? parsed : initialValue;
    } catch {
      return initialValue; // storage blocked (private mode) or bad JSON
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(value));
    } catch {
      /* storage full or unavailable: keep working in memory */
    }
  }, [storageKey, value]);

  return [value, setValue];
}
