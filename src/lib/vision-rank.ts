export type FashionAttributes = {
  color?: string;
  pattern?: string;
  material?: string;
  sleeve?: string;
  neckline?: string;
  length?: string;
  style?: string[];
};

export type MatchRelation = 'exact' | 'close' | 'similar' | 'dupe' | 'preowned';

export type QueryProfile = {
  category: string;
  color: string;
  pattern: string;
  material: string;
  sleeve: string;
  neckline: string;
  length: string;
  style: string[];
  part: string;
  brand: string;
  embedding: number[];
};

export type CandidateProfile = {
  title: string;
  brand?: string;
  price?: number;
  resale?: boolean;
  shipsToUser?: boolean;
  visualRank: number;
  embedding?: number[];
  attributes?: FashionAttributes;
};

export type MatchDecision = {
  match_type: MatchRelation;
  confidence: number;
  score: number;
  color: string;
};

export type RetrievalCase = {
  ranked: string[];
  relevant: string[];
  exactTrue: string[];
  exactPredicted: string[];
};

const CATEGORY_OF: Record<string, string> = {
  top: 'top',
  shirt: 'top',
  blouse: 'top',
  tshirt: 'top',
  tee: 'top',
  sweater: 'top',
  knitwear: 'top',
  hoodie: 'top',
  jumper: 'top',
  cardigan: 'top',
  pullover: 'top',
  sweatshirt: 'top',
  skirt: 'bottom',
  pants: 'bottom',
  jeans: 'bottom',
  shorts: 'bottom',
  trousers: 'bottom',
  slacks: 'bottom',
  leggings: 'bottom',
  denim: 'bottom',
  dress: 'dress',
  gown: 'dress',
  jacket: 'outerwear',
  coat: 'outerwear',
  outerwear: 'outerwear',
  blazer: 'outerwear',
  parka: 'outerwear',
  trench: 'outerwear',
  sneakers: 'shoes',
  sneaker: 'shoes',
  boots: 'shoes',
  boot: 'shoes',
  heels: 'shoes',
  heel: 'shoes',
  pumps: 'shoes',
  sandals: 'shoes',
  sandal: 'shoes',
  shoes: 'shoes',
  shoe: 'shoes',
  trainers: 'shoes',
  trainer: 'shoes',
  bag: 'bag',
  handbag: 'bag',
  purse: 'bag',
  tote: 'bag',
  necklace: 'accessory',
  earrings: 'accessory',
  earring: 'accessory',
  ring: 'accessory',
  bracelet: 'accessory',
  watch: 'accessory',
  belt: 'accessory',
  hat: 'accessory',
  sunglasses: 'accessory',
  scarf: 'accessory',
};

const CATEGORY_WORDS: Record<string, string[]> = {
  top: ['t-shirt', 'tshirt', 'tee', 'shirt', 'blouse', 'sweater', 'hoodie', 'jumper', 'cardigan', 'pullover', 'sweatshirt', 'knit', 'top'],
  bottom: ['trousers', 'leggings', 'shorts', 'jeans', 'denim', 'pants', 'skirt'],
  dress: ['dress', 'gown'],
  outerwear: ['outerwear', 'jacket', 'blazer', 'parka', 'trench', 'coat'],
  shoes: ['sneakers', 'sneaker', 'trainers', 'trainer', 'sandals', 'sandal', 'boots', 'boot', 'heels', 'heel', 'pumps', 'shoes', 'shoe'],
  bag: ['handbag', 'purse', 'tote', 'bag'],
  accessory: ['necklace', 'earrings', 'earring', 'bracelet', 'sunglasses', 'scarf', 'watch', 'belt', 'ring', 'hat'],
};

const COLOR_GROUP: Record<string, string> = {
  grey: 'grey',
  gray: 'grey',
  charcoal: 'black',
  black: 'black',
  white: 'white',
  ivory: 'white',
  cream: 'beige',
  beige: 'beige',
  tan: 'beige',
  camel: 'brown',
  brown: 'brown',
  burgundy: 'red',
  red: 'red',
  navy: 'blue',
  blue: 'blue',
  pink: 'pink',
  green: 'green',
  orange: 'orange',
  yellow: 'yellow',
  purple: 'purple',
};

const PART_WORDS = new Set(['whole', 'neckline', 'sleeve', 'sleeves', 'bodice', 'waist', 'hem', 'border', 'collar', 'pattern', 'region']);

