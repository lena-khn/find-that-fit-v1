import { Buffer } from 'buffer';
import { File } from 'expo-file-system';

import { countryIso } from '@/lib/countries';
import type { FashionItem } from '@/lib/fashion-track';
import { isOnline } from '@/lib/network';
import { renderEditLocal } from '@/lib/adjust-photo';
import { analyzeEditedPhoto, detectFashionPhoto, photoApiConfigured } from '@/lib/photo-api';
import { getPendingAnalysis } from '@/lib/pending-analysis';
import { getProfile } from '@/lib/profile';
import { applyMatchDecisions, chooseProducts, coerceProducts, keepDetections, limitReached, searchCatalog, type ClothingItem, type SearchHints, type ShopProduct } from '@/lib/pipeline';
import { setDetections, setShopProducts } from '@/lib/pipeline-session';
import { FREE_DAILY_SEARCHES, applyRemoteUsage, canSearch } from '@/lib/search-quota';
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase';

export type PipelineFailure = 'limit' | 'offline' | 'failed';

export type DetectOutcome =
  | { ok: true; items: ClothingItem[]; status: 'ok' | 'no_item_detected' | 'item_not_relevant' | 'low_quality' }
  | { ok: false; reason: PipelineFailure };

export type SearchOutcome =
  | { ok: true; products: ShopProduct[]; source: 'live' | 'catalog' }
  | { ok: false; reason: PipelineFailure };

type VisionPayload = {
  items?: FashionItem[];
  products?: ShopProduct[];
  error?: string;
};

function todayStart() {
  const start = new Date();
  start.setUTCHours(0, 0, 0, 0);
  return start.toISOString();
}

export async function countTodaySearches(): Promise<number | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  const userId = data.session?.user.id;
  if (!userId) return null;
  const { count, error } = await supabase
    .from('search_history')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .gte('created_at', todayStart());
  if (error || count == null) return null;
  return count;
}

export async function refreshSearchAllowance() {
  const count = await countTodaySearches();
  if (count == null) return;
  applyRemoteUsage(count);
}

export async function assertSearchAllowed(plan = getProfile().plan) {
  if (plan !== 'Free') return true;
  const count = await countTodaySearches();
  if (count == null) return canSearch(plan);
  applyRemoteUsage(count);
  return !limitReached(plan, count);
}

async function callVision(body: Record<string, unknown>): Promise<VisionPayload | null> {
  const supabase = getSupabase();
  if (!supabase || !isSupabaseConfigured()) return null;
  try {
    const { data, error } = await supabase.functions.invoke('vision', { body });
    if (error || !data || typeof data !== 'object') return null;
    return data as VisionPayload;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.warn('[pipeline] vision unavailable', message);
    return null;
  }
}

export async function detectClothing(image: string): Promise<DetectOutcome> {
  if (!isOnline()) return { ok: false, reason: 'offline' };
  if (!(await assertSearchAllowed())) return { ok: false, reason: 'limit' };
  try {
    const pending = getPendingAnalysis();
    if (pending && photoApiConfigured()) {
      const result = await analyzeEditedPhoto(pending.photoId, pending.edit);
      const items = result.status === 'ok' ? keepFrom(result.items, image) : [];
      setDetections(items);
      return { ok: true, items, status: result.status };
    }
    if (photoApiConfigured() && image) {
      const detected = await detectFashionPhoto(image);
      const items = keepFrom(detected.items, image);
      setDetections(items);
      return { ok: true, items, status: items.length ? 'ok' : 'no_item_detected' };
    }
    const remote = await callVision({ action: 'detect', image: image.startsWith('http') ? image : undefined });
    if (remote?.error === 'limit') return { ok: false, reason: 'limit' };
    const items = keepFrom(remote?.items ?? [], image);
    setDetections(items);
    return { ok: true, items, status: items.length ? 'ok' : 'no_item_detected' };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.warn('[pipeline] detect failed', message);
    return { ok: false, reason: 'failed' };
  }
}

function keepFrom(items: FashionItem[] | undefined, image: string) {
  return keepDetections(Array.isArray(items) ? items : [], image);
}

