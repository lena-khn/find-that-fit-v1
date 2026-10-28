import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

const STORAGE_KEY = 'findthatfit.intro';

export const TOUR_STEPS = 5;

type Intro = {
  account: boolean;
  searched: boolean;
  done: boolean;
  step: number;
};

const listeners = new Set<() => void>();

const settled: Intro = { account: false, searched: true, done: true, step: TOUR_STEPS };

let intro: Intro = { ...settled };
let hydrated = false;

function emit() {
  for (const listener of listeners) listener();
}

function persist() {
  return AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(intro));
}

export function hydrateIntro() {
  if (hydrated) return Promise.resolve();
  hydrated = true;
  return AsyncStorage.getItem(STORAGE_KEY)
    .then((raw) => {
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<Intro>;
      intro = parsed.account
        ? {
            account: true,
            searched: Boolean(parsed.searched),
            done: Boolean(parsed.done),
            step: typeof parsed.step === 'number' ? parsed.step : 0,
          }
        : { ...settled };
      emit();
    })
    .catch(() => undefined);
}

export function startNewAccount() {
  intro = { account: true, searched: false, done: false, step: 0 };
  emit();
  void persist();
}

export function settleAccount() {
  intro = { account: false, searched: true, done: true, step: TOUR_STEPS };
  emit();
  void persist();
}

export function markSearched() {
  if (intro.searched) return;
  intro = { ...intro, searched: true };
  emit();
  void persist();
}

export function skipTour() {
  if (intro.done) return;
  intro = { ...intro, done: true };
  emit();
  void persist();
}

export function nextTour() {
  if (intro.done) return;
  const step = intro.step + 1;
  intro = { ...intro, step, done: step >= TOUR_STEPS };
  emit();
  void persist();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function snapshot() {
  return intro;
}

export function useIntro() {
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}