const NON_FASHION = ['sofa', 'chair', 'table', 'pizza', 'dog', 'cat', 'phone', 'laptop', 'pillow', 'lamp', 'food', 'brick', 'stairs', 'screen'];

const TIER: Record<MatchRelation, number> = { exact: 0, close: 1, similar: 2, dupe: 3, preowned: 4 };

const EXACT_COSINE = 0.92;
const CLOSE_COSINE = 0.84;

export function cosine(left: number[], right: number[]) {
  if (!left.length || left.length !== right.length) return 0;
  let dot = 0;
  let leftNorm = 0;
  let rightNorm = 0;
  for (let index = 0; index < left.length; index += 1) {
    dot += left[index] * right[index];
    leftNorm += left[index] * left[index];
    rightNorm += right[index] * right[index];
  }
  if (leftNorm <= 0 || rightNorm <= 0) return 0;
  return dot / Math.sqrt(leftNorm * rightNorm);
}

export function parseQuery(
  label: string,
  extra?: FashionAttributes & { part?: string; brand?: string; embedding?: number[] },
): QueryProfile {
  const tokens = tokenize(label).filter((token) => !PART_WORDS.has(token));
  const category = categoryFromTokens(tokens);
  const fromLabel = readCues(tokens.join(' '));
  const style = cleanStyle(extra?.style);
  return {
    category,
    color: normalizeColor(extra?.color) || fromLabel.color,
    pattern: normalizePattern(extra?.pattern) || fromLabel.pattern,
    material: normalizeToken(extra?.material) || fromLabel.material,
    sleeve: normalizeSleeve(extra?.sleeve) || fromLabel.sleeve,
    neckline: normalizeNeckline(extra?.neckline) || fromLabel.neckline,
    length: normalizeLength(extra?.length) || fromLabel.length,
    style,
    part: normalizePart(extra?.part) || partFromLabel(label),
    brand: (extra?.brand || '').trim().toLowerCase(),
    embedding: cleanEmbedding(extra?.embedding),
  };
}

/** Exact needs the same category, no conflicting color or structure, and strong visual or title evidence. */
export function decideMatch(query: QueryProfile, candidate: CandidateProfile, medianPrice: number): MatchDecision | null {
  const title = candidate.title.toLowerCase();
  const cues = mergeCues(title, candidate.attributes);
  const category = categoryAgreement(query.category, title, cues.category);
  const color = agreement(query.color, cues.color, sameColor);
  const pattern = agreement(query.pattern, cues.pattern, samePattern);
  const structure = structureAgreement(query, cues);
  const visual = visualScore(query.embedding, candidate.embedding, candidate.visualRank);
  const brandMatch = Boolean(query.brand) && title.includes(query.brand);
  const partHit = partMentioned(query.part, title);
  const score =
    visual +
    (candidate.shipsToUser ? 0.04 : 0) +
    (color === 'match' ? 0.02 : 0) +
    (brandMatch ? 0.03 : 0) +
    (partHit ? 0.03 : 0);

  if (category === 'conflict') return null;

  const resale = Boolean(candidate.resale);
  const textExact = exactFromText(query, title, candidate.visualRank, category, color, pattern, structure);
  const vectorExact = exactFromEmbedding(query, candidate.embedding, visual, category, color, pattern, structure);
  const exact = (textExact || vectorExact) && !resale;

  if (resale && (category === 'match' || candidate.visualRank <= 1)) {
    return { match_type: 'preowned', confidence: round(0.62 + Math.min(visual, 1) * 0.12), score, color: cues.color };
  }
  if (exact) {
    return { match_type: 'exact', confidence: round(Math.min(0.98, 0.91 + Math.max(0, visual - 0.9) * 0.4)), score: score + 0.05, color: cues.color };
  }

  const cheap = medianPrice > 0 && typeof candidate.price === 'number' && candidate.price < medianPrice * 0.55;
  const lookalike = /\b(lookalike|look-alike|dupe|dupes|inspired|replica)\b/.test(title);
  const brandDiffers = Boolean(query.brand) && !brandMatch;
  if ((lookalike || (cheap && (brandDiffers || !query.brand))) && category === 'match' && visual >= 0.6 && color !== 'mismatch') {
    return { match_type: 'dupe', confidence: 0.6, score, color: cues.color };
  }
  if (category === 'match' && visual >= 0.78 && color !== 'mismatch' && pattern !== 'mismatch' && structure !== 'mismatch') {
    return { match_type: 'close', confidence: 0.82, score, color: cues.color };
  }
  if (category === 'match' && visual >= 0.6) {
    return { match_type: 'similar', confidence: 0.68, score, color: cues.color };
  }
  if (category === 'unknown' && candidate.visualRank === 0) {
    return { match_type: 'similar', confidence: 0.58, score, color: cues.color };
  }
  return null;
}

