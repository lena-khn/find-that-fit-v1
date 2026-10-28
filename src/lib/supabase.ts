import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppState, Platform, type AppStateStatus } from 'react-native';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() ?? '';
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? '';

export function isSupabaseConfigured() {
  return url.length > 0 && anonKey.length > 0;
}

const authStorage = {
  getItem: (key: string) => AsyncStorage.getItem(key).catch(() => null),
  setItem: (key: string, value: string) => AsyncStorage.setItem(key, value).catch(() => undefined),
  removeItem: (key: string) => AsyncStorage.removeItem(key).catch(() => undefined),
};

let client: SupabaseClient | null = null;
let refreshBound = false;

function readGlobal(name: 'window' | 'document') {
  try {
    return (globalThis as Record<string, unknown>)[name];
  } catch {
    return undefined;
  }
}

// React Native 0.81+ aliases `window` to the global object. Supabase still
// treats that as a browser and reads `window.location` while loading a session.
// A missing location throws on launch, including when no session is stored.
function prepareNativeRuntime() {
  if (Platform.OS === 'web') return;
  const browserWindow = readGlobal('window');
  const document = readGlobal('document');
  if (browserWindow == null || document == null) return;
  const location = (browserWindow as { location?: { href?: string } }).location;
  if (location?.href) return;
  try {
    Object.defineProperty(browserWindow, 'location', {
      configurable: true,
      value: { href: 'findthatfit://', hash: '', search: '', pathname: '/', origin: 'findthatfit://' },
    });
  } catch {
    // The runtime already owns this property.
  }
}

function bindAppState(supabase: SupabaseClient) {
  if (refreshBound || Platform.OS === 'web') return;
  refreshBound = true;
  const onChange = (next: AppStateStatus) => {
    if (next === 'active') void supabase.auth.startAutoRefresh();
    else void supabase.auth.stopAutoRefresh();
  };
  AppState.addEventListener('change', onChange);
}

function authEndpoint(path: string) {
  const base = url.replace(/\/$/, '');
  const root = base.endsWith('/auth/v1') ? base : `${base}/auth/v1`;
  return `${root}${path}`;
}

// Password recovery is requested without a PKCE challenge or redirect.
// resetPasswordForEmail() on this client always sends both, and that email is a link.
// This call asks Supabase for the 6-digit recovery code exposed as {{ .Token }}.
export async function requestPasswordRecovery(email: string) {
  if (!isSupabaseConfigured()) return { ok: false as const, code: 'failed' as const };
  try {
    const response = await fetch(authEndpoint('/recover'), {
      method: 'POST',
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email }),
    });
    if (!response.ok) return { ok: false as const, code: 'failed' as const };
    return { ok: true as const };
  } catch {
    return { ok: false as const, code: 'failed' as const };
  }
}

export function getSupabase() {
  if (client || !isSupabaseConfigured()) return client;
  prepareNativeRuntime();
  if (Platform.OS !== 'web') {
    try {
      require('react-native-url-polyfill/auto');
    } catch {
      // Expo already provides URL. Auth still works without the polyfill.
    }
  }
  try {
    client = createClient(url, anonKey, {
      auth: {
        storage: authStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
        flowType: 'pkce',
        skipAutoInitialize: true,
      },
    });
  } catch {
    return null;
  }
  bindAppState(client);
  return client;
}
