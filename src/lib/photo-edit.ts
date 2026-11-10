import type { CropRect } from '@/lib/adjust-photo';

export type PhotoAspect = 'free' | '4:5' | '1:1' | '9:16';

export type PhotoEdit = {
  rotation_deg: number;
  flip_h: boolean;
  crop: { x: number; y: number; w: number; h: number };
  aspect: PhotoAspect;
  enhance: boolean;
};

export function rotationDegrees(quarterTurns: number, straighten: number) {
  const turns = ((quarterTurns % 4) + 4) % 4;
  return normalize(turns * 90 + straighten);
}

export function logPhotoStage(stage: string, detail: Record<string, unknown>) {
  console.info(`[photo] ${stage}`, detail);
}

/** Largest upright rectangle inside a photo rotated about its centre. */
export function visibleSize(width: number, height: number, degrees: number) {
  const wrapped = normalize(degrees);
  const nearest = Math.round(wrapped / 90) * 90;
  if (Math.abs(wrapped - nearest) < 1e-6) {
    const turns = Math.round(wrapped / 90) % 4;
    return turns % 2 === 0 ? { width, height } : { width: height, height: width };
  }
  let acute = wrapped % 180;
  if (acute > 90) acute = 180 - acute;
  const rad = (acute * Math.PI) / 180;
  const sin = Math.sin(rad);
  const cos = Math.cos(rad);
  const widthIsLonger = width >= height;
  const sideLong = widthIsLonger ? width : height;
  const sideShort = widthIsLonger ? height : width;
  let cropWidth: number;
  let cropHeight: number;
  if (sideShort <= 2 * sin * cos * sideLong || Math.abs(sin - cos) < 1e-10) {
    const half = 0.5 * sideShort;
    if (widthIsLonger) {
      cropWidth = half / sin;
      cropHeight = half / cos;
    } else {
      cropWidth = half / cos;
      cropHeight = half / sin;
    }
  } else {
    const cos2 = cos * cos - sin * sin;
    cropWidth = (width * cos - height * sin) / cos2;
    cropHeight = (height * cos - width * sin) / cos2;
  }
  return { width: Math.max(1, cropWidth), height: Math.max(1, cropHeight) };
}

/** Crop frame on the stage, as 0..1 of the rotated photo inside its letterbox. */
export function normalizedCrop(frame: CropRect, stageW: number, stageH: number, imageW: number, imageH: number) {
  if (stageW <= 0 || stageH <= 0 || imageW <= 0 || imageH <= 0 || frame.w <= 1 || frame.h <= 1) {
    return { x: 0, y: 0, w: 1, h: 1 };
  }
  const fit = Math.min(stageW / imageW, stageH / imageH);
  const boxW = imageW * fit;
  const boxH = imageH * fit;
  const boxX = (stageW - boxW) / 2;
  const boxY = (stageH - boxH) / 2;
  const left = clamp((frame.x - boxX) / boxW);
  const top = clamp((frame.y - boxY) / boxH);
  const right = clamp((frame.x + frame.w - boxX) / boxW);
  const bottom = clamp((frame.y + frame.h - boxY) / boxH);
  const w = Math.max(0.01, right - left);
  const h = Math.max(0.01, bottom - top);
  return { x: left, y: top, w: Math.min(w, 1 - left), h: Math.min(h, 1 - top) };
}

export function letterbox(stageW: number, stageH: number, imageW: number, imageH: number) {
  const fit = Math.min(stageW / imageW, stageH / imageH);
  const width = imageW * fit;
  const height = imageH * fit;
  return { x: (stageW - width) / 2, y: (stageH - height) / 2, width, height };
}

/** Crop frame in stage pixels, sitting on the rotated photo. ratio is width / height, or null for free. */
export function cropFrame(stageW: number, stageH: number, imageW: number, imageH: number, ratio: number | null) {
  const box = letterbox(stageW, stageH, imageW, imageH);
  if (box.width < 2 || box.height < 2) return { x: 0, y: 0, w: stageW, h: stageH };
  if (!ratio) {
    const insetX = box.width * 0.06;
    const insetY = box.height * 0.06;
    return { x: box.x + insetX, y: box.y + insetY, w: box.width - insetX * 2, h: box.height - insetY * 2 };
  }
  const inset = Math.min(box.width, box.height) * 0.04;
  const maxW = Math.max(1, box.width - inset * 2);
  const maxH = Math.max(1, box.height - inset * 2);
  let w = maxW;
  let h = w / ratio;
  if (h > maxH) {
    h = maxH;
    w = h * ratio;
  }
  return { x: box.x + (box.width - w) / 2, y: box.y + (box.height - h) / 2, w, h };
}

function normalize(degrees: number) {
  let wrapped = degrees % 360;
  if (wrapped < 0) wrapped += 360;
  return wrapped;
}

function clamp(value: number) {
  return Math.max(0, Math.min(1, value));
}