export function compareDecisions(
  left: { match_type: MatchRelation; score: number; price?: number },
  right: { match_type: MatchRelation; score: number; price?: number },
) {
  return TIER[left.match_type] - TIER[right.match_type] || right.score - left.score || (left.price ?? 0) - (right.price ?? 0);
}

export function retrievalScore(cases: RetrievalCase[]) {
  let top1 = 0;
  let top5 = 0;
  let exactTp = 0;
  let exactFp = 0;
  for (const row of cases) {
    const relevant = new Set(row.relevant);
    if (row.ranked[0] && relevant.has(row.ranked[0])) top1 += 1;
    if (row.ranked.slice(0, 5).some((id) => relevant.has(id))) top5 += 1;
    const truth = new Set(row.exactTrue);
    for (const id of row.exactPredicted) {
      if (truth.has(id)) exactTp += 1;
      else exactFp += 1;
    }
  }
  const total = Math.max(1, cases.length);
  return {
    top1: top1 / total,
    top5: top5 / total,
    exactPrecision: exactTp / Math.max(1, exactTp + exactFp),
  };
}

function exactFromText(
  query: QueryProfile,
  title: string,
  visualRank: number,
  category: CategoryAgreement,
  color: Agreement,
  pattern: Agreement,
  structure: Agreement,
) {
  if (visualRank !== 0 || category !== 'match') return false;
  if (color === 'mismatch' || pattern === 'mismatch' || structure === 'mismatch') return false;
  if (!titleHasCategory(query.category, title)) return false;
  if (query.color) return color === 'match';
  return supportCount(query, title) >= 2;
}

function exactFromEmbedding(
  query: QueryProfile,
  embedding: number[] | undefined,
  visual: number,
  category: CategoryAgreement,
  color: Agreement,
  pattern: Agreement,
  structure: Agreement,
) {
  if (!query.embedding.length || !embedding || embedding.length !== query.embedding.length) return false;
  if (category !== 'match' || visual < EXACT_COSINE) return false;
  if (color === 'mismatch' || pattern === 'mismatch' || structure === 'mismatch') return false;
  if (query.color && color !== 'match') return false;
  return true;
}

function visualScore(queryEmbedding: number[], candidateEmbedding: number[] | undefined, rank: number) {
  if (queryEmbedding.length && candidateEmbedding && candidateEmbedding.length === queryEmbedding.length) {
    return Math.max(0, cosine(queryEmbedding, candidateEmbedding));
  }
  if (rank <= 0) return 0.86;
  if (rank === 1) return 0.74;
  if (rank === 2) return 0.64;
  return 0.42;
}

type Agreement = 'match' | 'mismatch' | 'unknown';
type CategoryAgreement = Agreement | 'conflict';

type Cues = {
  category: string;
  color: string;
  pattern: string;
  material: string;
  sleeve: string;
  neckline: string;
  length: string;
};

function categoryAgreement(expected: string, title: string, hinted: string): CategoryAgreement {
  if (!expected) return 'unknown';
  const found = hinted || categoryInTitle(title);
  if (!found && NON_FASHION.some((word) => hasWord(title, word))) return 'conflict';
  if (!found) return 'unknown';
  return found === expected ? 'match' : 'conflict';
}

function categoryInTitle(title: string) {
  for (const [family, words] of Object.entries(CATEGORY_WORDS)) {
    if (words.some((word) => hasWord(title, word))) return family;
  }
  return '';
}

function titleHasCategory(category: string, title: string) {
  const words = CATEGORY_WORDS[category] || [];
  return words.some((word) => hasWord(title, word));
}

function agreement(expected: string, actual: string, same: (left: string, right: string) => boolean): Agreement {
  if (!expected || !actual) return 'unknown';
  return same(expected, actual) ? 'match' : 'mismatch';
}

function sameColor(left: string, right: string) {
  return (COLOR_GROUP[left] || left) === (COLOR_GROUP[right] || right);
}

function samePattern(left: string, right: string) {
  if (left === right) return true;
  const detailed = ['floral', 'plaid', 'striped', 'graphic'];
  if (left === 'patterned' && detailed.includes(right)) return true;
  if (right === 'patterned' && detailed.includes(left)) return true;
  return false;
}

