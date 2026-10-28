import { Buffer } from 'buffer';
import { EncodingType, File, Paths } from 'expo-file-system';

import { decode as decodeJpeg, encode as encodeJpeg } from '@/lib/jpeg-codec';
import { readableImageUri } from '@/lib/local-image';

export type CropRect = { x: number; y: number; w: number; h: number };
export type RatioId = 'free' | '4:5' | '1:1' | '9:16';
export type CropHandle = 'move' | 'n' | 's' | 'e' | 'w' | 'nw' | 'ne' | 'sw' | 'se';

export const RATIO_VALUE: Record<RatioId, number | null> = {
  free: null,
  '4:5': 4 / 5,
  '1:1': 1,
  '9:16': 9 / 16,
};

const MIN_CROP = 72;

export function defaultCrop(stageW: number, stageH: number, ratio: number | null): CropRect {
  if (!ratio) {
    const x = stageW * (19 / 320);
    const y = stageH * (38 / 535);
    const w = stageW - x - stageW * (18 / 320);
    const h = stageH - y - stageH * (37 / 535);
    return { x, y, w, h };
  }

  const inset = Math.min(stageW, stageH) * 0.06;
  const maxW = stageW - inset * 2;
  const maxH = stageH - inset * 2;
  let w = maxW;
  let h = w / ratio;
  if (h > maxH) {
    h = maxH;
    w = h * ratio;
  }
  return { x: (stageW - w) / 2, y: (stageH - h) / 2, w, h };
}

