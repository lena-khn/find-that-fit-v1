import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

const STORAGE_KEY = 'findthatfit.searchQuota';

export const FREE_DAILY_SEARCHES = 5;

const START_USED = 2;

type Quota = {
  day: string;
  used: number;
};

const listeners = new Set<() => void>();

let quota: Quota = { day: today(), used: START_USED };
let hydrated = false;

function today() {
  const date = new Date();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function emit() {
  for (const listener of listeners) listener();
}

function snapshot(): Quota {
  const day = today();
  if (quota.day !== day) {
    quota = { day, used: 0 };
    void persist();
  }
  return quota;
}

function persist() {
  return AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(quota));
}

export function hydrateSearchQuota() {
  if (hydrated) return Promise.resolve();
  hydrated = true;
  return AsyncStorage.getItem(STORAGE_KEY)
    .then((raw) => {
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<Quota>;
      if (parsed.day === today() && typeof parsed.used === 'number') {
        quota = { day: parsed.day, used: Math.max(0, parsed.used) };
        emit();
      }
    })
    .catch(() => undefined);
}

export function searchesLeft(plan: string) {
  if (plan !== 'Free') return FREE_DAILY_SEARCHES;
  return Math.max(0, FREE_DAILY_SEARCHES - snapshot().used);
}

export function canSearch(plan: string) {
  return plan !== 'Free' || searchesLeft(plan) > 0;
}

export function takeSearch(plan: string) {
  if (plan !== 'Free') return true;
  const current = snapshot();
  if (current.used >= FREE_DAILY_SEARCHES) return false;
  quota = { day: current.day, used: current.used + 1 };
  emit();
  void persist();
  return true;
}

export function noteSuccessfulSearch(plan: string) {
  if (plan !== 'Free') return;
  const current = snapshot();
  quota = { day: current.day, used: current.used + 1 };
  emit();
  void persist();
}

export function applyRemoteUsage(used: number) {
  quota = { day: today(), used: Math.max(0, used) };
  emit();
  void persist();
}

export function resetFreeQuota() {
  quota = { day: today(), used: START_USED };
  emit();
  void persist();
}

export function hoursUntilReset() {
  const now = new Date();
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  return Math.max(1, Math.round((midnight.getTime() - now.getTime()) / 3600000));
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useSearchQuota() {
  const current = useSyncExternalStore(subscribe, snapshot, snapshot);
  return {
    left: Math.max(0, FREE_DAILY_SEARCHES - current.used),
    total: FREE_DAILY_SEARCHES,
  };
}
