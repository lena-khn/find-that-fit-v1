export type MatchKind = 'exact' | 'close' | 'similar' | 'dupe';
export type MatchTab = 'all' | 'exact' | 'similar' | 'dupe' | 'preowned';
export type SortId = 'best' | 'low' | 'high' | 'newest';
export type PriceChip = 'any' | 'under50' | 'mid' | 'custom';
export type Condition = 'new' | 'preOwned';
export type ColourId = 'white' | 'brown' | 'grey' | 'red' | 'blue' | 'pink' | 'green' | 'beige' | 'black';

export type MatchFilterState = {
  kinds: MatchKind[];
  priceChip: PriceChip;
  minPrice: number;
  maxPrice: number;
  conditions: Condition[];
  sizes: string[];
  colours: ColourId[];
  sustainable: boolean;
  onSale: boolean;
};

export type MatchItem = {
  id: string;
  kind: MatchKind;
  store: string;
  name: string;
  price: number;
  stores?: number;
  size?: string;
  colour?: ColourId;
  sustainable?: boolean;
  onSale?: boolean;
  preOwned?: boolean;
  saved?: boolean;
  rank: number;
  imageUrl?: string;
  currency?: string;
};

export const MATCH_TABS: { id: MatchTab; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'exact', label: 'Exact' },
  { id: 'similar', label: 'Similar' },
  { id: 'dupe', label: 'Dupes' },
  { id: 'preowned', label: 'Pre-owned' },
];

export const PRICE_FLOOR = 0;
export const PRICE_CEIL = 200;

export const MATCH_KIND_OPTIONS: { id: MatchKind; label: string }[] = [
  { id: 'exact', label: 'Exact' },
  { id: 'close', label: 'Close' },
  { id: 'similar', label: 'Similar' },
  { id: 'dupe', label: 'Dupe' },
];

export const SORT_OPTIONS: { id: SortId; title: string; subtitle?: string; chip: string }[] = [
  { id: 'best', title: 'Best match', subtitle: 'Confidence first, then price', chip: 'Best Match' },
  { id: 'low', title: 'Price: low to high', chip: 'Low to high' },
  { id: 'high', title: 'Price: high to low', chip: 'High to low' },
  { id: 'newest', title: 'Newest listings', chip: 'Newest' },
];

export const SIZE_OPTIONS = ['XS', 'S', 'M', 'L', 'XL', 'XXL'] as const;

export const COLOUR_OPTIONS: { id: ColourId; swatch: string }[] = [
  { id: 'white', swatch: '#FFFFFF' },
  { id: 'brown', swatch: '#5C3317' },
  { id: 'grey', swatch: '#9A9A9A' },
  { id: 'red', swatch: '#8E2F2F' },
  { id: 'blue', swatch: '#8EC5EA' },
  { id: 'pink', swatch: '#F3B7C8' },
  { id: 'green', swatch: '#6E8B4E' },
  { id: 'beige', swatch: '#D9C7A6' },
  { id: 'black', swatch: '#1A1A1A' },
];

export const DEFAULT_FILTERS: MatchFilterState = {
  kinds: ['exact', 'close', 'similar', 'dupe'],
  priceChip: 'any',
  minPrice: 50,
  maxPrice: 180,
  conditions: ['new', 'preOwned'],
  sizes: [],
  colours: [],
  sustainable: false,
  onSale: false,
};

export const MATCHES: MatchItem[] = [
  { id: 'exact-1', kind: 'exact', store: 'Marison Arlo', name: 'Ribbed Mock-Neck Sweater', price: 148, stores: 3, size: 'M', colour: 'grey', sustainable: true, rank: 0 },
  { id: 'exact-2', kind: 'exact', store: 'Maisen Arlo', name: 'Ribbed Mock-Neck Sweater', price: 171, stores: 3, size: 'L', colour: 'black', rank: 1 },
  { id: 'exact-3', kind: 'exact', store: 'Vela', name: 'Ribbed Mock-Neck Sweater', price: 164, stores: 2, size: 'S', colour: 'brown', onSale: true, rank: 2 },
  { id: 'exact-4', kind: 'exact', store: 'Marison Arlo', name: 'Ribbed Mock-Neck Sweater, like new', price: 78, size: 'M', colour: 'beige', preOwned: true, onSale: true, rank: 3 },
  { id: 'close-1', kind: 'close', store: 'Marison Arlo', name: 'Ribbed Sweater, tall fit', price: 155, stores: 4, size: 'L', colour: 'grey', sustainable: true, rank: 4 },
  { id: 'close-2', kind: 'close', store: 'Marison Arlo', name: 'Ribbed Mock-Neck Sweater, shorter sleeves', price: 160, stores: 2, size: 'XL', colour: 'green', rank: 5 },
  { id: 'close-3', kind: 'close', store: 'Arlo Studio', name: 'Ribbed Mock-Neck Sweater', price: 139, stores: 2, size: 'M', colour: 'red', onSale: true, rank: 6 },
  { id: 'close-4', kind: 'close', store: 'North & Line', name: 'Ribbed Sweater, relaxed', price: 149, stores: 3, size: 'S', colour: 'blue', sustainable: true, rank: 7 },
  { id: 'similar-1', kind: 'similar', store: 'Arlo Studio', name: 'Mock-Neck Knit', price: 96, stores: 2, size: 'XS', colour: 'pink', onSale: true, rank: 8 },
  { id: 'similar-2', kind: 'similar', store: 'Maison Edit', name: 'Ribbed Pullover', price: 88, stores: 3, size: 'M', colour: 'white', sustainable: true, onSale: true, rank: 9 },
  { id: 'similar-3', kind: 'similar', store: 'Vela', name: 'Soft Mock Neck', price: 110, stores: 2, size: 'L', colour: 'beige', rank: 10 },
  { id: 'similar-4', kind: 'similar', store: 'Line & Co', name: 'Ribbed Top', price: 79, stores: 4, size: 'S', colour: 'black', onSale: true, rank: 11 },
  { id: 'dupe-1', kind: 'dupe', store: 'Marison Arlo', name: 'Ribbed Mock-Neck Sweater', price: 38.55, stores: 3, size: 'M', colour: 'grey', onSale: true, rank: 12 },
  { id: 'dupe-2', kind: 'dupe', store: 'Marison Arlo', name: 'Ribbed Sweater, tall fit', price: 54, stores: 4, size: 'XL', colour: 'brown', sustainable: true, onSale: true, rank: 13 },
  { id: 'dupe-3', kind: 'dupe', store: 'Marison Arlo', name: 'Ribbed Mock-Neck Sweater', price: 33, stores: 2, size: 'XS', colour: 'blue', onSale: true, rank: 14 },
  { id: 'dupe-4', kind: 'dupe', store: 'Marison Arlo', name: 'Ribbed Mock-Neck Sweater', price: 41, size: 'M', colour: 'green', preOwned: true, onSale: true, rank: 15 },
];

