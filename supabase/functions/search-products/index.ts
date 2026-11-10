// Visual product search. Deploy with:
// supabase functions deploy search-products
// Secret: BING_VISUAL_SEARCH_KEY (Bing Visual Search). Never put this key in the app.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { compareDecisions, decideMatch, parseQuery } from '../../../src/lib/vision-rank.ts';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const RESALE = ['ebay', 'poshmark', 'depop', 'vinted', 'vestiaire', 'thredup', 'grailed', 'therealreal', 'mercari', 'rebag'];

const MARKET: Record<string, string> = {
  US: 'en-US',
  GB: 'en-GB',
  CA: 'en-CA',
  AU: 'en-AU',
  DE: 'de-DE',
  FR: 'fr-FR',
  IT: 'it-IT',
  ES: 'es-ES',
  NL: 'nl-NL',
  SE: 'sv-SE',
  JP: 'ja-JP',
  KR: 'ko-KR',
  BR: 'pt-BR',
  IN: 'en-IN',
};

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const supabase = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_ANON_KEY') ?? '', {
      global: { headers: { Authorization: request.headers.get('Authorization') ?? '' } },
    });
    const { data } = await supabase.auth.getUser();
    const user = data.user;
    if (!user) return json({ error: 'unauthorized' }, 401);
    if (await overLimit(supabase, user.id)) return json({ error: 'limit' });

    const body = await request.json().catch(() => ({}));
    const label = typeof body.label === 'string' ? body.label : '';
    const country = typeof body.country === 'string' ? body.country : '';
    const currency = typeof body.currency === 'string' && body.currency ? body.currency : 'USD';
    const hints = {
      ...(body.attributes && typeof body.attributes === 'object' ? body.attributes : {}),
      part: typeof body.part === 'string' ? body.part : '',
      embedding: Array.isArray(body.embedding) ? body.embedding.filter((value: unknown) => typeof value === 'number') : [],
    };
    const bytes = await imageBytes(body);
    if (!bytes) return json({ error: 'failed', products: [] });

    const key = Deno.env.get('BING_VISUAL_SEARCH_KEY') ?? '';
    if (!key) {
      console.warn('[search-products] BING_VISUAL_SEARCH_KEY is not set');
      return json({ error: 'failed', products: [] });
    }

    const market = MARKET[country] ?? 'en-US';
    let offers = await bingOffers(bytes, market, key);
    let local = market !== 'en-US' || country === 'US';
    if (!offers.length && market !== 'en-US') {
      offers = await bingOffers(bytes, 'en-US', key);
      local = false;
    }
    return json({ products: normalize(offers, label, country, currency, local, hints) });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'failed';
    console.warn('[search-products]', message);
    return json({ error: 'failed', products: [] }, 500);
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
}

async function overLimit(supabase: ReturnType<typeof createClient>, userId: string) {
  const { data: profile } = await supabase.from('profiles').select('plan').eq('id', userId).maybeSingle();
  if (profile?.plan === 'pro') return false;
  const start = new Date();
  start.setUTCHours(0, 0, 0, 0);
  const { count } = await supabase
    .from('search_history')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .gte('created_at', start.toISOString());
  return (count ?? 0) >= 5;
}

async function imageBytes(body: { image_base64?: unknown; image_url?: unknown }) {
  if (typeof body.image_base64 === 'string' && body.image_base64.length > 0) {
    const binary = atob(body.image_base64);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    return bytes;
  }
  if (typeof body.image_url === 'string' && body.image_url.startsWith('http')) {
    const response = await fetch(body.image_url);
    if (!response.ok) return null;
    return new Uint8Array(await response.arrayBuffer());
  }
  return null;
}

async function bingOffers(bytes: Uint8Array, market: string, key: string) {
  const form = new FormData();
  form.append('knowledgeRequest', JSON.stringify({ imageInfo: {} }));
  form.append('image', new Blob([bytes], { type: 'image/jpeg' }), 'item.jpg');
  const response = await fetch(`https://api.bing.microsoft.com/v7.0/images/visualsearch?mkt=${encodeURIComponent(market)}`, {
    method: 'POST',
    headers: { 'Ocp-Apim-Subscription-Key': key },
    body: form,
  });
  if (!response.ok) {
    console.warn('[search-products] provider', response.status);
    return [];
  }
  return extractOffers(await response.json());
}

type Offer = { title: string; seller: string; price: number; currency?: string; url: string; image?: string; domain?: string };

