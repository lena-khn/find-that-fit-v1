import { MATCHES } from '@/lib/matches';
import { getShopProduct } from '@/lib/pipeline-session';
import { matchKind } from '@/lib/pipeline';
import type { Profile } from '@/lib/profile';
import { applyRemoteProfile } from '@/lib/profile';
import { replaceLibrary, type Collection } from '@/lib/collections';
import { replaceHistoryItems, type HistoryGroup, type HistoryItem } from '@/lib/history-items';
import { replaceNotes } from '@/lib/item-notes';
import { replaceRecentSearches, type RecentKind, type RecentSearch } from '@/lib/recent-searches';
import { getSupabase } from '@/lib/supabase';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function newId() {
  const cryptoRef = globalThis.crypto;
  if (cryptoRef?.randomUUID) return cryptoRef.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const rand = Math.floor(Math.random() * 16);
    const value = char === 'x' ? rand : (rand & 0x3) | 0x8;
    return value.toString(16);
  });
}

type LibrarySnapshot = {
  collections: Collection[];
  savedItemIds: string[];
};

let libraryQueue: Promise<void> = Promise.resolve();
let remoteReady = false;

export function pauseRemote() {
  remoteReady = false;
}

export function allowRemote() {
  remoteReady = true;
}

export function planToRemote(plan: string) {
  if (plan === 'Monthly') return { plan: 'pro' as const, plan_period: 'monthly' as const };
  if (plan === 'Yearly') return { plan: 'pro' as const, plan_period: 'yearly' as const };
  if (plan === 'Pro') return { plan: 'pro' as const, plan_period: null };
  return { plan: 'free' as const, plan_period: null };
}

export function planFromRemote(plan: string | null, period: string | null) {
  if (plan !== 'pro') return 'Free';
  if (period === 'monthly') return 'Monthly';
  if (period === 'yearly') return 'Yearly';
  return 'Pro';
}

async function userId() {
  const supabase = getSupabase();
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.user.id ?? null;
}

function productSnapshot(productId: string) {
  const live = getShopProduct(productId);
  if (live) {
    return {
      id: live.product_id,
      name: live.title,
      store: live.brand,
      price: live.price,
      currency: live.currency,
      kind: matchKind(live.match_type),
      preOwned: live.condition === 'preowned',
      image: live.image_urls[0],
    };
  }
  const item = MATCHES.find((match) => match.id === productId);
  if (!item) return { id: productId };
  return {
    id: item.id,
    name: item.name,
    store: item.store,
    price: item.price,
    kind: item.kind,
    preOwned: Boolean(item.preOwned),
  };
}

export async function pushProfile(profile: Profile) {
  const id = await userId();
  const supabase = getSupabase();
  if (!supabase || !id) return;
  const remotePlan = planToRemote(profile.plan);
  const username = profile.username.replace(/^@/, '').trim();
  await supabase.from('profiles').upsert({
    id,
    name: profile.name.trim(),
    username: username || null,
    email: profile.email.trim() || null,
    avatar_url: profile.photoUri,
    avatar_index: profile.avatarIndex,
    region: profile.region.trim() || 'United States',
    currency_code: profile.currencyCode || 'USD',
    currency_symbol: profile.currencySymbol || '$',
    plan: remotePlan.plan,
    plan_period: remotePlan.plan_period,
    push_enabled: profile.pushEnabled,
    language: profile.language || 'en',
  });
}

export async function remoteUsernameTaken(username: string, ownUsername: string) {
  const id = await userId();
  const supabase = getSupabase();
  if (!supabase || !id) return false;
  const value = username.replace(/^@/, '').trim().toLowerCase();
  const own = ownUsername.replace(/^@/, '').trim().toLowerCase();
  if (!value || value === own) return false;
  const { data } = await supabase.from('profiles').select('id, username').ilike('username', value);
  return (data ?? []).some((row) => row.id !== id && row.username?.toLowerCase() === value);
}

