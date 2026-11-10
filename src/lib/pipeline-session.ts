import { useSyncExternalStore } from 'react';

import type { MatchItem } from '@/lib/matches';
import { toMatchItem, type ClothingItem, type ShopProduct } from '@/lib/pipeline';

const listeners = new Set<() => void>();

let detections: ClothingItem[] = [];
let products: ShopProduct[] = [];
let matches: MatchItem[] = [];
let selected: ClothingItem | null = null;

function emit() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function clearPipeline() {
  detections = [];
  products = [];
  matches = [];
  selected = null;
  emit();
}

export function setDetections(next: ClothingItem[]) {
  detections = next;
  emit();
}

export function getDetections() {
  return detections;
}

export function setSelectedItem(item: ClothingItem | null) {
  selected = item;
}

export function getSelectedItem() {
  return selected;
}

export function setShopProducts(next: ShopProduct[]) {
  products = next;
  matches = next.map((product, index) => toMatchItem(product, index));
  emit();
}

export function getShopProduct(id: string | undefined) {
  if (!id) return undefined;
  return products.find((product) => product.product_id === id);
}

export function getMatchItems() {
  return matches;
}

export function useDetections() {
  return useSyncExternalStore(subscribe, getDetections, getDetections);
}

export function usePipelineMatches() {
  return useSyncExternalStore(subscribe, getMatchItems, getMatchItems);
}
