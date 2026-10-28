import { useSyncExternalStore } from 'react';

export type HistoryGroup = 'today' | 'yesterday' | 'week';

export type HistoryItem = {
  id: string;
  title: string;
  count: number;
  time: string;
  group: HistoryGroup;
  fresh?: boolean;
  photoUri?: string;
};

const DEMO: HistoryItem[] = [
  { id: 't1', title: 'Grey knit top', count: 5, time: '2 hours ago', group: 'today' },
  { id: 't2', title: 'Grey knit top', count: 5, time: '2 hours ago', group: 'today' },
  { id: 't3', title: 'Grey knit top', count: 5, time: '2 hours ago', group: 'today' },
  { id: 'y1', title: 'Grey knit top', count: 5, time: '2 hours ago', group: 'yesterday' },
  { id: 'w1', title: 'Grey knit top', count: 5, time: '2 hours ago', group: 'week' },
  { id: 'w2', title: 'Grey knit top', count: 5, time: '2 hours ago', group: 'week' },
  { id: 'w3', title: 'Grey knit top', count: 5, time: '2 hours ago', group: 'week' },
  { id: 'w4', title: 'Grey knit top', count: 5, time: '2 hours ago', group: 'week' },
  { id: 'w5', title: 'Grey knit top', count: 5, time: '2 hours ago', group: 'week' },
  { id: 'w6', title: 'Grey knit top', count: 5, time: '2 hours ago', group: 'week' },
];

const listeners = new Set<() => void>();
let items: HistoryItem[] = DEMO.map((item) => ({ ...item }));

function emit() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useHistoryItems() {
  return useSyncExternalStore(subscribe, () => items, () => items);
}

export function addHistoryItem(input: { id?: string; title: string; count: number; photoUri?: string }) {
  const title = input.title.trim();
  if (!title) return;
  const next: HistoryItem = {
    id: input.id ?? `search-${Date.now()}`,
    title,
    count: Math.max(0, input.count),
    time: 'now',
    group: 'today',
    fresh: true,
    photoUri: input.photoUri,
  };
  items = [next, ...items];
  emit();
}

export function deleteHistoryItem(id: string) {
  items = items.filter((item) => item.id !== id);
  emit();
}

export function clearHistoryItems() {
  items = [];
  emit();
}

export function resetHistoryItems() {
  items = DEMO.map((item) => ({ ...item }));
  emit();
}

export function replaceHistoryItems(next: HistoryItem[]) {
  items = next.map((item) => ({ ...item }));
  emit();
}
