import type { FashionBox, FashionItem } from '@/lib/fashion-track';
import type { ColourId, MatchItem, MatchKind } from '@/lib/matches';
import { compareDecisions, decideMatch, parseQuery, type FashionAttributes, type QueryProfile } from './vision-rank.ts';

export const MIN_CONFIDENCE = 0.45;
export const FREE_SEARCH_LIMIT = 5;

export type MatchType = 'exact' | 'close' | 'similar' | 'dupe' | 'preowned';
export type ItemCondition = 'new' | 'preowned';

export type ClothingItem = {
  id: string;
  label: string;
  confidence: number;
  bbox?: FashionBox;
  image?: string;
  attributes?: FashionAttributes;
  embedding?: number[];
  part?: string;
};

export type ShopStore = {
  name: string;
  price: number;
  url: string;
  ships: string[];
  ships_to_user: boolean;
};

export type ShopProduct = {
  product_id: string;
  title: string;
  brand: string;
  price: number;
  original_price: number;
  currency: string;
  image_urls: string[];
  match_type: MatchType;
  condition: ItemCondition;
  confidence: number;
  stores: ShopStore[];
  attributes?: { color?: string; size_options?: string[]; material?: string; on_sale?: boolean; pattern?: string; sleeve?: string; neckline?: string; length?: string };
  visual_rank?: number;
  embedding?: number[];
};

export function limitReached(plan: string, usedToday: number) {
  if (plan !== 'Free') return false;
  return usedToday >= FREE_SEARCH_LIMIT;
}

export function keepDetections(items: FashionItem[], image?: string): ClothingItem[] {
  return items
    .filter((item) => item.confidence >= MIN_CONFIDENCE && item.category.trim().length > 0)
    .map((item) => ({
      id: item.id,
      label: item.category,
      confidence: item.confidence,
      bbox: item.box,
      image,
      attributes: copyAttributes(item.attributes),
      embedding: copyEmbedding(item.embedding),
    }));
}

function copyAttributes(value: FashionItem['attributes'] | undefined): FashionAttributes | undefined {
  if (!value) return undefined;
  return {
    color: value.color,
    pattern: value.pattern,
    material: value.material,
    sleeve: value.sleeve,
    neckline: value.neckline,
    length: value.length,
    style: value.style,
  };
}

function copyEmbedding(value: number[] | undefined) {
  if (!Array.isArray(value) || value.length < 8 || value.length > 64) return undefined;
  if (!value.every((item) => typeof item === 'number' && Number.isFinite(item))) return undefined;
  return value;
}

const COLOURS: Record<string, ColourId> = {
  white: 'white',
  brown: 'brown',
  grey: 'grey',
  gray: 'grey',
  red: 'red',
  blue: 'blue',
  pink: 'pink',
  green: 'green',
  beige: 'beige',
  black: 'black',
};

export function colourId(value: string | undefined): ColourId | undefined {
  if (!value) return undefined;
  return COLOURS[value.trim().toLowerCase()];
}

export function matchKind(type: MatchType): MatchKind {
  if (type === 'exact') return 'exact';
  if (type === 'close') return 'close';
  if (type === 'dupe') return 'dupe';
  return 'similar';
}

type StoreSeed = { name: string; ships: string[]; price: number; resale?: boolean };

const STORE_SEEDS: StoreSeed[] = [
  { name: 'Arlo Studio', ships: ['US', 'CA'], price: 148 },
  { name: 'Vela', ships: ['US', 'GB', 'INTL'], price: 164 },
  { name: 'North & Line', ships: ['GB', 'DE', 'FR'], price: 139 },
  { name: 'Maison Edit', ships: ['FR', 'INTL'], price: 112 },
  { name: 'Hearth Supply', ships: ['INTL'], price: 96 },
  { name: 'Atelier Resale', ships: ['US', 'GB', 'INTL'], price: 68, resale: true },
];

function slug(label: string) {
  const clean = label.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return clean || 'item';
}

