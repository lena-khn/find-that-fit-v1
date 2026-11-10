import type { FashionBox } from '@/lib/fashion-track';

export type GarmentKind = 'top' | 'bottom' | 'dress' | 'outerwear' | 'shoes' | 'bag';

export type PartName = 'whole' | 'neckline' | 'sleeves' | 'bodice' | 'waist' | 'hem' | 'collar' | 'pattern';

export type OutfitPart = {
  id: string;
  part: PartName;
  bbox: FashionBox;
};

const KINDS: Record<string, GarmentKind> = {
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

type Zone = { part: PartName; x: number; y: number; w: number; h: number };

const ZONES: Record<Exclude<GarmentKind, 'dress'>, Zone[]> = {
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

export function garmentKind(label: string): GarmentKind | null {
  return KINDS[label.trim().toLowerCase()] ?? null;
}

function place(box: FashionBox, zone: Zone): FashionBox {
  const left = clamp(box.x, 0, 1);
  const top = clamp(box.y, 0, 1);
  const right = clamp(box.x + box.w, 0, 1);
  const bottom = clamp(box.y + box.h, 0, 1);
  const spanW = Math.max(0, right - left);
  const spanH = Math.max(0, bottom - top);
  const width = Math.min(spanW, Math.max(Math.min(0.04, spanW), spanW * zone.w));
  const height = Math.min(spanH, Math.max(Math.min(0.04, spanH), spanH * zone.h));
  return {
    x: clamp(left + spanW * zone.x, left, right - width),
    y: clamp(top + spanH * zone.y, top, bottom - height),
    w: width,
    h: height,
  };
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

/** Dress zones follow the box. A longer skirt puts the waist higher and keeps the hem as a border. */
function dressZones(box: FashionBox): Zone[] {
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

/** Whole garment first, then the zones that matter for that garment. */
export function outfitParts(id: string, kind: GarmentKind | null, box: FashionBox): OutfitPart[] {
  const whole: OutfitPart = { id: `${id}:whole`, part: 'whole', bbox: { ...box } };
  if (!kind) return [whole];
  const zones = kind === 'dress' ? dressZones(box) : ZONES[kind];
  const parts = zones.map((zone) => ({
    id: `${id}:${zone.part}`,
    part: zone.part,
    bbox: place(box, zone),
  }));
  return [whole, ...parts];
}