export function scheduleLibraryPush(snapshot: LibrarySnapshot) {
  const supabase = getSupabase();
  if (!supabase || !remoteReady) return;
  const copy: LibrarySnapshot = {
    savedItemIds: [...snapshot.savedItemIds],
    collections: snapshot.collections.map((collection) => ({
      ...collection,
      itemIds: [...collection.itemIds],
      covers: [...collection.covers],
    })),
  };
  void supabase.auth.getSession().then(({ data }) => {
    const owner = data.session?.user.id;
    if (!owner) return;
    libraryQueue = libraryQueue
      .then(async () => {
        const current = await userId();
        if (current !== owner) return;
        await writeLibrary(copy);
      })
      .catch(() => undefined);
  });
}

async function writeLibrary(snapshot: LibrarySnapshot) {
  const id = await userId();
  const supabase = getSupabase();
  if (!supabase || !id) return;
  const collections = snapshot.collections.filter((collection) => UUID.test(collection.id));
  for (const collection of collections) {
    const { error } = await supabase.from('collections').upsert({
      id: collection.id,
      user_id: id,
      name: collection.name,
      description: collection.description,
    });
    if (error) return;
  }
  const { data: existing } = await supabase.from('collections').select('id').eq('user_id', id);
  const keep = new Set(collections.map((collection) => collection.id));
  const remove = (existing ?? []).map((row) => row.id).filter((collectionId) => !keep.has(collectionId));
  if (remove.length > 0) {
    await supabase.from('saved_items').delete().eq('user_id', id).in('collection_id', remove);
    await supabase.from('collections').delete().eq('user_id', id).in('id', remove);
  }
  const { error: clearItems } = await supabase.from('saved_items').delete().eq('user_id', id);
  if (clearItems) return;
  const rows: {
    user_id: string;
    collection_id: string | null;
    product_id: string;
    product: ReturnType<typeof productSnapshot>;
  }[] = [];
  const placed = new Set<string>();
  for (const collection of collections) {
    for (const productId of collection.itemIds) {
      if (placed.has(productId)) continue;
      placed.add(productId);
      rows.push({
        user_id: id,
        collection_id: collection.id,
        product_id: productId,
        product: productSnapshot(productId),
      });
    }
  }
  for (const productId of snapshot.savedItemIds) {
    if (placed.has(productId)) continue;
    placed.add(productId);
    rows.push({
      user_id: id,
      collection_id: null,
      product_id: productId,
      product: productSnapshot(productId),
    });
  }
  if (rows.length > 0) await supabase.from('saved_items').insert(rows);
}

export async function pushSearch(input: { id: string; title: string; count: number; kind: string; imageUrl?: string }) {
  const id = await userId();
  const supabase = getSupabase();
  if (!supabase || !id || !UUID.test(input.id)) return;
  await supabase.from('search_history').insert({
    id: input.id,
    user_id: id,
    title: input.title,
    result_count: input.count,
    kind: input.kind,
    image_url: input.imageUrl ?? null,
  });
}

export async function deleteRemoteSearch(id: string) {
  const owner = await userId();
  const supabase = getSupabase();
  if (!supabase || !owner || !UUID.test(id)) return;
  await supabase.from('search_history').delete().eq('user_id', owner).eq('id', id);
}

export async function clearRemoteSearches() {
  const owner = await userId();
  const supabase = getSupabase();
  if (!supabase || !owner) return;
  await supabase.from('search_history').delete().eq('user_id', owner);
}

export async function pushNote(productId: string, body: string) {
  const id = await userId();
  const supabase = getSupabase();
  if (!supabase || !id) return;
  const text = body.trim();
  if (!text) {
    await supabase.from('notes').delete().eq('user_id', id).eq('product_id', productId);
    await supabase.from('saved_items').update({ note: null }).eq('user_id', id).eq('product_id', productId);
    return;
  }
  await supabase.from('notes').upsert({ user_id: id, product_id: productId, body: text }, { onConflict: 'user_id,product_id' });
  await supabase.from('saved_items').update({ note: text }).eq('user_id', id).eq('product_id', productId);
}

