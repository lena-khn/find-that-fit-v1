const KINDS = {
  top: 'top',
  shirt: 'top',
  blouse: 'top',
  tshirt: 'top',
  sweater: 'top',
  knitwear: 'top',
  hoodie: 'top',
  skirt: 'bottom',
  pants: 'bottom',
  jeans: 'bottom',
  shorts: 'bottom',
  dress: 'dress',
  gown: 'dress',
  jacket: 'outerwear',
  coat: 'outerwear',
  outerwear: 'outerwear',
  sneakers: 'shoes',
  boots: 'shoes',
  heels: 'shoes',
  sandals: 'shoes',
  shoes: 'shoes',
  bag: 'bag',
};

const ZONES = {
  top: [
    { part: 'neckline', x: 0.25, y: 0, w: 0.5, h: 0.24 },
    { part: 'sleeves', x: 0, y: 0.12, w: 0.3, h: 0.56 },
    { part: 'bodice', x: 0.22, y: 0.22, w: 0.56, h: 0.5 },
    { part: 'hem', x: 0.1, y: 0.74, w: 0.8, h: 0.26 },
  ],
  outerwear: [
    { part: 'collar', x: 0.28, y: 0, w: 0.44, h: 0.2 },
    { part: 'sleeves', x: 0, y: 0.12, w: 0.3, h: 0.55 },
    { part: 'bodice', x: 0.22, y: 0.2, w: 0.56, h: 0.48 },
    { part: 'hem', x: 0.1, y: 0.75, w: 0.8, h: 0.25 },
  ],
  bottom: [
    { part: 'waist', x: 0.15, y: 0, w: 0.7, h: 0.22 },
    { part: 'pattern', x: 0.18, y: 0.28, w: 0.64, h: 0.4 },
    { part: 'hem', x: 0.1, y: 0.74, w: 0.8, h: 0.26 },
  ],
  shoes: [],
  bag: [{ part: 'pattern', x: 0.15, y: 0.2, w: 0.7, h: 0.6 }],
};

const PARTS = new Set(['neckline', 'sleeves', 'bodice', 'waist', 'hem', 'collar', 'pattern']);

export function resolveParts(category, box, modelParts) {
  const kind = KINDS[category];
  if (!kind || !box) return [];
  const zones = kind === 'dress' ? dressZones(box) : ZONES[kind];
  const overrides = new Map();
  for (const part of modelParts || []) {
    const name = typeof part?.part === 'string' ? part.part.trim().toLowerCase() : '';
    if (!PARTS.has(name)) continue;
    const placed = clampInside(box, part.box);
    if (placed) overrides.set(name, placed);
  }
  return zones.map((zone) => ({
    part: zone.part,
    box: overrides.get(zone.part) || place(box, zone),
  }));
}

function dressZones(box) {
  const width = Math.max(box.w, 0.001);
  const height = Math.max(box.h, 0.001);
  const neckH = clamp((width * 0.22) / height, 0.08, 0.14);
  const waistH = clamp((width * 0.14) / height, 0.07, 0.12);
  const waistY = clamp(clamp((width * 1.05) / height, 0.28, 0.46) - waistH / 2, neckH + 0.04, 0.52);
  const bodiceY = neckH + 0.02;
  const hemH = clamp((width * 0.2) / height, 0.08, 0.14);
  return [
    { part: 'neckline', x: 0.31, y: 0, w: 0.38, h: neckH },
    { part: 'bodice', x: 0.24, y: bodiceY, w: 0.52, h: Math.max(0.08, waistY - bodiceY - 0.02) },
    { part: 'waist', x: 0.22, y: waistY, w: 0.56, h: waistH },
    { part: 'hem', x: 0.16, y: 1 - hemH, w: 0.68, h: hemH },
  ];
}

function place(box, zone) {
  const left = clamp(box.x, 0, 1);
  const top = clamp(box.y, 0, 1);
  const right = clamp(box.x + box.w, 0, 1);
  const bottom = clamp(box.y + box.h, 0, 1);
  const spanW = Math.max(0, right - left);
  const spanH = Math.max(0, bottom - top);
  const width = Math.min(spanW, Math.max(Math.min(0.04, spanW), spanW * zone.w));
  const height = Math.min(spanH, Math.max(Math.min(0.04, spanH), spanH * zone.h));
  return roundBox({
    x: clamp(left + spanW * zone.x, left, right - width),
    y: clamp(top + spanH * zone.y, top, bottom - height),
    w: width,
    h: height,
  });
}

function clampInside(parent, box) {
  if (!box) return null;
  const x = Number(box.x);
  const y = Number(box.y);
  const w = Number(box.w);
  const h = Number(box.h);
  if (![x, y, w, h].every(Number.isFinite)) return null;
  const left = clamp(Math.max(x, parent.x), 0, 1);
  const top = clamp(Math.max(y, parent.y), 0, 1);
  const right = clamp(Math.min(x + w, parent.x + parent.w), 0, 1);
  const bottom = clamp(Math.min(y + h, parent.y + parent.h), 0, 1);
  if (right - left <= 0 || bottom - top <= 0) return null;
  return roundBox({ x: left, y: top, w: right - left, h: bottom - top });
}

function roundBox(box) {
  return {
    x: Math.round(box.x * 10000) / 10000,
    y: Math.round(box.y * 10000) / 10000,
    w: Math.round(box.w * 10000) / 10000,
    h: Math.round(box.h * 10000) / 10000,
  };
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}