export function hitTestCrop(crop: CropRect, x: number, y: number, handle: number): CropHandle | null {
  const near = (px: number, py: number) => Math.abs(x - px) <= handle && Math.abs(y - py) <= handle;
  if (near(crop.x, crop.y)) return 'nw';
  if (near(crop.x + crop.w, crop.y)) return 'ne';
  if (near(crop.x, crop.y + crop.h)) return 'sw';
  if (near(crop.x + crop.w, crop.y + crop.h)) return 'se';

  const edge = handle * 0.7;
  const insideX = x >= crop.x - edge && x <= crop.x + crop.w + edge;
  const insideY = y >= crop.y - edge && y <= crop.y + crop.h + edge;
  if (insideX && Math.abs(y - crop.y) <= edge) return 'n';
  if (insideX && Math.abs(y - (crop.y + crop.h)) <= edge) return 's';
  if (insideY && Math.abs(x - crop.x) <= edge) return 'w';
  if (insideY && Math.abs(x - (crop.x + crop.w)) <= edge) return 'e';
  if (x >= crop.x && x <= crop.x + crop.w && y >= crop.y && y <= crop.y + crop.h) return 'move';
  return null;
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

export function resizeCrop(
  start: CropRect,
  dx: number,
  dy: number,
  handle: CropHandle,
  ratio: number | null,
  boundsW: number,
  boundsH: number,
): CropRect {
  if (handle === 'move') {
    return {
      x: clamp(start.x + dx, 0, Math.max(0, boundsW - start.w)),
      y: clamp(start.y + dy, 0, Math.max(0, boundsH - start.h)),
      w: start.w,
      h: start.h,
    };
  }

  if (!ratio) {
    let left = start.x;
    let top = start.y;
    let right = start.x + start.w;
    let bottom = start.y + start.h;
    if (handle === 'nw' || handle === 'w' || handle === 'sw') left += dx;
    if (handle === 'ne' || handle === 'e' || handle === 'se') right += dx;
    if (handle === 'nw' || handle === 'n' || handle === 'ne') top += dy;
    if (handle === 'sw' || handle === 's' || handle === 'se') bottom += dy;
    left = clamp(left, 0, right - MIN_CROP);
    right = clamp(right, left + MIN_CROP, boundsW);
    top = clamp(top, 0, bottom - MIN_CROP);
    bottom = clamp(bottom, top + MIN_CROP, boundsH);
    return { x: left, y: top, w: right - left, h: bottom - top };
  }

  const right = start.x + start.w;
  const bottom = start.y + start.h;
  let width = start.w;
  let height = start.h;

  if (handle === 'e' || handle === 'w' || handle === 'n' || handle === 's') {
    if (handle === 'e') width = start.w + dx;
    if (handle === 'w') width = start.w - dx;
    if (handle === 's') height = start.h + dy;
    if (handle === 'n') height = start.h - dy;
    if (handle === 'e' || handle === 'w') height = width / ratio;
    else width = height * ratio;
  } else {
    const dw = handle === 'se' || handle === 'ne' ? dx : -dx;
    const dh = handle === 'se' || handle === 'sw' ? dy : -dy;
    width = Math.abs(dh) * ratio > Math.abs(dw) ? (start.h + dh) * ratio : start.w + dw;
    height = width / ratio;
  }

  width = Math.max(MIN_CROP, width);
  height = width / ratio;
  if (height < MIN_CROP) {
    height = MIN_CROP;
    width = height * ratio;
  }
  if (width > boundsW) {
    width = boundsW;
    height = width / ratio;
  }
  if (height > boundsH) {
    height = boundsH;
    width = height * ratio;
  }

  let x = start.x;
  let y = start.y;
  if (handle === 'nw' || handle === 'w' || handle === 'sw') x = right - width;
  if (handle === 'nw' || handle === 'n' || handle === 'ne') y = bottom - height;
  if (handle === 'e') y = start.y + (start.h - height) / 2;
  if (handle === 'w') y = start.y + (start.h - height) / 2;
  if (handle === 'n' || handle === 's') x = start.x + (start.w - width) / 2;

  x = clamp(x, 0, Math.max(0, boundsW - width));
  y = clamp(y, 0, Math.max(0, boundsH - height));
  return { x, y, w: width, h: height };
}

export function cropInImage(
  crop: CropRect,
  stageW: number,
  stageH: number,
  imageW: number,
  imageH: number,
) {
  const scale = Math.min(stageW / imageW, stageH / imageH);
  const dw = imageW * scale;
  const dh = imageH * scale;
  const ox = (stageW - dw) / 2;
  const oy = (stageH - dh) / 2;
  const left = clamp((crop.x - ox) / dw, 0, 1);
  const top = clamp((crop.y - oy) / dh, 0, 1);
  const right = clamp((crop.x + crop.w - ox) / dw, 0, 1);
  const bottom = clamp((crop.y + crop.h - oy) / dh, 0, 1);
  const originX = Math.min(imageW - 1, Math.max(0, Math.round(left * imageW)));
  const originY = Math.min(imageH - 1, Math.max(0, Math.round(top * imageH)));
  const width = Math.max(1, Math.min(imageW - originX, Math.round((right - left) * imageW)));
  const height = Math.max(1, Math.min(imageH - originY, Math.round((bottom - top) * imageH)));
  return { originX, originY, width, height };
}

export type EditedPhoto = { uri: string; width: number; height: number };
type Rgba = { data: Uint8Array; width: number; height: number };

const MAX_EDGE = 1800;
let fileSeq = 0;

function cacheFile(label: string) {
  fileSeq += 1;
  return new File(Paths.cache, `findthatfit-${label}-${Date.now()}-${fileSeq}.jpg`);
}

function u16(bytes: Uint8Array, offset: number, little: boolean) {
  const hi = bytes[offset];
  const lo = bytes[offset + 1];
  return little ? hi + lo * 256 : hi * 256 + lo;
}

function u32(bytes: Uint8Array, offset: number, little: boolean) {
  const b0 = bytes[offset];
  const b1 = bytes[offset + 1];
  const b2 = bytes[offset + 2];
  const b3 = bytes[offset + 3];
  return little ? b0 + b1 * 256 + b2 * 65536 + b3 * 16777216 : b0 * 16777216 + b1 * 65536 + b2 * 256 + b3;
}

function jpegOrientation(bytes: Uint8Array) {
  if (bytes.length < 12 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return 1;
  let offset = 2;
  while (offset + 4 < bytes.length) {
    if (bytes[offset] !== 0xff) return 1;
    const marker = bytes[offset + 1];
    if (marker === 0xda || marker === 0xd9) return 1;
    const size = u16(bytes, offset + 2, false);
    if (size < 2 || offset + 2 + size > bytes.length) return 1;
    if (marker === 0xe1) {
      const payload = offset + 4;
      const exif =
        bytes[payload] === 0x45 &&
        bytes[payload + 1] === 0x78 &&
        bytes[payload + 2] === 0x69 &&
        bytes[payload + 3] === 0x66 &&
        bytes[payload + 4] === 0 &&
        bytes[payload + 5] === 0;
      if (exif) return tiffOrientation(bytes, payload + 6);
    }
    offset += 2 + size;
  }
  return 1;
}

function tiffOrientation(bytes: Uint8Array, start: number) {
  if (start + 8 > bytes.length) return 1;
  const little = bytes[start] === 0x49 && bytes[start + 1] === 0x49;
  if (!little && !(bytes[start] === 0x4d && bytes[start + 1] === 0x4d)) return 1;
  if (u16(bytes, start + 2, little) !== 42) return 1;
  let offset = start + u32(bytes, start + 4, little);
  if (offset + 2 > bytes.length) return 1;
  const count = u16(bytes, offset, little);
  offset += 2;
  for (let index = 0; index < count; index += 1) {
    const entry = offset + index * 12;
    if (entry + 8 > bytes.length) return 1;
    if (u16(bytes, entry, little) !== 0x0112) continue;
    return u16(bytes, entry + 8, little) || 1;
  }
  return 1;
}

async function readJpegBytes(uri: string) {
  if (uri.startsWith('data:')) {
    const base64 = uri.slice(uri.indexOf(',') + 1);
    return new Uint8Array(Buffer.from(base64, 'base64'));
  }
  const candidates = [uri];
  try {
    const decoded = decodeURI(uri);
    if (decoded !== uri) candidates.push(decoded);
  } catch {
    // The URI is already a plain path.
  }
  let last: unknown;
  for (const candidate of candidates) {
    try {
      return await new File(candidate).bytes();
    } catch (error) {
      last = error;
    }
  }
  throw last instanceof Error ? last : new Error('Could not read the photo');
}

function copyPixel(from: Uint8Array, src: number, to: Uint8Array, dst: number) {
  to[dst] = from[src];
  to[dst + 1] = from[src + 1];
  to[dst + 2] = from[src + 2];
  to[dst + 3] = from[src + 3];
}

function rotate90(image: Rgba): Rgba {
  const { data, width, height } = image;
  const next = new Uint8Array(data.length);
  const nextWidth = height;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const dst = (x * nextWidth + (height - 1 - y)) * 4;
      copyPixel(data, (y * width + x) * 4, next, dst);
    }
  }
  return { data: next, width: nextWidth, height: width };
}