function storeUrl(name: string, title: string) {
  const query = encodeURIComponent(`${title} ${name}`);
  return `https://www.google.com/search?tbm=shop&q=${query}`;
}

export function orderStores(stores: ShopStore[], country: string): ShopStore[] {
  const marked = stores.map((store) => ({
    ...store,
    ships_to_user: country.length > 0 && store.ships.includes(country),
  }));
  const local = marked.filter((store) => store.ships_to_user);
  const pool = local.length > 0 ? marked : marked.filter((store) => store.ships.includes('INTL'));
  const list = pool.length > 0 ? pool : marked;
  return [...list].sort((a, b) => Number(b.ships_to_user) - Number(a.ships_to_user) || a.price - b.price);
}

type Recipe = {
  suffix: string;
  match_type: MatchType;
  condition: ItemCondition;
  confidence: number;
  priceScale: number;
  brand: string;
  resaleOnly?: boolean;
};

const RECIPES: Recipe[] = [
  { suffix: 'exact', match_type: 'exact', condition: 'new', confidence: 0.94, priceScale: 1, brand: 'Arlo Studio' },
  { suffix: 'close', match_type: 'close', condition: 'new', confidence: 0.84, priceScale: 0.94, brand: 'Vela' },
  { suffix: 'similar', match_type: 'similar', condition: 'new', confidence: 0.72, priceScale: 0.82, brand: 'Maison Edit' },
  { suffix: 'dupe', match_type: 'dupe', condition: 'new', confidence: 0.61, priceScale: 0.34, brand: 'Hearth Supply' },
  { suffix: 'preowned', match_type: 'preowned', condition: 'preowned', confidence: 0.7, priceScale: 0.46, brand: 'Atelier Resale', resaleOnly: true },
];

/** Live rows win. The sample catalog is used only when the provider returned nothing. */
export function chooseProducts(live: ShopProduct[], catalog: ShopProduct[]): { source: 'live' | 'catalog'; products: ShopProduct[] } {
  if (live.length > 0) return { source: 'live', products: live };
  return { source: 'catalog', products: catalog };
}

export function searchCatalog(label: string, country: string, currency: string): ShopProduct[] {
  const name = label.trim();
  if (!name) return [];
  const title = name.charAt(0).toUpperCase() + name.slice(1);
  const key = slug(name);
  return RECIPES.map((recipe, index) => {
    const seeds = recipe.resaleOnly ? STORE_SEEDS.filter((store) => store.resale) : STORE_SEEDS.filter((store) => !store.resale);
    const stores = orderStores(
      seeds.map((store) => ({
        name: store.name,
        price: Math.max(12, Math.round(store.price * recipe.priceScale)),
        url: storeUrl(store.name, title),
        ships: store.ships,
        ships_to_user: false,
      })),
      country,
    );
    const price = stores[0]?.price ?? Math.round(96 * recipe.priceScale);
    const onSale = recipe.match_type === 'dupe' || recipe.match_type === 'preowned';
    return {
      product_id: `${key}-${recipe.suffix}`,
      title,
      brand: recipe.brand,
      price,
      original_price: onSale ? Math.round(price / recipe.priceScale) : price,
      currency: currency || 'USD',
      image_urls: [],
      match_type: recipe.match_type,
      condition: recipe.condition,
      confidence: recipe.confidence,
      stores,
      attributes: {
        color: index % 2 === 0 ? 'grey' : 'black',
        size_options: ['XS', 'S', 'M', 'L'],
        material: 'knit',
        on_sale: onSale,
      },
    };
  });
}

const RESALE = ['ebay', 'poshmark', 'depop', 'vinted', 'vestiaire', 'thredup', 'grailed', 'therealreal', 'mercari', 'rebag'];

export type VisualOffer = {
  title?: string;
  seller?: string;
  price?: number;
  currency?: string;
  url?: string;
  image?: string;
  domain?: string;
  embedding?: number[];
  attributes?: FashionAttributes;
};

export type SearchHints = {
  attributes?: FashionAttributes;
  embedding?: number[];
  part?: string;
  brand?: string;
};