function extractOffers(payload: { tags?: { actions?: { actionType?: string; data?: Record<string, unknown> }[] }[] }): Offer[] {
  const found: Offer[] = [];
  for (const tag of payload.tags ?? []) {
    for (const action of tag.actions ?? []) {
      const data = action.data ?? {};
      if (action.actionType === 'ShoppingSources') {
        for (const offer of asList(data.offers)) pushOffer(found, offer, imageOf(offer));
      }
      if (action.actionType === 'ProductVisualSearch') {
        for (const item of asList(data.value)) {
          const thumb = text(item.thumbnailUrl);
          const aggregate = item.insightsMetadata && typeof item.insightsMetadata === 'object' ? (item.insightsMetadata as { aggregateOffer?: { offers?: unknown } }).aggregateOffer : undefined;
          const offers = asList(aggregate?.offers);
          for (const offer of offers) pushOffer(found, offer, imageOf(offer) || thumb);
        }
      }
    }
  }
  return found;
}

function asList(value: unknown): Record<string, unknown>[] {
  return Array.isArray(value) ? value.filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object') : [];
}

function text(value: unknown) {
  return typeof value === 'string' ? value : '';
}

function imageOf(offer: Record<string, unknown>) {
  const image = offer.image;
  if (image && typeof image === 'object') {
    const row = image as { thumbnailUrl?: unknown; url?: unknown };
    return text(row.thumbnailUrl) || text(row.url);
  }
  return '';
}

function pushOffer(found: Offer[], offer: Record<string, unknown>, image: string) {
  const seller = offer.seller && typeof offer.seller === 'object' ? text((offer.seller as { name?: unknown }).name) : '';
  const price = typeof offer.price === 'number' ? offer.price : Number.NaN;
  const url = text(offer.url);
  const title = text(offer.name);
  if (!title || !seller || !url.startsWith('http') || !(price > 0)) return;
  let domain = '';
  try {
    domain = new URL(url).hostname;
  } catch {
    domain = '';
  }
  found.push({
    title,
    seller,
    price,
    currency: text(offer.priceCurrency) || undefined,
    url,
    image: image.startsWith('http') ? image : undefined,
    domain,
  });
}

function normalize(
  offers: Offer[],
  label: string,
  country: string,
  currency: string,
  local: boolean,
  hints: { part?: string; embedding?: number[]; color?: string; pattern?: string; material?: string; sleeve?: string; neckline?: string; length?: string },
) {
  const prices = offers.map((offer) => offer.price).sort((a, b) => a - b);
  const median = prices[Math.floor(prices.length / 2)] ?? 0;
  const query = parseQuery(label, hints);
  const groups = new Map<string, { offers: Offer[]; visualRank: number }>();
  offers.forEach((offer, index) => {
    const key = offer.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'item';
    const current = groups.get(key);
    if (!current) {
      groups.set(key, { offers: [offer], visualRank: index });
      return;
    }
    current.offers.push(offer);
    current.visualRank = Math.min(current.visualRank, index);
  });
  const products = [];
  let index = 0;
  for (const [key, group] of groups) {
    const first = group.offers[0];
    const resale = group.offers.some((offer) => RESALE.some((name) => `${offer.seller} ${offer.domain ?? ''} ${offer.url}`.toLowerCase().includes(name)));
    const decision = decideMatch(
      query,
      {
        title: first.title,
        brand: first.seller,
        price: Math.min(...group.offers.map((offer) => offer.price)),
        resale,
        shipsToUser: Boolean(local && country),
        visualRank: group.visualRank,
      },
      median,
    );
    if (!decision) continue;
    const ships = local && country ? [country] : ['INTL'];
    const stores = group.offers
      .map((offer) => ({
        name: offer.seller,
        price: offer.price,
        url: offer.url,
        ships,
        ships_to_user: Boolean(local && country && ships.includes(country)),
      }))
      .sort((a, b) => Number(b.ships_to_user) - Number(a.ships_to_user) || a.price - b.price);
    products.push({
      product_id: `vis-${key}-${index}`,
      title: first.title,
      brand: first.seller,
      price: stores[0].price,
      original_price: Math.max(...group.offers.map((offer) => offer.price)),
      currency: first.currency || currency,
      image_urls: group.offers.map((offer) => offer.image).filter((url): url is string => Boolean(url)),
      match_type: decision.match_type,
      condition: decision.match_type === 'preowned' ? 'preowned' : 'new',
      confidence: decision.confidence,
      stores,
      visual_rank: group.visualRank,
      score: decision.score,
      attributes: { color: decision.color || undefined, on_sale: decision.match_type === 'dupe' || decision.match_type === 'preowned' },
    });
    index += 1;
  }
  products.sort((left, right) => compareDecisions(left, right));
  return products.map(({ score: _score, ...product }) => product);
}