function structureAgreement(query: QueryProfile, cues: Cues): Agreement {
  const fields: Agreement[] = [
    agreement(query.sleeve, cues.sleeve, (left, right) => left === right),
    agreement(query.neckline, cues.neckline, (left, right) => left === right),
    agreement(query.length, cues.length, (left, right) => left === right),
  ];
  if (fields.includes('mismatch')) return 'mismatch';
  if (fields.includes('match')) return 'match';
  return 'unknown';
}

function supportCount(query: QueryProfile, title: string) {
  let count = 0;
  if (query.pattern && hasWord(title, query.pattern)) count += 1;
  if (query.material && hasWord(title, query.material)) count += 1;
  if (query.sleeve && sleeveInTitle(query.sleeve, title)) count += 1;
  if (query.neckline && necklineInTitle(query.neckline, title)) count += 1;
  if (query.length && hasWord(title, query.length)) count += 1;
  if (query.style.some((tag) => hasWord(title, tag))) count += 1;
  return count;
}

function sleeveInTitle(sleeve: string, title: string) {
  if (sleeve === 'sleeveless') return /sleeveless|no sleeve/.test(title);
  if (sleeve === 'long') return /long sleeve|long-sleeve/.test(title);
  if (sleeve === 'short') return /short sleeve|short-sleeve|cap sleeve/.test(title);
  return false;
}

function necklineInTitle(neckline: string, title: string) {
  if (neckline === 'v') return /v-neck|v neck/.test(title);
  if (neckline === 'mock') return /mock neck|mock-neck|mockneck/.test(title);
  if (neckline === 'crew') return /crew neck|crewneck|crew-neck/.test(title);
  if (neckline === 'turtleneck') return /turtleneck|turtle neck/.test(title);
  return hasWord(title, neckline);
}

function partMentioned(part: string, title: string) {
  if (!part || part === 'whole') return false;
  if (part === 'neckline') return /neckline|neck|collar|halter/.test(title);
  if (part === 'sleeves') return /sleeve/.test(title);
  if (part === 'hem') return /hem|border/.test(title);
  if (part === 'pattern') return /print|pattern|floral|stripe|plaid/.test(title);
  return hasWord(title, part);
}

function readCues(title: string): Cues {
  const color = firstKey(COLOR_GROUP, title);
  return {
    category: categoryInTitle(title),
    color: color ? COLOR_GROUP[color] || color : '',
    pattern: findPattern(title),
    material: findOne(title, ['cotton', 'denim', 'leather', 'wool', 'silk', 'corduroy', 'knit']),
    sleeve: findSleeve(title),
    neckline: findNeckline(title),
    length: findOne(title, ['cropped', 'mini', 'midi', 'maxi']),
  };
}

function mergeCues(title: string, attributes: FashionAttributes | undefined): Cues {
  const fromTitle = readCues(title);
  const fromAttributes = presentAttributes(attributes);
  return {
    category: fromTitle.category,
    color: fromAttributes.color || fromTitle.color,
    pattern: fromAttributes.pattern || fromTitle.pattern,
    material: fromAttributes.material || fromTitle.material,
    sleeve: fromAttributes.sleeve || fromTitle.sleeve,
    neckline: fromAttributes.neckline || fromTitle.neckline,
    length: fromAttributes.length || fromTitle.length,
  };
}

function presentAttributes(value: FashionAttributes | undefined): Partial<Cues> {
  if (!value) return {};
  return {
    color: normalizeColor(value.color),
    pattern: normalizePattern(value.pattern),
    material: knownToken(value.material),
    sleeve: normalizeSleeve(value.sleeve),
    neckline: normalizeNeckline(value.neckline),
    length: normalizeLength(value.length),
  };
}

function categoryFromTokens(tokens: string[]) {
  for (const token of tokens) {
    if (CATEGORY_OF[token]) return CATEGORY_OF[token];
  }
  if (tokens.includes('t') && tokens.includes('shirt')) return 'top';
  return '';
}

function partFromLabel(label: string) {
  const tokens = tokenize(label);
  if (tokens.includes('neckline')) return 'neckline';
  if (tokens.includes('sleeve') || tokens.includes('sleeves')) return 'sleeves';
  if (tokens.includes('bodice')) return 'bodice';
  if (tokens.includes('waist')) return 'waist';
  if (tokens.includes('hem') || tokens.includes('border')) return 'hem';
  if (tokens.includes('collar')) return 'collar';
  if (tokens.includes('pattern')) return 'pattern';
  return 'whole';
}

