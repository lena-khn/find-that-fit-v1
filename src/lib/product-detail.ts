import { MATCHES, type MatchItem, type MatchKind } from '@/lib/matches';
import { getMatchItems, getShopProduct } from '@/lib/pipeline-session';
import { matchKind } from '@/lib/pipeline';

export type ProductOffer = {
  store: string;
  price: number;
  lowest: boolean;
  url?: string;
};

export type ProductDetail = {
  id: string;
  kind: MatchKind;
  store: string;
  name: string;
  price: number;
  compareAt: number;
  confidence: string;
  preOwned: boolean;
  available: boolean;
  offers: ProductOffer[];
  similar: MatchItem[];
  images?: string[];
  currency?: string;
};

function getRelated(id: string) {
  const live = getMatchItems().filter((item) => item.id !== id);
  if (!live.length) return [] as MatchItem[];
  return [
    ...live.filter((item) => item.kind === 'close' || item.kind === 'similar'),
    ...live.filter((item) => item.kind !== 'close' && item.kind !== 'similar'),
  ].slice(0, 6);
}

const CONFIDENCE: Record<MatchKind, string> = {
  exact: 'High confidence · same design, fabric and colour',
  close: 'Close match · similar design, fabric and colour',
  similar: 'Similar style · cut or fabric may differ',
  dupe: 'Lookalike · fabric and finish differ',
};

const EXTRA_STORES = [
  'Maison Arlo',
  'Northe Market',
  'Zara',
  'Arlo Studio',
  'Line & Co',
  'Maison Edit',
  'Vela',
  'Atelier North',
  'Cove & Kin',
  'Hearth Supply',
  'Field & Form',
];

export function productDetail(id: string | undefined): ProductDetail {
  const live = getShopProduct(id);
  if (live) {
    const offers = live.stores.map((store) => ({ store: store.name, price: store.price, lowest: false, url: store.url }));
    if (offers[0]) offers[0].lowest = true;
    const kind = matchKind(live.match_type);
    const related = getRelated(live.product_id);
    return {
      id: live.product_id,
      kind,
      store: live.brand || offers[0]?.store || '',
      name: live.title,
      price: live.price,
      compareAt: live.original_price > live.price ? live.original_price : offers[offers.length - 1]?.price ?? live.price,
      confidence: CONFIDENCE[kind],
      preOwned: live.condition === 'preowned',
      available: live.match_type !== 'dupe',
      offers,
      similar: related,
      images: live.image_urls.filter((url) => url.startsWith('http')).slice(0, 3),
      currency: live.currency,
    };
  }
  const item = MATCHES.find((match) => match.id === id) ?? MATCHES[0];
  const stores = [item.store, ...EXTRA_STORES.filter((store) => store !== item.store)];
  const offers = stores
    .map((store, index) => ({
      store,
      price: Math.round(item.price + index * 7),
      lowest: false,
    }))
    .sort((a, b) => a.price - b.price);
  const lowestPrice = offers[0]?.price;
  let flagged = false;
  for (const offer of offers) {
    if (!flagged && offer.price === lowestPrice) {
      offer.lowest = true;
      flagged = true;
    }
  }

  const related = MATCHES.filter((match) => match.id !== item.id);
  const similar = [
    ...related.filter((match) => match.kind === 'close' || match.kind === 'similar'),
    ...related.filter((match) => match.kind !== 'close' && match.kind !== 'similar'),
  ].slice(0, 6);

  const highest = offers.reduce((max, offer) => Math.max(max, offer.price), item.price);

  return {
    id: item.id,
    kind: item.kind,
    store: item.store,
    name: item.name,
    price: item.price,
    compareAt: highest,
    confidence: CONFIDENCE[item.kind],
    preOwned: Boolean(item.preOwned),
    available: item.kind !== 'dupe',
    offers,
    similar,
  };
}
