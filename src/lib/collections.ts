import { useSyncExternalStore } from 'react';

import { scheduleLibraryPush, newId } from '@/lib/account-data';
import { getProfile } from '@/lib/profile';
import { clearSaved, markSaved, unmarkSaved } from '@/lib/saved-matches';

export const FREE_COLLECTION_LIMIT = 2;
export const SAVED_ITEMS_ID = 'saved-items';
export const SAVED_ITEMS_NAME = 'Saved items';

export type CollectionBadge = {
  discount?: string;
  soldOut?: boolean;
};

export type Collection = {
  id: string;
  name: string;
  description: string;
  itemIds: string[];
  covers: number[];
  badges?: Record<string, CollectionBadge>;
  notice?: { kind: 'drops' | 'stock'; count: number };
};

type State = {
  collections: Collection[];
  savedItemIds: string[];
};

const listeners = new Set<() => void>();
let bannerSeq = 0;
let banner: { id: number; message: string } | null = null;

export function flashCollection(message: string) {
  banner = { id: ++bannerSeq, message };
  emit();
}

export function takeCollectionFlash() {
  if (!banner) return null;
  const message = banner.message;
  banner = null;
  return message;
}

let state: State = {
  collections: [
    {
      id: 'y2k',
      name: 'Y2k outfits',
      notice: { kind: 'stock', count: 1 },
      description: 'Tailored layers for the office — camel, charcoal and cream, nothing over $200.',
      itemIds: ['exact-1', 'exact-2', 'close-3', 'exact-3'],
      badges: {
        'exact-1': { discount: '18% off' },
        'exact-3': { soldOut: true },
      },
      covers: [
        require('@/assets/images/home/recent-y2k.png'),
        require('@/assets/images/home/trend-cherry.png'),
        require('@/assets/images/home/recent-heels.png'),
        require('@/assets/images/home/recent-batwing.png'),
      ],
    },
    {
      id: 'autumn',
      name: 'Autumn cozywear',
      description: 'Knits, boots and layers for colder days.',
      itemIds: ['similar-1', 'similar-2', 'similar-3', 'similar-4', 'dupe-1', 'dupe-2', 'dupe-3', 'dupe-4'],
      notice: { kind: 'drops', count: 3 },
      covers: [
        require('@/assets/images/home/trend-quiet.png'),
        require('@/assets/images/home/trend-soft.png'),
        require('@/assets/images/home/drop-blazer.png'),
        require('@/assets/images/home/trend-animal.png'),
      ],
    },
  ],
  savedItemIds: ['exact-1', 'close-2', 'exact-3', 'close-1', 'exact-2', 'similar-1', 'dupe-2'],
};

function cloneLibrary(source: State): State {
  return {
    savedItemIds: [...source.savedItemIds],
    collections: source.collections.map((collection) => ({
      ...collection,
      itemIds: [...collection.itemIds],
      covers: [...collection.covers],
      badges: collection.badges ? { ...collection.badges } : undefined,
      notice: collection.notice ? { ...collection.notice } : undefined,
    })),
  };
}

const FREE_LIBRARY = cloneLibrary(state);

for (const id of state.savedItemIds) markSaved(id);
for (const collection of state.collections) {
  for (const id of collection.itemIds) markSaved(id);
}

export function clearLibrary() {
  state = { collections: [], savedItemIds: [] };
  clearSaved();
  emit();
}

export function replaceLibrary(next: State) {
  const previous = new Set([...state.savedItemIds, ...state.collections.flatMap((collection) => collection.itemIds)]);
  state = {
    savedItemIds: [...next.savedItemIds],
    collections: next.collections.map((collection) => ({
      ...collection,
      itemIds: [...collection.itemIds],
      covers: [...collection.covers],
      badges: collection.badges ? { ...collection.badges } : undefined,
      notice: collection.notice ? { ...collection.notice } : undefined,
    })),
  };
  const ids = new Set([...state.savedItemIds, ...state.collections.flatMap((collection) => collection.itemIds)]);
  for (const id of previous) {
    if (!ids.has(id)) unmarkSaved(id);
  }
  for (const id of ids) markSaved(id);
  emit();
}

export function restoreFreeLibrary() {
  const previous = new Set([...state.savedItemIds, ...state.collections.flatMap((collection) => collection.itemIds)]);
  state = cloneLibrary(FREE_LIBRARY);
  const next = new Set([...state.savedItemIds, ...state.collections.flatMap((collection) => collection.itemIds)]);
  for (const id of previous) {
    if (!next.has(id)) unmarkSaved(id);
  }
  for (const id of next) markSaved(id);
  emit();
}

function emit() {
  listeners.forEach((listener) => listener());
}

