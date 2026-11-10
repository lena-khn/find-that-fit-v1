import { useSyncExternalStore } from 'react';

import { allowRemote, pauseRemote, pullAccount } from '@/lib/account-data';
import { clearLibrary } from '@/lib/collections';
import { clearHistoryItems } from '@/lib/history-items';
import { clearNotes } from '@/lib/item-notes';
import { applyRemoteProfile, getProfile } from '@/lib/profile';
import { clearRecentSearches } from '@/lib/recent-searches';
import { getSupabase, isSupabaseConfigured, requestPasswordRecovery } from '@/lib/supabase';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type AuthFailure = 'email-taken' | 'invalid' | 'failed' | 'confirm';

type SessionSnapshot = {
  ready: boolean;
  userId: string | null;
};

const listeners = new Set<() => void>();
let session: SessionSnapshot = { ready: !isSupabaseConfigured(), userId: null };
const RESET_KEY = 'findthatfit.passwordReset';
let resetPending = false;

export function isPasswordResetPending() {
  return resetPending;
}

export async function loadPasswordResetPending() {
  try {
    resetPending = (await AsyncStorage.getItem(RESET_KEY)) === '1';
  } catch {
    resetPending = false;
  }
}

function setPasswordResetPending(pending: boolean) {
  resetPending = pending;
  void AsyncStorage.setItem(RESET_KEY, pending ? '1' : '0').catch(() => undefined);
}

function emit() {
  for (const listener of listeners) listener();
}

function setSession(userId: string | null) {
  session = { ready: true, userId };
  emit();
}

export function hasSession() {
  return session.userId != null;
}

export function hydrateSession() {
  const client = getSupabase();
  if (!client) {
    setSession(null);
    return loadPasswordResetPending();
  }
  return loadPasswordResetPending().then(() =>
    client.auth
      .initialize()
      .catch(() => undefined)
      .then(() => client.auth.getSession())
      .then(({ data }) => {
        setSession(data.session?.user.id ?? null);
        client.auth.onAuthStateChange((_event, next) => {
          setSession(next?.user.id ?? null);
        });
      })
      .catch(() => {
        setSession(null);
      }),
  );
}

export function useSession() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => session,
    () => session,
  );
}

function usernameFrom(name: string, email: string) {
  const fromName = name.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 16);
  if (fromName.length >= 3) return fromName;
  const fromEmail = email.split('@')[0]?.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 16) ?? '';
  return fromEmail.length >= 3 ? fromEmail : 'member';
}

export async function signUpWithEmail(input: { name: string; email: string; password: string }) {
  const supabase = getSupabase();
  if (!supabase) return { ok: false as const, code: 'failed' as const };
  const email = input.email.trim();
  const name = input.name.trim();
  const username = usernameFrom(name, email);
  const { data, error } = await supabase.auth.signUp({
    email,
    password: input.password,
    options: { data: { name, username } },
  });
  if (error) {
    const message = error.message.toLowerCase();
    const code = 'code' in error && typeof error.code === 'string' ? error.code : '';
    const taken = code === 'user_already_exists' || message.includes('already') || message.includes('registered');
    if (taken) {
      const signedIn = await supabase.auth.signInWithPassword({ email, password: input.password });
      if (!signedIn.error && signedIn.data.session) {
        setSession(signedIn.data.session.user.id);
        allowRemote();
        await pullAccount();
        const savedName = signedIn.data.user?.user_metadata?.username;
        return {
          ok: true as const,
          username: typeof savedName === 'string' && savedName.length >= 3 ? savedName : username,
          existing: true as const,
        };
      }
      return { ok: false as const, code: 'email-taken' as const };
    }
    return { ok: false as const, code: 'failed' as const };
  }
  if (!data.session) return { ok: false as const, code: 'confirm' as const };
  setSession(data.session.user.id);
  allowRemote();
  return { ok: true as const, username, existing: false as const };
}

export async function signInWithEmail(email: string, password: string) {
  const supabase = getSupabase();
  if (!supabase) return { ok: false as const, code: 'failed' as const };
  const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error || !data.session) return { ok: false as const, code: 'invalid' as const };
  setSession(data.session.user.id);
  const loaded = await pullAccount();
  if (!loaded) {
    pauseRemote();
    await supabase.auth.signOut();
    setSession(null);
    return { ok: false as const, code: 'failed' as const };
  }
  return { ok: true as const };
}

export async function sendPasswordReset(email: string) {
  return requestPasswordRecovery(email.trim());
}

export async function verifyPasswordCode(email: string, token: string) {
  const supabase = getSupabase();
  if (!supabase) return { ok: false as const, code: 'failed' as const };
  const { data, error } = await supabase.auth.verifyOtp({
    email: email.trim(),
    token: token.trim(),
    type: 'recovery',
  });
  if (error || !data.session) return { ok: false as const, code: 'invalid' as const };
  setPasswordResetPending(true);
  setSession(data.session.user.id);
  return { ok: true as const };
}

export async function updatePassword(password: string) {
  const supabase = getSupabase();
  if (!supabase) return { ok: false as const, code: 'failed' as const };
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { ok: false as const, code: 'failed' as const };
  return { ok: true as const };
}

export async function endRecoverySession() {
  setPasswordResetPending(false);
  setSession(null);
  const supabase = getSupabase();
  if (supabase) await supabase.auth.signOut();
}

export async function signOut() {
  pauseRemote();
  const current = getProfile();
  applyRemoteProfile({
    ...current,
    name: '',
    username: '',
    email: '',
    photoUri: null,
    plan: 'Free',
  });
  clearLibrary();
  clearHistoryItems();
  clearRecentSearches();
  clearNotes();
  setSession(null);
  const supabase = getSupabase();
  if (supabase) await supabase.auth.signOut();
}
