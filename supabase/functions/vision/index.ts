// Detection and visual search. Deploy with:
// supabase functions deploy vision
// Secrets (never put these in the app): FASHION_VISION_URL, FASHION_VISION_KEY
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const STORES = [
  { name: 'Arlo Studio', ships: ['US', 'CA'], price: 148 },
  { name: 'Vela', ships: ['US', 'GB', 'INTL'], price: 164 },
  { name: 'North & Line', ships: ['GB', 'DE', 'FR'], price: 139 },
  { name: 'Maison Edit', ships: ['FR', 'INTL'], price: 112 },
  { name: 'Hearth Supply', ships: ['INTL'], price: 96 },
  { name: 'Atelier Resale', ships: ['US', 'GB', 'INTL'], price: 68, resale: true },
];

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const supabase = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_ANON_KEY') ?? '', {
      global: { headers: { Authorization: request.headers.get('Authorization') ?? '' } },
    });
    const { data } = await supabase.auth.getUser();
    const user = data.user;
    if (!user) return json({ error: 'unauthorized' }, 401);

    const body = await request.json().catch(() => ({}));
    const blocked = await overLimit(supabase, user.id);
    if (blocked) return json({ error: 'limit' }, 200);

    if (body.action === 'detect') {
      const items = await detect(body.image);
      return json({ items });
    }
    return json({ products: catalog(String(body.label ?? ''), String(body.country ?? ''), String(body.currency ?? 'USD')) });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'failed';
    console.warn('[vision]', message);
    return json({ error: 'failed' }, 500);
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

async function detect(image: unknown) {
  const endpoint = Deno.env.get('FASHION_VISION_URL');
  if (!endpoint || typeof image !== 'string' || !image.startsWith('http')) return [];
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${Deno.env.get('FASHION_VISION_KEY') ?? ''}`,
    },
    body: JSON.stringify({ image }),
  });
  if (!response.ok) return [];
  const payload = await response.json();
  const items = Array.isArray(payload.items) ? payload.items : [];
  return items.filter((item: { confidence?: number }) => (item.confidence ?? 0) >= 0.45);
}

function catalog(label: string, country: string, currency: string) {
  const name = label.trim();
  if (!name) return [];
  const title = name.charAt(0).toUpperCase() + name.slice(1);
  const key = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'item';
  const recipes = [
    { suffix: 'exact', match_type: 'exact', condition: 'new', confidence: 0.94, scale: 1, brand: 'Arlo Studio', resale: false },
    { suffix: 'close', match_type: 'close', condition: 'new', confidence: 0.84, scale: 0.94, brand: 'Vela', resale: false },
    { suffix: 'similar', match_type: 'similar', condition: 'new', confidence: 0.72, scale: 0.82, brand: 'Maison Edit', resale: false },
    { suffix: 'dupe', match_type: 'dupe', condition: 'new', confidence: 0.61, scale: 0.34, brand: 'Hearth Supply', resale: false },
    { suffix: 'preowned', match_type: 'preowned', condition: 'preowned', confidence: 0.7, scale: 0.46, brand: 'Atelier Resale', resale: true },
  ];
  return recipes.map((recipe) => {
    const seeds = STORES.filter((store) => Boolean(store.resale) === recipe.resale);
    const stores = seeds
      .map((store) => ({
        name: store.name,
        price: Math.max(12, Math.round(store.price * recipe.scale)),
        url: `https://www.google.com/search?tbm=shop&q=${encodeURIComponent(`${title} ${store.name}`)}`,
        ships: store.ships,
        ships_to_user: country.length > 0 && store.ships.includes(country),
      }))
      .sort((a, b) => Number(b.ships_to_user) - Number(a.ships_to_user) || a.price - b.price);
    const local = stores.some((store) => store.ships_to_user);
    const visible = local ? stores : stores.filter((store) => store.ships.includes('INTL'));
    const chosen = visible.length ? visible : stores;
    return {
      product_id: `${key}-${recipe.suffix}`,
      title,
      brand: recipe.brand,
      price: chosen[0]?.price ?? 0,
      original_price: chosen[0]?.price ?? 0,
      currency,
      image_urls: [],
      match_type: recipe.match_type,
      condition: recipe.condition,
      confidence: recipe.confidence,
      stores: chosen,
      attributes: { color: 'grey', size_options: ['XS', 'S', 'M', 'L'], material: 'knit', on_sale: recipe.match_type === 'dupe' || recipe.match_type === 'preowned' },
    };
  });
}