function rotate180(image: Rgba): Rgba {
  const { data, width, height } = image;
  const next = new Uint8Array(data.length);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const dst = ((height - 1 - y) * width + (width - 1 - x)) * 4;
      copyPixel(data, (y * width + x) * 4, next, dst);
    }
  }
  return { data: next, width, height };
}

function rotate270(image: Rgba): Rgba {
  const { data, width, height } = image;
  const next = new Uint8Array(data.length);
  const nextWidth = height;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const dst = ((width - 1 - x) * nextWidth + y) * 4;
      copyPixel(data, (y * width + x) * 4, next, dst);
    }
  }
  return { data: next, width: nextWidth, height: width };
}

function flipHorizontal(image: Rgba): Rgba {
  const { data, width, height } = image;
  const next = new Uint8Array(data.length);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      copyPixel(data, (y * width + x) * 4, next, (y * width + (width - 1 - x)) * 4);
    }
  }
  return { data: next, width, height };
}

function flipVertical(image: Rgba): Rgba {
  const { data, width, height } = image;
  const next = new Uint8Array(data.length);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      copyPixel(data, (y * width + x) * 4, next, ((height - 1 - y) * width + x) * 4);
    }
  }
  return { data: next, width, height };
}

function bakeOrientation(image: Rgba, orientation: number): Rgba {
  if (orientation === 2) return flipHorizontal(image);
  if (orientation === 3) return rotate180(image);
  if (orientation === 4) return flipVertical(image);
  if (orientation === 5) return rotate90(flipHorizontal(image));
  if (orientation === 6) return rotate90(image);
  if (orientation === 7) return rotate270(flipHorizontal(image));
  if (orientation === 8) return rotate270(image);
  return image;
}