function groupFor(iso: string): HistoryGroup {
  const date = new Date(iso);
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const yesterday = new Date(start);
  yesterday.setDate(yesterday.getDate() - 1);
  if (date >= start) return 'today';
  if (date >= yesterday) return 'yesterday';
  return 'week';
}

function timeLabel(iso: string) {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (minutes < 1) return 'now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return hours === 1 ? '1 hour ago' : `${hours} hours ago`;
  const days = Math.round(hours / 24);
  return days === 1 ? '1 day ago' : `${days} days ago`;
}

const KINDS = new Set<RecentKind>(['upload', 'soft', 'quiet', 'cherry', 'animal', 'outfit']);

export async function pullAccount() {
  const id = await userId();
  const supabase = getSupabase();
  if (!supabase || !id) return false;
  const [profileResult, collectionResult, savedResult, historyResult, noteResult] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', id).maybeSingle(),
    supabase.from('collections').select('*').eq('user_id', id).order('created_at', { ascending: true }),
    supabase.from('saved_items').select('*').eq('user_id', id),
    supabase.from('search_history').select('*').eq('user_id', id).order('created_at', { ascending: false }),
    supabase.from('notes').select('*').eq('user_id', id),
  ]);
  if (profileResult.error || collectionResult.error || savedResult.error || historyResult.error || noteResult.error) {
    replaceLibrary({ collections: [], savedItemIds: [] });
    replaceHistoryItems([]);
    replaceRecentSearches([]);
    replaceNotes({});
    return false;
  }

  const row = profileResult.data;
  if (row) {
    applyRemoteProfile({
      name: row.name ?? '',
      username: row.username ?? '',
      email: row.email ?? '',
      region: row.region ?? 'United States',
      currencyCode: row.currency_code ?? 'USD',
      currencySymbol: row.currency_symbol ?? '$',
      avatarIndex: row.avatar_index ?? 0,
      photoUri: row.avatar_url ?? null,
      plan: planFromRemote(row.plan, row.plan_period),
      pushEnabled: row.push_enabled ?? true,
      language: row.language ?? 'en',
    });
  }

  const savedRows = savedResult.data ?? [];
  const collections: Collection[] = (collectionResult.data ?? []).map((collection) => ({
    id: collection.id,
    name: collection.name,
    description: collection.description ?? '',
    itemIds: savedRows.filter((item) => item.collection_id === collection.id).map((item) => item.product_id),
    covers: [],
  }));
  replaceLibrary({
    collections,
    savedItemIds: savedRows.filter((item) => !item.collection_id).map((item) => item.product_id),
  });

  const historyRows = historyResult.data ?? [];
  const history: HistoryItem[] = historyRows.map((item) => ({
    id: item.id,
    title: item.title,
    count: item.result_count ?? 0,
    time: timeLabel(item.created_at),
    group: groupFor(item.created_at),
    photoUri: item.image_url ?? undefined,
  }));
  replaceHistoryItems(history);
  const recent: RecentSearch[] = historyRows.slice(0, 12).map((item) => ({
    id: item.id,
    title: item.title,
    count: item.result_count ?? 0,
    kind: KINDS.has(item.kind as RecentKind) ? (item.kind as RecentKind) : 'outfit',
    photoUri: item.image_url ?? undefined,
  }));
  replaceRecentSearches(recent);

  const notes: Record<string, string> = {};
  for (const note of noteResult.data ?? []) {
    if (note.body) notes[note.product_id] = note.body;
  }
  for (const item of savedRows) {
    if (item.note && !notes[item.product_id]) notes[item.product_id] = item.note;
  }
  replaceNotes(notes);
  remoteReady = true;
  return true;
}