export const SECTIONS: { kind: MatchKind; title: string }[] = [
  { kind: 'exact', title: 'Exact Matches' },
  { kind: 'close', title: 'Close Matches' },
  { kind: 'similar', title: 'Similar Matches' },
  { kind: 'dupe', title: 'Dupes' },
];

export function isResale(item: MatchItem) {
  return item.kind === 'dupe' || Boolean(item.preOwned);
}

export function inTab(item: MatchItem, tab: MatchTab) {
  if (tab === 'all') return true;
  if (tab === 'exact') return item.kind === 'exact';
  if (tab === 'similar') return (item.kind === 'similar' || item.kind === 'close') && !item.preOwned;
  if (tab === 'preowned') return Boolean(item.preOwned);
  return item.kind === 'dupe';
}

export function chipForRange(minPrice: number, maxPrice: number): PriceChip {
  const min = Math.round(minPrice);
  const max = Math.round(maxPrice);
  if (min <= PRICE_FLOOR && max >= PRICE_CEIL) return 'any';
  if (min <= PRICE_FLOOR && max === 50) return 'under50';
  if (min === 50 && max === 150) return 'mid';
  return 'custom';
}

export function rangeForChip(chip: PriceChip) {
  if (chip === 'any') return { minPrice: PRICE_FLOOR, maxPrice: PRICE_CEIL };
  if (chip === 'under50') return { minPrice: PRICE_FLOOR, maxPrice: 50 };
  if (chip === 'mid') return { minPrice: 50, maxPrice: 150 };
  return null;
}

export function filterCount(filters: MatchFilterState) {
  let count = 0;
  if (filters.kinds.length !== MATCH_KIND_OPTIONS.length) count += Math.max(filters.kinds.length, 1);
  if (filters.priceChip !== 'any') count += 1;
  const bothConditions = filters.conditions.includes('new') && filters.conditions.includes('preOwned');
  if (!bothConditions) count += 1;
  count += filters.sizes.length;
  count += filters.colours.length;
  if (filters.sustainable) count += 1;
  if (filters.onSale) count += 1;
  return count;
}

export function itemMatches(item: MatchItem, filters: MatchFilterState) {
  if (!filters.kinds.includes(item.kind)) return false;
  if (filters.priceChip !== 'any' && (item.price < filters.minPrice || item.price > filters.maxPrice)) return false;
  const isNew = !item.preOwned;
  const wantNew = filters.conditions.includes('new');
  const wantUsed = filters.conditions.includes('preOwned');
  if (!wantNew && !wantUsed) return false;
  if (!(wantNew && wantUsed) && (wantNew ? !isNew : isNew)) return false;
  if (filters.sizes.length > 0 && !filters.sizes.includes(item.size ?? '')) return false;
  if (filters.colours.length > 0 && !filters.colours.includes(item.colour ?? 'grey')) return false;
  if (filters.sustainable && !item.sustainable) return false;
  if (filters.onSale && !item.onSale) return false;
  return true;
}

export function sortMatches(items: MatchItem[], sort: SortId) {
  const next = [...items];
  if (sort === 'low') next.sort((a, b) => a.price - b.price || a.rank - b.rank);
  else if (sort === 'high') next.sort((a, b) => b.price - a.price || a.rank - b.rank);
  else if (sort === 'newest') next.sort((a, b) => b.rank - a.rank);
  else next.sort((a, b) => a.rank - b.rank);
  return next;
}

export function formatPrice(price: number) {
  return Number.isInteger(price) ? `$${price}` : `$${price.toFixed(2)}`;
}

export function formatMoney(price: number, currency: string) {
  const code = currency.trim().toUpperCase();
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency: code, maximumFractionDigits: 2 }).format(price);
  } catch {
    return formatPrice(price);
  }
}

export function priceLine(item: MatchItem) {
  if (item.currency) return formatMoney(item.price, item.currency);
  return formatPrice(item.price);
}