export async function searchProducts(
  itemImage: string,
  options: { label: string; region?: string; currency?: string; bbox?: ClothingItem['bbox'] } & SearchHints,
): Promise<SearchOutcome> {
  if (!isOnline()) return { ok: false, reason: 'offline' };
  if (!(await assertSearchAllowed())) return { ok: false, reason: 'limit' };
  const profile = getProfile();
  const region = options.region || profile.region;
  const currency = options.currency || profile.currencyCode;
  const country = countryIso(region);
  const label = options.label.trim();
  const cropped = await cropForSearch(itemImage, options.bbox);
  const image = await imagePayload(cropped);
  if (!image.image_base64 && !image.image_url) {
    logSearch('not-called', { reason: image.reason, label });
    return catalogResult(label, country, currency, image.reason || 'no-image');
  }
  const supabase = getSupabase();
  if (!supabase) {
    logSearch('not-called', { reason: 'supabase-not-configured', label });
    return catalogResult(label, country, currency, 'supabase-not-configured');
  }
  try {
    const { data, error } = await supabase.functions.invoke('search-products', {
      body: {
        image_base64: image.image_base64,
        image_url: image.image_url,
        label,
        region,
        country,
        currency,
        bbox: options.bbox,
        attributes: options.attributes,
        embedding: options.embedding,
        part: options.part,
      },
    });
    const payload = data && typeof data === 'object' ? (data as VisionPayload & { code?: string; message?: string }) : null;
    const products = coerceProducts(payload?.products);
    const status = error && typeof error === 'object' && 'context' in error && typeof (error as { context?: { status?: number } }).context?.status === 'number'
      ? (error as { context: { status: number } }).context.status
      : null;
    const outcome = payload?.error === 'limit' ? 'error' : error ? 'error' : products.length > 0 ? 'live' : 'empty';
    logSearch(outcome, {
      label,
      image: image.image_base64 ? 'base64' : 'url',
      status,
      code: payload?.code ?? null,
      message: payload?.message ?? null,
      payloadError: payload?.error ?? null,
      functionError: error?.message ?? null,
      count: products.length,
      titles: products.slice(0, 8).map((product) => product.title),
      matchTypes: products.map((product) => product.match_type),
    });
    if (payload?.error === 'limit') return { ok: false, reason: 'limit' };
    const chosen = chooseProducts(products, []);
    if (chosen.source === 'live') {
      const ranked = applyMatchDecisions(chosen.products, label, options);
      if (!ranked.length) {
        setShopProducts([]);
        return { ok: true, products: [], source: 'live' };
      }
      setShopProducts(ranked);
      return { ok: true, products: ranked, source: 'live' };
    }
    return catalogResult(label, country, currency, error ? 'function-error' : 'empty');
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    logSearch('error', { label, functionError: message, count: 0 });
    return catalogResult(label, country, currency, 'function-error');
  }
}

function catalogResult(label: string, country: string, currency: string, reason: string): SearchOutcome {
  const chosen = chooseProducts([], searchCatalog(label || 'outfit', country, currency));
  logSearch('fallback', {
    label,
    reason,
    count: chosen.products.length,
    titles: chosen.products.slice(0, 8).map((product) => product.title),
  });
  if (!chosen.products.length) return { ok: false, reason: 'failed' };
  setShopProducts(chosen.products);
  return { ok: true, products: chosen.products, source: 'catalog' };
}

async function cropForSearch(uri: string, bbox?: ClothingItem['bbox']) {
  if (!uri || !bbox || bbox.w <= 0 || bbox.h <= 0) return uri;
  if (bbox.w >= 0.98 && bbox.h >= 0.98) return uri;
  try {
    const cropped = await renderEditLocal(uri, {
      rotation_deg: 0,
      crop: { x: bbox.x, y: bbox.y, w: bbox.w, h: bbox.h },
      enhance: false,
    });
    console.info('[search-products] crop', { ok: Boolean(cropped), x: bbox.x, y: bbox.y, w: bbox.w, h: bbox.h });
    return cropped?.uri || uri;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.info('[search-products] crop', { ok: false, message });
    return uri;
  }
}

function logSearch(outcome: 'not-called' | 'error' | 'empty' | 'live' | 'fallback', detail: Record<string, unknown>) {
  console.info('[search-products]', outcome, detail);
}

const MAX_IMAGE_BYTES = 1_200_000;

async function imagePayload(uri: string): Promise<{ image_base64?: string; image_url?: string; reason: string }> {
  if (uri.startsWith('http://') || uri.startsWith('https://')) return { image_url: uri, reason: '' };
  if (!uri) return { reason: 'no-image' };
  try {
    const bytes = await new File(uri).bytes();
    if (!bytes?.byteLength) return { reason: 'empty-image' };
    if (bytes.byteLength > MAX_IMAGE_BYTES) return { reason: `image-too-large:${bytes.byteLength}` };
    return { image_base64: Buffer.from(bytes).toString('base64'), reason: '' };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { reason: `image-read-failed:${message}` };
  }
}

export { FREE_DAILY_SEARCHES };