function isResaleName(seller: string, domain: string, url: string) {
  const haystack = `${seller} ${domain} ${url}`.toLowerCase();
  return RESALE.some((name) => haystack.includes(name));
}

/** Turn provider offers into shoppable products. Priced offers with a title and http URL are kept. */
export function normalizeVisualHits(
  offers: VisualOffer[],
  label: string,
  country: string,
  currency: string,
  local: boolean,
  hints?: SearchHints,
): ShopProduct[] {
  const clean = offers.filter(
    (offer): offer is VisualOffer & { title: string; seller: string; price: number; url: string } =>
      typeof offer.title === 'string' &&
      offer.title.trim().length > 0 &&
      typeof offer.seller === 'string' &&
      offer.seller.trim().length > 0 &&
      typeof offer.price === 'number' &&
      offer.price > 0 &&
      typeof offer.url === 'string' &&
      offer.url.startsWith('http'),
  );
  const prices = clean.map((offer) => offer.price).sort((a, b) => a - b);
  const median = prices[Math.floor(prices.length / 2)] ?? 0;
  const query = queryFrom(label, hints);
  const groups = new Map<string, { offers: typeof clean; visualRank: number }>();
  clean.forEach((offer, index) => {
    const key = slug(offer.title);
    const current = groups.get(key);
    if (!current) {
      groups.set(key, { offers: [offer], visualRank: index });
      return;
    }
    current.offers.push(offer);
    current.visualRank = Math.min(current.visualRank, index);
  });
  const products: (ShopProduct & { score: number })[] = [];
  let index = 0;
  for (const [key, group] of groups) {
    const built = productFromOffers(key, group.offers, group.visualRank, index, query, median, country, currency, local);
    if (built) products.push(built);
    index += 1;
  }
  products.sort((left, right) => compareDecisions(left, right));
  return products.map(({ score: _score, ...product }) => product);
}

function queryFrom(label: string, hints?: SearchHints) {
  return parseQuery(label, {
    ...hints?.attributes,
    part: hints?.part,
    brand: hints?.brand,
    embedding: hints?.embedding,
  });
}

function productFromOffers(
  key: string,
  group: (VisualOffer & { title: string; seller: string; price: number; url: string })[],
  visualRank: number,
  index: number,
  query: QueryProfile,
  median: number,
  country: string,
  currency: string,
  local: boolean,
): (ShopProduct & { score: number }) | null {
  const first = group[0];
  const resale = group.some((offer) => isResaleName(offer.seller, offer.domain ?? '', offer.url));
  const decision = decideMatch(
    query,
    {
      title: first.title,
      brand: first.seller,
      price: Math.min(...group.map((offer) => offer.price)),
      resale,
      shipsToUser: Boolean(local && country),
      visualRank,
      embedding: first.embedding,
      attributes: first.attributes,
    },
    median,
  );
  if (!decision) return null;
  const cheap = decision.match_type === 'dupe' || decision.match_type === 'preowned';
  const stores = orderStores(
    group.map((offer) => ({
      name: offer.seller.trim(),
      price: offer.price,
      url: offer.url,
      ships: local && country ? [country] : ['INTL'],
      ships_to_user: false,
    })),
    local ? country : '',
  );
  const images = group.map((offer) => offer.image).filter((image): image is string => typeof image === 'string' && image.startsWith('http'));
  return {
    product_id: `vis-${key}-${index}`,
    title: first.title.trim(),
    brand: first.seller.trim(),
    price: stores[0]?.price ?? first.price,
    original_price: Math.max(...group.map((offer) => offer.price)),
    currency: first.currency || currency || 'USD',
    image_urls: images,
    match_type: decision.match_type,
    condition: decision.match_type === 'preowned' || resale ? 'preowned' : 'new',
    confidence: decision.confidence,
    stores,
    attributes: {
      color: decision.color || undefined,
      on_sale: cheap,
    },
    visual_rank: visualRank,
    score: decision.score,
  };
}

