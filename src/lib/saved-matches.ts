import { useSyncExternalStore } from 'react';

type SavedMap = Record<string, boolean>;

let saved: SavedMap = {};
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useSavedMap() {
  return useSyncExternalStore(subscribe, () => saved, () => saved);
}

export function toggleSaved(id: string) {
  const next: SavedMap = { ...saved };
  if (next[id]) delete next[id];
  else next[id] = true;
  saved = next;
  listeners.forEach((listener) => listener());
}

export function markSaved(id: string) {
  if (saved[id]) return;
  saved = { ...saved, [id]: true };
  listeners.forEach((listener) => listener());
}

export function unmarkSaved(id: string) {
  if (!saved[id]) return;
  const next = { ...saved };
  delete next[id];
  saved = next;
  listeners.forEach((listener) => listener());
}

export function clearSaved() {
  if (Object.keys(saved).length === 0) return;
  saved = {};
  listeners.forEach((listener) => listener());
}
