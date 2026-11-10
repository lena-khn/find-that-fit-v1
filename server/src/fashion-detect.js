import sharp from 'sharp';

import { describeCrop } from './fashion-embed.js';
import { resolveParts } from './fashion-parts.js';
import { mapLabel, selectPills } from './fashion-policy.js';

const DETECT_EDGE = 1024;

/**
 * Downscale, detect, verify, then keep only whitelist pills.
 * The image buffer is not written to disk.
 */
export async function detectFashion(bytes, deps) {
  const image = await downscale(bytes);
  const proposals = (await deps.propose(image)) || [];
  const verified = [];
  let rejected = 0;
  for (const proposal of proposals) {
    const mapped = mapLabel(proposal?.label || proposal?.category);
    if (!mapped) {
      rejected += 1;
      continue;
    }
    const crop = await cropJpeg(image.jpeg, image.width, image.height, proposal.box);
    if (!crop) {
      rejected += 1;
      continue;
    }
    const verdict = await deps.verify(crop, mapped);
    const category = mapLabel(verdict?.category);
    if (!verdict || verdict.is_fashion !== true || !category) {
      rejected += 1;
      continue;
    }
    const described = await describeCrop(crop);
    const model = cleanModelAttributes(verdict);
    const attributes = {
      color: model.color || described.color,
      pattern: mergePattern(described.pattern, model.pattern),
      material: model.material || 'unknown',
      sleeve: model.sleeve || 'unknown',
      neckline: model.neckline || 'unknown',
      length: model.length || 'unknown',
      ...(model.style?.length ? { style: model.style } : {}),
    };
    verified.push({
      category,
      confidence: Math.min(Number(proposal.confidence), Number(verdict.confidence)),
      box: proposal.box,
      is_fashion: true,
      attributes,
      embedding: described.embedding,
      modelParts: model.parts,
    });
  }
  const selected = selectPills(verified);
  return {
    items: selected.items.map((item) => {
      const { modelParts, ...rest } = item;
      return { ...rest, parts: resolveParts(item.category, item.box, modelParts) };
    }),
    rejected_count: rejected + selected.rejected_count,
    proposal_count: proposals.length,
    width: image.width,
    height: image.height,
  };
}

export async function downscale(bytes) {
  const oriented = sharp(bytes, { failOn: 'none' }).rotate();
  const meta = await oriented.metadata();
  const width = meta.width || 1;
  const height = meta.height || 1;
  const long = Math.max(width, height);
  const pipeline = sharp(bytes, { failOn: 'none' }).rotate().removeAlpha();
  if (long > DETECT_EDGE) {
    pipeline.resize({
      width: width >= height ? DETECT_EDGE : undefined,
      height: height > width ? DETECT_EDGE : undefined,
      fit: 'inside',
      withoutEnlargement: true,
    });
  }
  const jpeg = await pipeline.jpeg({ quality: 85, mozjpeg: true }).toBuffer();
  const sized = await sharp(jpeg).metadata();
  return { jpeg, width: sized.width || width, height: sized.height || height };
}

async function cropJpeg(jpeg, width, height, box) {
  if (!box) return null;
  const left = clampInt(Math.floor(Number(box.x) * width), 0, width - 1);
  const top = clampInt(Math.floor(Number(box.y) * height), 0, height - 1);
  const cropWidth = clampInt(Math.round(Number(box.w) * width), 1, width - left);
  const cropHeight = clampInt(Math.round(Number(box.h) * height), 1, height - top);
  if (cropWidth < 2 || cropHeight < 2) return null;
  return sharp(jpeg).extract({ left, top, width: cropWidth, height: cropHeight }).jpeg({ quality: 85 }).toBuffer();
}

function cleanModelAttributes(verdict) {
  const source = verdict?.attributes && typeof verdict.attributes === 'object' ? verdict.attributes : {};
  const pattern = allow(source.pattern, ['solid', 'patterned', 'striped', 'floral', 'plaid', 'graphic']);
  const material = allow(source.material, ['cotton', 'denim', 'leather', 'wool', 'silk', 'corduroy', 'knit', 'metal', 'unknown']);
  const color = allow(source.color, ['black', 'white', 'grey', 'gray', 'brown', 'beige', 'red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink']);
  const sleeve = allow(source.sleeve, ['sleeveless', 'short', 'long', 'unknown']);
  const neckline = allow(source.neckline, ['crew', 'v', 'mock', 'turtleneck', 'scoop', 'collar', 'square', 'halter', 'unknown']);
  const length = allow(source.length, ['cropped', 'mini', 'midi', 'maxi', 'short', 'regular', 'long', 'unknown']);
  const style = Array.isArray(source.style)
    ? source.style.filter((tag) => typeof tag === 'string' && tag.trim()).map((tag) => tag.trim().toLowerCase()).slice(0, 4)
    : [];
  const parts = Array.isArray(verdict?.parts) ? verdict.parts : [];
  return {
    ...(color ? { color } : {}),
    ...(pattern ? { pattern } : {}),
    ...(material && material !== 'unknown' ? { material } : {}),
    ...(sleeve && sleeve !== 'unknown' ? { sleeve } : {}),
    ...(neckline && neckline !== 'unknown' ? { neckline } : {}),
    ...(length && length !== 'unknown' ? { length } : {}),
    ...(style.length ? { style } : {}),
    parts,
  };
}

function mergePattern(pixelPattern, modelPattern) {
  if (modelPattern && !['solid', 'patterned', 'unknown'].includes(modelPattern)) return modelPattern;
  return pixelPattern || modelPattern || 'unknown';
}

function allow(value, permitted) {
  if (typeof value !== 'string') return '';
  const token = value.trim().toLowerCase();
  return permitted.includes(token) ? token : '';
}

function clampInt(value, min, max) {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, Math.round(value)));
}