function findPattern(title: string) {
  if (/pinstripe|\bstripe|\bstriped/.test(title)) return 'striped';
  return findOne(title, ['floral', 'plaid', 'graphic', 'patterned', 'solid']);
}

function findSleeve(title: string) {
  if (/sleeveless/.test(title)) return 'sleeveless';
  if (/long sleeve|long-sleeve/.test(title)) return 'long';
  if (/short sleeve|short-sleeve|cap sleeve/.test(title)) return 'short';
  return '';
}

function findNeckline(title: string) {
  if (/v-neck|v neck/.test(title)) return 'v';
  if (/mock neck|mock-neck|mockneck/.test(title)) return 'mock';
  if (/crew neck|crewneck|crew-neck/.test(title)) return 'crew';
  if (/turtleneck|turtle neck/.test(title)) return 'turtleneck';
  return findOne(title, ['scoop', 'halter', 'collar', 'square']);
}

function findOne(title: string, words: string[]) {
  return words.find((word) => hasWord(title, word)) || '';
}

function firstKey(table: Record<string, string>, title: string) {
  return Object.keys(table).find((word) => hasWord(title, word)) || '';
}

function hasWord(title: string, word: string) {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`).test(title);
}

function tokenize(value: string) {
  return value
    .toLowerCase()
    .replace(/[_/]+/g, ' ')
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length > 1);
}

function normalizeColor(value: string | undefined) {
  const token = normalizeToken(value);
  if (!token || token === 'unknown') return '';
  return COLOR_GROUP[token] || '';
}

function normalizePattern(value: string | undefined) {
  const token = normalizeToken(value);
  if (!token || token === 'unknown') return '';
  if (['solid', 'striped', 'floral', 'plaid', 'graphic', 'patterned'].includes(token)) return token;
  if (token.includes('stripe')) return 'striped';
  return '';
}

function normalizeSleeve(value: string | undefined) {
  const token = normalizeToken(value);
  if (!token || token === 'unknown') return '';
  if (token.includes('sleeveless')) return 'sleeveless';
  if (token.includes('long')) return 'long';
  if (token.includes('short') || token.includes('cap')) return 'short';
  return '';
}

function normalizeNeckline(value: string | undefined) {
  const token = normalizeToken(value);
  if (!token || token === 'unknown') return '';
  if (token === 'v' || token.includes('vneck') || token.includes('v neck')) return 'v';
  if (token.includes('mock')) return 'mock';
  if (token.includes('crew')) return 'crew';
  if (token.includes('turtle')) return 'turtleneck';
  if (['scoop', 'halter', 'collar', 'square'].includes(token)) return token;
  return '';
}

function normalizeLength(value: string | undefined) {
  const token = normalizeToken(value);
  if (!token || token === 'unknown') return '';
  if (['cropped', 'mini', 'midi', 'maxi', 'short', 'regular', 'long'].includes(token)) return token === 'short' ? 'mini' : token;
  return '';
}

function normalizePart(value: string | undefined) {
  const token = normalizeToken(value);
  if (token === 'sleeve') return 'sleeves';
  if (token === 'border') return 'hem';
  if (['whole', 'neckline', 'sleeves', 'bodice', 'waist', 'hem', 'collar', 'pattern'].includes(token)) return token;
  return '';
}

function knownToken(value: string | undefined) {
  const token = normalizeToken(value);
  return token === 'unknown' ? '' : token;
}

function normalizeToken(value: string | undefined) {
  if (typeof value !== 'string') return '';
  const token = value.trim().toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ');
  if (!token || token.length > 32) return '';
  return token;
}

function cleanStyle(value: string[] | string | undefined) {
  const list = Array.isArray(value) ? value : typeof value === 'string' ? value.split(/[,/]/) : [];
  return list.map((item) => normalizeToken(item)).filter((item) => item && item !== 'unknown').slice(0, 4);
}

function cleanEmbedding(value: number[] | undefined) {
  if (!Array.isArray(value) || value.length < 8 || value.length > 64) return [];
  if (!value.every((item) => typeof item === 'number' && Number.isFinite(item))) return [];
  return value;
}

function round(value: number) {
  return Math.round(value * 1000) / 1000;
}

export const RANK_THRESHOLDS = { exactCosine: EXACT_COSINE, closeCosine: CLOSE_COSINE };
