import sharp from 'sharp';

import { detectFashion } from './fashion-detect.js';

const MIN_SHORT_SIDE = 300;
const MIN_BRIGHTNESS = 28;
const MAX_BRIGHTNESS = 242;
const MIN_LAPLACIAN = 18;

/**
 * Decide whether a photo may continue to product matching.
 * Product search is a separate step and is not called here.
 */
export async function analyzeFashion(bytes, deps) {
  const quality = await assessQuality(bytes);
  if (!quality.ok) return decision('low_quality');
  const detected = await detectFashion(bytes, deps);
  if (detected.items.length > 0) {
    return { status: 'ok', items: detected.items, message_code: 'ok', retry_allowed: true };
  }
  return decision(detected.proposal_count > 0 ? 'item_not_relevant' : 'no_item_detected');
}

/** Matching runs only after a verified fashion item. Any other status skips it. */
export async function matchProducts(analysis, search) {
  if (!analysis || analysis.status !== 'ok' || !Array.isArray(analysis.items) || analysis.items.length === 0) return [];
  return search(analysis.items);
}

export async function assessQuality(bytes) {
  const meta = await sharp(bytes, { failOn: 'none' }).rotate().metadata();
  const width = meta.width || 0;
  const height = meta.height || 0;
  if (Math.min(width, height) < MIN_SHORT_SIDE) return { ok: false, reason: 'small' };
  const sample = await sharp(bytes, { failOn: 'none' })
    .rotate()
    .removeAlpha()
    .resize({ width: 256, height: 256, fit: 'inside', withoutEnlargement: true })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const channels = sample.info.channels;
  const pixels = sample.info.width * sample.info.height;
  let brightness = 0;
  const gray = new Uint8Array(pixels);
  for (let pixel = 0, index = 0; pixel < pixels; pixel += 1, index += channels) {
    const luma = 0.2126 * sample.data[index] + 0.7152 * sample.data[index + 1] + 0.0722 * sample.data[index + 2];
    gray[pixel] = Math.max(0, Math.min(255, Math.round(luma)));
    brightness += luma;
  }
  brightness /= pixels;
  if (brightness < MIN_BRIGHTNESS || brightness > MAX_BRIGHTNESS) return { ok: false, reason: 'brightness' };
  const variance = laplacianVariance(gray, sample.info.width, sample.info.height);
  if (variance < MIN_LAPLACIAN) return { ok: false, reason: 'blur' };
  return { ok: true, reason: 'clear' };
}

function decision(status) {
  return { status, items: [], message_code: status, retry_allowed: true };
}

function laplacianVariance(gray, width, height) {
  let sum = 0;
  let sumSq = 0;
  let count = 0;
  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      const index = y * width + x;
      const lap = gray[index - width] + gray[index - 1] + gray[index + 1] + gray[index + width] - 4 * gray[index];
      sum += lap;
      sumSq += lap * lap;
      count += 1;
    }
  }
  if (count === 0) return 0;
  const mean = sum / count;
  return sumSq / count - mean * mean;
}
