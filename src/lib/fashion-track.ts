export type FashionBox = { x: number; y: number; w: number; h: number };

export type FashionItem = {
  id: string;
  category: string;
  group: 'clothing' | 'footwear' | 'accessory';
  box: FashionBox;
  confidence: number;
  attributes: {
    color: string;
    pattern: string;
    material: string;
    sleeve?: string;
    neckline?: string;
    length?: string;
    style?: string[];
  };
  embedding?: number[];
  parts?: { part: string; box: FashionBox }[];
};

export type FashionResult = {
  items: FashionItem[];
  rejected_count: number;
};

/** Show a live pill only after the same item is present in 3 of the last 5 frames. */
export function stableItems(frames: FashionItem[][]) {
  const recent = frames.slice(-5);
  const latest = recent[recent.length - 1] || [];
  return latest.filter((item) => {
    const hits = recent.filter((frame) => frame.some((other) => other.category === item.category && iou(item.box, other.box) >= 0.3)).length;
    return hits >= 3;
  });
}

function iou(a: FashionBox, b: FashionBox) {
  const x1 = Math.max(a.x, b.x);
  const y1 = Math.max(a.y, b.y);
  const x2 = Math.min(a.x + a.w, b.x + b.w);
  const y2 = Math.min(a.y + a.h, b.y + b.h);
  const inter = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
  const union = Math.max(0, a.w) * Math.max(0, a.h) + Math.max(0, b.w) * Math.max(0, b.h) - inter;
  return union <= 0 ? 0 : inter / union;
}
