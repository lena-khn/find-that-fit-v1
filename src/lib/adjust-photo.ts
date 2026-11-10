import { Buffer } from 'buffer';
import { EncodingType, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import { decode as decodeJpeg, encode as encodeJpeg } from '@/lib/jpeg-codec';
import { quarterFromExif } from '@/lib/adjust-tools';
import { readableImageUri } from '@/lib/local-image';
import { logPhotoStage } from '@/lib/photo-edit';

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

const MAX_EDGE = 2048;
const ENHANCE_TIMEOUT_MS = 10000;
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
  try {
    const response = await fetch(uri);
    if (response.ok) return new Uint8Array(await response.arrayBuffer());
  } catch (error) {
    last = error;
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

function fitPixels(image: Rgba, maxEdge = MAX_EDGE): Rgba {
  const edge = Math.max(image.width, image.height);
  if (edge <= maxEdge) return image;
  const scale = maxEdge / edge;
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

/** Native load applies the camera EXIF orientation, then saves pixels that are already upright. */
async function orientNative(uri: string): Promise<EditedPhoto | null> {
  try {
    const context = ImageManipulator.manipulate(uri, { maxWidth: MAX_EDGE, maxHeight: MAX_EDGE });
    const rendered = await context.renderAsync();
    const saved = await rendered.saveAsync({ compress: 0.92, format: SaveFormat.JPEG });
    logPhotoStage('orient-native', { width: saved.width, height: saved.height, orientation: 1 });
    return { uri: readableImageUri(saved.uri), width: saved.width, height: saved.height };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.warn('[photo] native orient failed', message);
    logPhotoStage('orient-native-failed', { message });
    return null;
  }
}

/** Quarter turns implied by a JPEG EXIF tag. 6 and 5 are 90° clockwise, 8 and 7 are 90° counter-clockwise. */
export async function readDisplayQuarter(uri: string): Promise<number> {
  try {
    const bytes = await readJpegBytes(uri);
    return quarterFromExif(jpegOrientation(bytes));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.warn('[photo] exif read failed', message);
    return 0;
  }
}

/** Orient once, strip the EXIF tag, and cap the long side at 2048. */
export async function prepareWorkingPhoto(uri: string): Promise<EditedPhoto | null> {
  const native = await orientNative(uri);
  if (native) return native;
  try {
    const bytes = await readJpegBytes(uri);
    const orientation = jpegOrientation(bytes);
    const decoded = decodeJpeg(bytes, { useTArray: true, formatAsRGBA: true, tolerantDecoding: true });
    logPhotoStage('orient-load', {
      orientation,
      width: decoded.width,
      height: decoded.height,
      rotation_deg: 0,
      flip_h: false,
      enhance: false,
    });
    const upright = fitPixels(
      bakeOrientation({ data: decoded.data, width: decoded.width, height: decoded.height }, orientation),
    );
    logPhotoStage('orient-stripped', { orientation: 1, width: upright.width, height: upright.height });
    return await savePixels(upright);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.warn('[photo] prepare failed', message);
    logPhotoStage('prepare-failed', { message });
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

/**
 * Clarity pass from the original pixels. Detail comes back, midtones lift a little,
 * and saturation stays within +8%. Shadows are not pushed darker.
 */
async function enhancePreview(image: Rgba, expired: () => boolean) {
  const { data, width, height } = image;
  const source = data.slice();
  const stride = width * 4;
  for (let y = 0; y < height; y += 1) {
    if ((y & 31) === 0) {
      if (expired()) return;
      await Promise.resolve();
    }
    const row = y * stride;
    const above = (y > 0 ? y - 1 : y) * stride;
    const below = (y + 1 < height ? y + 1 : y) * stride;
    for (let x = 0; x < width; x += 1) {
      const index = row + x * 4;
      const left = row + (x > 0 ? x - 1 : x) * 4;
      const right = row + (x + 1 < width ? x + 1 : x) * 4;
      const up = above + x * 4;
      const down = below + x * 4;
      const clearer = [0, 0, 0];
      for (let channel = 0; channel < 3; channel += 1) {
        const center = source[index + channel];
        const blur = (source[up + channel] + source[down + channel] + source[left + channel] + source[right + channel]) / 4;
        const detailed = center + (center - blur) * 0.65;
        const lift = 10 * (1 - Math.abs(detailed - 128) / 128);
        clearer[channel] = detailed + lift;
      }
      const average = (clearer[0] + clearer[1] + clearer[2]) / 3;
      data[index] = clampByte(average + (clearer[0] - average) * 1.08);
      data[index + 1] = clampByte(average + (clearer[1] - average) * 1.08);
      data[index + 2] = clampByte(average + (clearer[2] - average) * 1.08);
    }
  }
}

function sampleBilinear(image: Rgba, sx: number, sy: number, channel: number) {
  const x0 = Math.floor(sx);
  const y0 = Math.floor(sy);
  const x1 = x0 + 1;
  const y1 = y0 + 1;
  const tx = sx - x0;
  const ty = sy - y0;
  const at = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= image.width || y >= image.height) return 0;
    return image.data[(y * image.width + x) * 4 + channel];
  };
  const top = at(x0, y0) * (1 - tx) + at(x1, y0) * tx;
  const bottom = at(x0, y1) * (1 - tx) + at(x1, y1) * tx;
  return top * (1 - ty) + bottom * ty;
}

function rotateTo(image: Rgba, degrees: number): Rgba {
  const wrapped = ((degrees % 360) + 360) % 360;
  const right = Math.round(wrapped / 90) * 90;
  if (Math.abs(wrapped - right) < 0.4) {
    const turns = ((Math.round(right / 90) % 4) + 4) % 4;
    if (turns === 1) return rotate90(image);
    if (turns === 2) return rotate180(image);
    if (turns === 3) return rotate270(image);
    return image;
  }
  const rad = (wrapped * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const boundW = Math.max(1, Math.ceil(Math.abs(image.width * cos) + Math.abs(image.height * sin)));
  const boundH = Math.max(1, Math.ceil(Math.abs(image.width * sin) + Math.abs(image.height * cos)));
  const data = new Uint8Array(boundW * boundH * 4);
  const cx = (image.width - 1) / 2;
  const cy = (image.height - 1) / 2;
  const ocx = (boundW - 1) / 2;
  const ocy = (boundH - 1) / 2;
  for (let y = 0; y < boundH; y += 1) {
    for (let x = 0; x < boundW; x += 1) {
      const dx = x - ocx;
      const dy = y - ocy;
      const sx = cos * dx + sin * dy + cx;
      const sy = -sin * dx + cos * dy + cy;
      const dst = (y * boundW + x) * 4;
      for (let channel = 0; channel < 4; channel += 1) data[dst + channel] = clampByte(sampleBilinear(image, sx, sy, channel));
    }
  }
  return { data, width: boundW, height: boundH };
}

function cropNormalized(image: Rgba, crop: { x: number; y: number; w: number; h: number }): Rgba {
  const left = Math.max(0, Math.min(image.width - 1, Math.floor(crop.x * image.width)));
  const top = Math.max(0, Math.min(image.height - 1, Math.floor(crop.y * image.height)));
  const width = Math.max(1, Math.min(image.width - left, Math.round(crop.w * image.width)));
  const height = Math.max(1, Math.min(image.height - top, Math.round(crop.h * image.height)));
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    const src = ((top + y) * image.width + left) * 4;
    data.set(image.data.subarray(src, src + width * 4), y * width * 4);
  }
  return { data, width, height };
}

/** Rotate, crop, then enhance the original once. Used when the photo server cannot render. */
export async function renderEditLocal(
  uri: string,
  edit: { rotation_deg: number; crop: { x: number; y: number; w: number; h: number }; enhance: boolean },
): Promise<EditedPhoto | null> {
  try {
    let image = fitPixels(await loadPixels(uri), 1600);
    image = rotateTo(image, edit.rotation_deg);
    image = cropNormalized(image, edit.crop);
    if (edit.enhance) await enhancePreview(image, () => false);
    return await savePixels(image);
  } catch {
    return null;
  }
}

export async function enhancePhoto(uri: string): Promise<EditedPhoto | null> {
  const started = Date.now();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
  }, ENHANCE_TIMEOUT_MS);
  try {
    const bytes = await readJpegBytes(uri);
    const orientation = jpegOrientation(bytes);
    const image = fitPixels(await loadPixels(uri), 960);
    logPhotoStage('enhance-preview', {
      orientation,
      width: image.width,
      height: image.height,
      enhance: true,
      elapsed_ms: Date.now() - started,
    });
    await enhancePreview(image, () => timedOut || Date.now() - started > ENHANCE_TIMEOUT_MS);
    if (timedOut || Date.now() - started > ENHANCE_TIMEOUT_MS) return null;
    return await savePixels(image);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
