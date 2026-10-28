import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

import { applyLanguage } from '@/i18n';
import { normalizeLanguage } from '@/i18n/languages';
import { pushProfile } from '@/lib/account-data';
import { loadAccountName, saveAccountName } from '@/lib/account';

const STORAGE_KEY = 'findthatfit.profile';

export type Profile = {
  name: string;
  username: string;
  email: string;
  region: string;
  currencyCode: string;
  currencySymbol: string;
  avatarIndex: number;
  photoUri: string | null;
  plan: string;
  pushEnabled: boolean;
  language: string;
};

const EXAMPLE: Profile = {
  name: 'Lena',
  username: 'lena54',
  email: 'lena@gmail.com',
  region: 'United States',
  currencyCode: 'USD',
  currencySymbol: '$',
  avatarIndex: 0,
  photoUri: null,
  plan: 'Free',
  pushEnabled: true,
  language: 'en',
};

const TAKEN_USERNAMES = new Set(['alex', 'maya', 'jordan', 'nina', 'style', 'fitfinder', 'admin']);

export function usernameTaken(username: string, ownUsername: string) {
  const value = username.replace(/^@/, '').trim().toLowerCase();
  const own = ownUsername.replace(/^@/, '').trim().toLowerCase();
  if (!value || value === own) return false;
  return TAKEN_USERNAMES.has(value);
}

const listeners = new Set<() => void>();
let profile: Profile = { ...EXAMPLE };
let hydrateTask: Promise<void> | null = null;
let savedThisSession = false;

function emit() {
  for (const listener of listeners) listener();
}

export function getProfile() {
  return profile;
}

export function saveProfile(next: Profile) {
  savedThisSession = true;
  const name = next.name.trim() || profile.name;
  const username = next.username.replace(/^@/, '').trim() || profile.username;
  const email = next.email.trim() || profile.email;
  profile = {
    ...profile,
    ...next,
    name,
    username,
    email,
    region: next.region.trim() || profile.region,
    language: normalizeLanguage(next.language),
  };
  emit();
  applyLanguage(profile.language);
  void AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  void saveAccountName(name);
  void pushProfile(profile);
}

export function applyRemoteProfile(next: Profile) {
  profile = {
    ...profile,
    ...next,
    language: normalizeLanguage(next.language),
  };
  savedThisSession = true;
  emit();
  applyLanguage(profile.language);
  void AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  if (profile.name) void saveAccountName(profile.name);
}

export function hydrateProfile() {
  if (!hydrateTask) {
    hydrateTask = (async () => {
      let next = { ...EXAMPLE };
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) next = { ...EXAMPLE, ...(JSON.parse(raw) as Partial<Profile>) };
      } catch {
        next = { ...EXAMPLE };
      }
      const stored = await loadAccountName();
      if (stored) next = { ...next, name: stored };
      next = { ...next, language: normalizeLanguage(next.language) };
      if (savedThisSession) return;
      profile = next;
      applyLanguage(profile.language);
      emit();
    })();
  }
  return hydrateTask;
}

export function useProfile() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getProfile,
    getProfile,
  );
}
