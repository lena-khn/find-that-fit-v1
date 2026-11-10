/** Wearable categories that are allowed to produce a pill. Anything else is dropped. */
export const CATEGORIES = {
  top: 'clothing',
  shirt: 'clothing',
  blouse: 'clothing',
  tshirt: 'clothing',
  sweater: 'clothing',
  knitwear: 'clothing',
  hoodie: 'clothing',
  jacket: 'clothing',
  coat: 'clothing',
  outerwear: 'clothing',
  dress: 'clothing',
  skirt: 'clothing',
  pants: 'clothing',
  jeans: 'clothing',
  shorts: 'clothing',
  sneakers: 'footwear',
  boots: 'footwear',
  heels: 'footwear',
  sandals: 'footwear',
  shoes: 'footwear',
  necklace: 'accessory',
  earrings: 'accessory',
  ring: 'accessory',
  bracelet: 'accessory',
  watch: 'accessory',
  bag: 'accessory',
  belt: 'accessory',
  hat: 'accessory',
  sunglasses: 'accessory',
  scarf: 'accessory',
};

const ALIASES = {
  tee: 'tshirt',
  't shirt': 'tshirt',
  'tee shirt': 'tshirt',
  jumper: 'sweater',
  cardigan: 'knitwear',
  pullover: 'sweater',
  sweatshirt: 'hoodie',
  blazer: 'jacket',
  parka: 'coat',
  trench: 'coat',
  gown: 'dress',
  'mini skirt': 'skirt',
  'midi skirt': 'skirt',
  'maxi skirt': 'skirt',
  trousers: 'pants',
  slacks: 'pants',
  leggings: 'pants',
  denim: 'jeans',
  sneaker: 'sneakers',
  trainer: 'sneakers',
  trainers: 'sneakers',
  kicks: 'sneakers',
  boot: 'boots',
  heel: 'heels',
  pumps: 'heels',
  sandal: 'sandals',
  shoe: 'shoes',
  footwear: 'shoes',
  handbag: 'bag',
  purse: 'bag',
  tote: 'bag',
  earring: 'earrings',
  rings: 'ring',
  bracelets: 'bracelet',
  watches: 'watch',
  cap: 'hat',
  beanie: 'hat',
  hats: 'hat',
  shades: 'sunglasses',
  sunnies: 'sunglasses',
  scarves: 'scarf',
};

const THRESHOLDS = {
  clothing: { minConfidence: 0.6, minArea: 0.03 },
  footwear: { minConfidence: 0.6, minArea: 0.03 },
  accessory: { minConfidence: 0.5, minArea: 0.004 },
};

const MAX_PILLS = 8;
const MAX_OUTSIDE = 0.6;

export function categoryList() {
  return Object.keys(CATEGORIES);
}

export function mapLabel(label) {
  const key = normalizeLabel(label);
  if (!key) return null;
  if (CATEGORIES[key]) return key;
  const alias = ALIASES[key];
  if (alias && CATEGORIES[alias]) return alias;
  return null;
}

export function selectPills(proposals) {
  const accepted = [];
  let rejected = 0;
  for (const proposal of proposals || []) {
    const pill = consider(proposal);
    if (!pill) {
      rejected += 1;
      continue;
    }
    accepted.push(pill);
  }
  const kept = nonMaxSuppress(accepted, 0.5).slice(0, MAX_PILLS);
  rejected += accepted.length - kept.length;
  return {
    items: kept.map((item, index) => ({ ...item, id: `${item.category}-${index + 1}` })),
    rejected_count: rejected,
  };
}

/** Same category, overlapping the latest box, in at least 3 of the last 5 frames. */
export function stableItems(frames) {
  const recent = (frames || []).slice(-5);
  const latest = recent[recent.length - 1] || [];
  return latest.filter((item) => {
    const hits = recent.filter((frame) => frame.some((other) => other.category === item.category && iou(item.box, other.box) >= 0.3)).length;
    return hits >= 3;
  });
}