function fitPixels(image: Rgba): Rgba {
  const edge = Math.max(image.width, image.height);
  if (edge <= MAX_EDGE) return image;
  const scale = MAX_EDGE / edge;
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    const sy = Math.min(image.height - 1, Math.round((y + 0.5) / scale - 0.5));
    for (let x = 0; x < width; x += 1) {
      const sx = Math.min(image.width - 1, Math.round((x + 0.5) / scale - 0.5));
      copyPixel(image.data, (sy * image.width + sx) * 4, data, (y * width + x) * 4);
    }
  }
  return { data, width, height };
}

async function loadPixels(uri: string) {
  const bytes = await readJpegBytes(uri);
  const decoded = decodeJpeg(bytes, { useTArray: true, formatAsRGBA: true, tolerantDecoding: true });
  const upright = bakeOrientation({ data: decoded.data, width: decoded.width, height: decoded.height }, jpegOrientation(bytes));
  return fitPixels(upright);
}

async function savePixels(image: Rgba): Promise<EditedPhoto> {
  const encoded = encodeJpeg({ data: image.data, width: image.width, height: image.height }, 92);
  const dest = cacheFile('edit');
  dest.create({ overwrite: true });
  await dest.write(Buffer.from(encoded.data).toString('base64'), { encoding: EncodingType.Base64 });
  return { uri: readableImageUri(dest.uri), width: image.width, height: image.height };
}

/** Save a JPEG whose pixels match the preview, including camera orientation. */
export async function prepareWorkingPhoto(uri: string): Promise<EditedPhoto | null> {
  try {
    return await savePixels(await loadPixels(uri));
  } catch {
    return null;
  }
}

export async function rotatePhotoQuarter(uri: string): Promise<EditedPhoto | null> {
  try {
    return await savePixels(rotate90(await loadPixels(uri)));
  } catch {
    return null;
  }
}

export async function cropPhoto(
  uri: string,
  crop: { originX: number; originY: number; width: number; height: number },
): Promise<EditedPhoto | null> {
  try {
    const image = await loadPixels(uri);
    const originX = Math.max(0, Math.min(image.width - 1, Math.round(crop.originX)));
    const originY = Math.max(0, Math.min(image.height - 1, Math.round(crop.originY)));
    const width = Math.max(1, Math.min(image.width - originX, Math.round(crop.width)));
    const height = Math.max(1, Math.min(image.height - originY, Math.round(crop.height)));
    const data = new Uint8Array(width * height * 4);
    for (let y = 0; y < height; y += 1) {
      const src = ((originY + y) * image.width + originX) * 4;
      data.set(image.data.subarray(src, src + width * 4), y * width * 4);
    }
    return await savePixels({ data, width, height });
  } catch {
    return null;
  }
}

function clampByte(value: number) {
  return value < 0 ? 0 : value > 255 ? 255 : value;
}

function enhancePixels(data: Uint8Array, width: number, height: number) {
  const source = data.slice();
  const stride = width * 4;
  for (let y = 0; y < height; y += 1) {
    const row = y * stride;
    const above = (y > 0 ? y - 1 : y) * stride;
    const below = (y + 1 < height ? y + 1 : y) * stride;
    for (let x = 0; x < width; x += 1) {
      const index = row + x * 4;
      const left = row + (x > 0 ? x - 1 : x) * 4;
      const right = row + (x + 1 < width ? x + 1 : x) * 4;
      const up = above + x * 4;
      const down = below + x * 4;
      const sharpened = [0, 0, 0];
      for (let channel = 0; channel < 3; channel += 1) {
        const center = source[index + channel];
        const blur = (source[up + channel] + source[down + channel] + source[left + channel] + source[right + channel]) / 4;
        const clearer = center + (center - blur) * 0.5;
        sharpened[channel] = (clearer - 116) * 1.16 + 124;
      }
      const average = (sharpened[0] + sharpened[1] + sharpened[2]) / 3;
      data[index] = clampByte(average + (sharpened[0] - average) * 1.12);
      data[index + 1] = clampByte(average + (sharpened[1] - average) * 1.12);
      data[index + 2] = clampByte(average + (sharpened[2] - average) * 1.12);
    }
  }
}

export async function enhancePhoto(uri: string): Promise<EditedPhoto | null> {
  try {
    const image = await loadPixels(uri);
    enhancePixels(image.data, image.width, image.height);
    return await savePixels(image);
  } catch {
    return null;
  }
}