function sync() {
  scheduleLibraryPush(state);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useCollections() {
  return useSyncExternalStore(subscribe, () => state, () => state);
}

const ITEM_STATUS: Record<string, CollectionBadge> = {
  'close-2': { soldOut: true },
};

export function collectionForProduct(productId: string) {
  return state.collections.find((collection) => collection.itemIds.includes(productId)) ?? null;
}

export function statusForItem(id: string): CollectionBadge {
  for (const collection of state.collections) {
    const badge = collection.badges?.[id];
    if (badge) return badge;
  }
  return ITEM_STATUS[id] ?? {};
}

export function findCollection(id: string | undefined) {
  if (!id || id === SAVED_ITEMS_ID) {
    return {
      id: SAVED_ITEMS_ID,
      name: SAVED_ITEMS_NAME,
      description: '',
      itemIds: state.savedItemIds,
      covers: [] as number[],
    };
  }
  return state.collections.find((collection) => collection.id === id) ?? null;
}

export function canCreateCollection() {
  if (getProfile().plan !== 'Free') return true;
  return state.collections.length < FREE_COLLECTION_LIMIT;
}

export function savedWithoutBoard(hearted: Record<string, boolean>) {
  const boarded = new Set(state.collections.flatMap((collection) => collection.itemIds));
  const ids: string[] = [];
  for (const id of state.savedItemIds) {
    if (!boarded.has(id) && !ids.includes(id)) ids.push(id);
  }
  for (const id of Object.keys(hearted)) {
    if (hearted[id] && !boarded.has(id) && !ids.includes(id)) ids.push(id);
  }
  return ids;
}

export function unsaveItem(id: string) {
  const keptCollections = state.collections.map((collection) =>
    collection.itemIds.includes(id)
      ? { ...collection, itemIds: collection.itemIds.filter((item) => item !== id) }
      : collection,
  );
  const keptSaved = state.savedItemIds.filter((item) => item !== id);
  const changed = keptSaved.length !== state.savedItemIds.length || keptCollections.some((collection, index) => collection !== state.collections[index]);
  if (changed) {
    state = { ...state, collections: keptCollections, savedItemIds: keptSaved };
    emit();
    sync();
  }
  unmarkSaved(id);
}

export function ensureSavedHome(productId: string) {
  const boarded = state.collections.some((collection) => collection.itemIds.includes(productId));
  if (!boarded && !state.savedItemIds.includes(productId)) {
    state = { ...state, savedItemIds: [...state.savedItemIds, productId] };
    emit();
    sync();
  }
  markSaved(productId);
}

export function createCollection(name: string, description = '', itemIds: string[] = []) {
  const title = name.trim();
  if (!title || !canCreateCollection()) return null;
  const unique = itemIds.filter((id, index) => itemIds.indexOf(id) === index);
  const collection: Collection = {
    id: newId(),
    name: title,
    description: description.trim().slice(0, 120),
    itemIds: unique,
    covers: [],
  };
  state = { ...state, collections: [...state.collections, collection] };
  emit();
  sync();
  unique.forEach(markSaved);
  return collection;
}

export function updateCollection(id: string, name: string, description: string, itemIds: string[]) {
  const current = state.collections.find((collection) => collection.id === id);
  if (!current) return null;
  const unique = itemIds.filter((itemId, index) => itemIds.indexOf(itemId) === index);
  const next: Collection = {
    ...current,
    name: name.trim(),
    description: description.trim().slice(0, 120),
    itemIds: unique,
  };
  state = {
    ...state,
    collections: state.collections.map((collection) => (collection.id === id ? next : collection)),
  };
  emit();
  sync();
  unique.forEach(markSaved);
  for (const itemId of current.itemIds) {
    if (unique.includes(itemId)) continue;
    const still = state.collections.some((collection) => collection.itemIds.includes(itemId)) || state.savedItemIds.includes(itemId);
    if (!still) unmarkSaved(itemId);
  }
  return next;
}

export function deleteCollection(id: string) {
  const current = state.collections.find((collection) => collection.id === id);
  if (!current) return;
  state = { ...state, collections: state.collections.filter((collection) => collection.id !== id) };
  emit();
  sync();
  for (const itemId of current.itemIds) {
    const still = state.collections.some((collection) => collection.itemIds.includes(itemId)) || state.savedItemIds.includes(itemId);
    if (!still) unmarkSaved(itemId);
  }
}

export function removeFromCollection(collectionId: string, productId: string) {
  const current = state.collections.find((collection) => collection.id === collectionId);
  if (!current || !current.itemIds.includes(productId)) return;
  state = {
    ...state,
    collections: state.collections.map((collection) =>
      collection.id === collectionId
        ? { ...collection, itemIds: collection.itemIds.filter((itemId) => itemId !== productId) }
        : collection,
    ),
    savedItemIds: state.savedItemIds.filter((itemId) => itemId !== productId),
  };
  emit();
  sync();
  const still = state.collections.some((collection) => collection.itemIds.includes(productId));
  if (!still) unmarkSaved(productId);
}

export function saveProduct(productId: string, collectionId: string | null) {
  if (collectionId) {
    state = {
      ...state,
      collections: state.collections.map((collection) => {
        if (collection.id === collectionId) {
          return collection.itemIds.includes(productId) ? collection : { ...collection, itemIds: [...collection.itemIds, productId] };
        }
        return collection.itemIds.includes(productId)
          ? { ...collection, itemIds: collection.itemIds.filter((item) => item !== productId) }
          : collection;
      }),
    };
    emit();
    sync();
    markSaved(productId);
    const collection = state.collections.find((item) => item.id === collectionId);
    return { id: collectionId, name: collection?.name ?? SAVED_ITEMS_NAME };
  }
  state = {
    ...state,
    collections: state.collections.map((collection) =>
      collection.itemIds.includes(productId)
        ? { ...collection, itemIds: collection.itemIds.filter((item) => item !== productId) }
        : collection,
    ),
    savedItemIds: state.savedItemIds.includes(productId) ? state.savedItemIds : [...state.savedItemIds, productId],
  };
  emit();
  sync();
  markSaved(productId);
  return { id: SAVED_ITEMS_ID, name: SAVED_ITEMS_NAME };
}