export function iou(a, b) {
  const x1 = Math.max(a.x, b.x);
  const y1 = Math.max(a.y, b.y);
  const x2 = Math.min(a.x + a.w, b.x + b.w);
  const y2 = Math.min(a.y + a.h, b.y + b.h);
  const inter = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
  const union = Math.max(0, a.w) * Math.max(0, a.h) + Math.max(0, b.w) * Math.max(0, b.h) - inter;
  return union <= 0 ? 0 : inter / union;
}

function consider(proposal) {
  if (!proposal || proposal.is_fashion === false) return null;
  const category = mapLabel(proposal.category || proposal.label);
  if (!category) return null;
  const group = CATEGORIES[category];
  const rules = THRESHOLDS[group];
  const confidence = Number(proposal.confidence);
  if (!Number.isFinite(confidence) || confidence < rules.minConfidence) return null;
  const box = clampBox(proposal.box);
  if (!box) return null;
  if (outsideFraction(proposal.box) > MAX_OUTSIDE) return null;
  if (box.w * box.h < rules.minArea) return null;
  const embedding = cleanEmbedding(proposal.embedding);
  return {
    category,
    group,
    box,
    confidence,
    attributes: sanitizeAttributes(proposal.attributes),
    ...(embedding ? { embedding } : {}),
    ...(Array.isArray(proposal.modelParts) ? { modelParts: proposal.modelParts } : {}),
  };
}

function clampBox(box) {
  if (!box) return null;
  const x = Number(box.x);
  const y = Number(box.y);
  const w = Number(box.w);
  const h = Number(box.h);
  if (![x, y, w, h].every(Number.isFinite)) return null;
  const left = clamp(x, 0, 1);
  const top = clamp(y, 0, 1);
  const right = clamp(x + w, 0, 1);
  const bottom = clamp(y + h, 0, 1);
  const width = right - left;
  const height = bottom - top;
  if (width <= 0 || height <= 0) return null;
  return { x: round(left), y: round(top), w: round(width), h: round(height) };
}

function outsideFraction(box) {
  const w = Number(box?.w);
  const h = Number(box?.h);
  const area = w * h;
  if (!Number.isFinite(area) || area <= 0) return 1;
  const visible = clampBox(box);
  if (!visible) return 1;
  return 1 - (visible.w * visible.h) / area;
}

function nonMaxSuppress(items, maxIou) {
  const sorted = [...items].sort((a, b) => b.confidence - a.confidence);
  const kept = [];
  for (const item of sorted) {
    const duplicate = kept.some((other) => other.category === item.category && iou(other.box, item.box) > maxIou);
    if (!duplicate) kept.push(item);
  }
  return kept;
}

function sanitizeAttributes(value) {
  const source = value && typeof value === 'object' ? value : {};
  const style = Array.isArray(source.style) ? source.style.map((item) => token(item)).filter(Boolean).slice(0, 4) : [];
  return {
    color: token(source.color) || 'unknown',
    pattern: token(source.pattern) || 'unknown',
    material: token(source.material) || 'unknown',
    sleeve: token(source.sleeve) || 'unknown',
    neckline: token(source.neckline) || 'unknown',
    length: token(source.length) || 'unknown',
    ...(style.length ? { style } : {}),
  };
}

function cleanEmbedding(value) {
  if (!Array.isArray(value) || value.length < 8 || value.length > 64) return null;
  if (!value.every((item) => typeof item === 'number' && Number.isFinite(item))) return null;
  return value;
}

function token(value) {
  if (typeof value !== 'string') return '';
  const clean = value.trim().toLowerCase().replace(/[^a-z\s-]/g, '');
  if (!clean || clean.length > 24) return '';
  return clean;
}

function normalizeLabel(label) {
  if (typeof label !== 'string') return '';
  return label
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
    .replace(/[^a-z\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function round(value) {
  return Math.round(value * 10000) / 10000;
}
