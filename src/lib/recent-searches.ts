import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

import i18n from '@/i18n';
import { newId, pushSearch } from '@/lib/account-data';
import { addHistoryItem } from '@/lib/history-items';

const STORAGE_KEY = 'findthatfit.recentSearches';
const LIMIT = 12;

export type RecentKind = 'upload' | 'soft' | 'quiet' | 'cherry' | 'animal' | 'outfit';

export type RecentSearch = {
  id: string;
  title: string;
  count: number;
  kind: RecentKind;
  photoUri?: string;
};

const LOOKS: { kind: RecentKind; en: string; key: 'home.trendSoft' | 'home.trendQuiet' | 'home.trendCherry' | 'home.trendAnimal' }[] = [
  { kind: 'soft', en: 'Soft Power', key: 'home.trendSoft' },
  { kind: 'quiet', en: 'Quiet Luxury', key: 'home.trendQuiet' },
  { kind: 'cherry', en: 'Cherry Reds', key: 'home.trendCherry' },
  { kind: 'animal', en: 'Animal Prints', key: 'home.trendAnimal' },
];

const listeners = new Set<() => void>();

let searches: RecentSearch[] = [];
let hydrated = false;
let lastKey = '';
let lastAt = 0;

function emit() {
  for (const listener of listeners) listener();
}

function persist() {
  return AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(searches));
}

export function hydrateRecentSearches() {
  if (hydrated) return Promise.resolve();
  hydrated = true;
  return AsyncStorage.getItem(STORAGE_KEY)
    .then((raw) => {
      if (!raw) return;
      const parsed = JSON.parse(raw) as RecentSearch[];
      if (!Array.isArray(parsed)) return;
      searches = parsed.filter((item) => item && typeof item.title === 'string' && typeof item.id === 'string');
      emit();
    })
    .catch(() => undefined);
}

export function clearRecentSearches() {
  searches = [];
  lastKey = '';
  emit();
  void persist();
}

export function replaceRecentSearches(next: RecentSearch[]) {
  searches = next.slice(0, LIMIT);
  lastKey = '';
  emit();
  void persist();
}

export function removeRecentSearch(id: string) {
  const next = searches.filter((item) => item.id !== id);
  if (next.length === searches.length) return;
  searches = next;
  emit();
  void persist();
}

export function kindForLook(label: string): RecentKind {
  const value = label.trim().toLowerCase();
  const match = LOOKS.find((look) => look.en.toLowerCase() === value || i18n.t(look.key).trim().toLowerCase() === value);
  return match?.kind ?? 'outfit';
}

export function recordSearch(input: { title: string; count: number; kind: RecentKind; photoUri?: string }) {
  const title = input.title.trim();
  if (!title) return;
  const key = `${title}|${input.kind}|${input.photoUri ?? ''}`;
  const now = Date.now();
  if (key === lastKey && now - lastAt < 2000) return;
  lastKey = key;
  lastAt = now;
  const id = newId();
  const next: RecentSearch = {
    id,
    title,
    count: Math.max(0, input.count),
    kind: input.kind,
    photoUri: input.photoUri,
  };
  searches = [next, ...searches].slice(0, LIMIT);
  addHistoryItem({ id, title, count: next.count, photoUri: input.photoUri });
  emit();
  void persist();
  void pushSearch({ id, title, count: next.count, kind: input.kind, imageUrl: input.photoUri });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function snapshot() {
  return searches;
}

export function useRecentSearches() {
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}