/** Re-rank provider products with the photo's category, color, and embedding. Unrelated rows are dropped. */
export function applyMatchDecisions(
  products: ShopProduct[],
  label: string,
  hints?: SearchHints,
): ShopProduct[] {
  const query = queryFrom(label, hints);
  const prices = products.map((product) => product.price).filter((price) => price > 0).sort((a, b) => a - b);
  const median = prices[Math.floor(prices.length / 2)] ?? 0;
  const ranked = products.flatMap((product, index) => {
    const decision = decideMatch(
      query,
      {
        title: product.title,
        brand: product.brand,
        price: product.price,
        resale: product.condition === 'preowned' || product.match_type === 'preowned',
        shipsToUser: product.stores.some((store) => store.ships_to_user),
        visualRank: typeof product.visual_rank === 'number' ? product.visual_rank : index,
        embedding: product.embedding,
        attributes: product.attributes,
      },
      median,
    );
    if (!decision) return [];
    return [
      {
        ...product,
        match_type: decision.match_type,
        confidence: decision.confidence,
        condition: (decision.match_type === 'preowned' || product.condition === 'preowned' ? 'preowned' : 'new') as ItemCondition,
        attributes: {
          ...product.attributes,
          color: product.attributes?.color || decision.color || undefined,
        },
        score: decision.score,
      },
    ];
  });
  ranked.sort((left, right) => compareDecisions(left, right));
  return ranked.map(({ score: _score, ...product }) => product);
}

export function coerceProducts(value: unknown): ShopProduct[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== 'object') return [];
    const row = item as Partial<ShopProduct>;
    if (typeof row.product_id !== 'string' || typeof row.title !== 'string' || !row.title.trim()) return [];
    const stores = Array.isArray(row.stores)
      ? row.stores.flatMap((store) => {
          if (!store || typeof store.name !== 'string' || typeof store.price !== 'number' || typeof store.url !== 'string') return [];
          if (!store.url.startsWith('http') || store.price <= 0) return [];
          return [{ name: store.name, price: store.price, url: store.url, ships: store.ships ?? [], ships_to_user: Boolean(store.ships_to_user) }];
        })
      : [];
    if (!stores.length) return [];
    const match_type: MatchType =
      row.match_type === 'exact' || row.match_type === 'close' || row.match_type === 'similar' || row.match_type === 'dupe' || row.match_type === 'preowned'
        ? row.match_type
        : 'similar';
    return [
      {
        product_id: row.product_id,
        title: row.title.trim(),
        brand: typeof row.brand === 'string' ? row.brand : stores[0].name,
        price: typeof row.price === 'number' && row.price > 0 ? row.price : stores[0].price,
        original_price: typeof row.original_price === 'number' && row.original_price > 0 ? row.original_price : stores[0].price,
        currency: typeof row.currency === 'string' && row.currency ? row.currency : 'USD',
        image_urls: Array.isArray(row.image_urls) ? row.image_urls.filter((url): url is string => typeof url === 'string' && url.startsWith('http')) : [],
        match_type,
        condition: row.condition === 'preowned' || match_type === 'preowned' ? 'preowned' : 'new',
        confidence: typeof row.confidence === 'number' ? row.confidence : 0,
        stores,
        attributes: row.attributes,
        visual_rank: typeof row.visual_rank === 'number' ? row.visual_rank : undefined,
        embedding: copyEmbedding(row.embedding),
      },
    ];
  });
}

export function toMatchItem(product: ShopProduct, rank: number): MatchItem {
  return {
    id: product.product_id,
    kind: matchKind(product.match_type),
    store: product.brand || product.stores[0]?.name || '',
    name: product.title,
    price: product.price,
    stores: product.stores.length,
    size: product.attributes?.size_options?.[0],
    colour: colourId(product.attributes?.color),
    onSale: Boolean(product.attributes?.on_sale),
    preOwned: product.condition === 'preowned' || product.match_type === 'preowned',
    rank,
    imageUrl: product.image_urls.find((url) => url.startsWith('http')),
    currency: product.currency,
  };
}
