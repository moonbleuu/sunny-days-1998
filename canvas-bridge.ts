import { useCallback, useState } from 'react';

type Setter<T> = (action: T | ((previous: T) => T)) => void;

export function useCanvasState<T>(key: string, initial: T): [T, Setter<T>] {
  const storageKey = `sunny-days-1998:${key}`;
  const [value, setValue] = useState<T>(() => {
    try {
      const stored = localStorage.getItem(storageKey);
      return stored === null ? initial : JSON.parse(stored);
    } catch {
      return initial;
    }
  });
  const update = useCallback<Setter<T>>((action) => {
    setValue(previous => {
      const next = typeof action === 'function' ? (action as (previous: T) => T)(previous) : action;
      try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch {}
      return next;
    });
  }, [storageKey]);
  return [value, update];
}
