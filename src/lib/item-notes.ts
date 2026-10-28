import { useSyncExternalStore } from 'react';

import { pushNote } from '@/lib/account-data';

type NoteMap = Record<string, string>;

let notes: NoteMap = {
  'exact-1': 'Check the sleeve lenght',
};
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useItemNote(id: string) {
  return useSyncExternalStore(
    subscribe,
    () => notes[id] ?? '',
    () => notes[id] ?? '',
  );
}

export function useNotes() {
  return useSyncExternalStore(subscribe, () => notes, () => notes);
}

export function saveItemNote(id: string, text: string) {
  const next = text.trim().slice(0, 80);
  const copy = { ...notes };
  if (next) copy[id] = next;
  else delete copy[id];
  notes = copy;
  emit();
  void pushNote(id, next);
}

export function deleteItemNote(id: string) {
  if (!notes[id]) return;
  const copy = { ...notes };
  delete copy[id];
  notes = copy;
  emit();
  void pushNote(id, '');
}

export function clearNotes() {
  notes = {};
  emit();
}

export function replaceNotes(next: NoteMap) {
  notes = { ...next };
  emit();
}

