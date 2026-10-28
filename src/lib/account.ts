import AsyncStorage from '@react-native-async-storage/async-storage';

const NAME_KEY = 'findthatfit.account-name';
const AVATAR_KEY = 'findthatfit.avatars';

export const AVATAR_COUNT = 7;

export async function saveAccountName(name: string) {
  const trimmed = name.trim();
  if (!trimmed) return;
  await AsyncStorage.setItem(NAME_KEY, trimmed);
}

export async function loadAccountName() {
  return (await AsyncStorage.getItem(NAME_KEY)) ?? '';
}

export async function avatarIndexFor(userKey: string) {
  const key = userKey.trim().toLowerCase() || 'guest';
  let map: Record<string, number> = {};
  try {
    const raw = await AsyncStorage.getItem(AVATAR_KEY);
    if (raw) map = JSON.parse(raw) as Record<string, number>;
  } catch {
    map = {};
  }

  const existing = map[key];
  if (typeof existing === 'number' && existing >= 0 && existing < AVATAR_COUNT) return existing;

  const index = Math.floor(Math.random() * AVATAR_COUNT);
  map[key] = index;
  await AsyncStorage.setItem(AVATAR_KEY, JSON.stringify(map));
  return index;
}
