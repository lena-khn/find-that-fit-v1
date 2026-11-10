const RATIOS = {
  '4:5': 4 / 5,
  '1:1': 1,
  '9:16': 9 / 16,
};

export function normalizeDegrees(degrees) {
  const value = Number(degrees);
  if (!Number.isFinite(value)) return 0;
  let wrapped = value % 360;
  if (wrapped < 0) wrapped += 360;
  return wrapped;
}

export function isRightAngle(degrees) {
  const wrapped = normalizeDegrees(degrees);
  return Math.abs(wrapped - Math.round(wrapped / 90) * 90) < 1e-6;
}

/** Bounding box of a width×height image rotated about its centre. */
export function rotatedBounds(width, height, degrees) {
  const rad = (normalizeDegrees(degrees) * Math.PI) / 180;
  const cos = Math.abs(Math.cos(rad));
  const sin = Math.abs(Math.sin(rad));
  return {
    width: Math.max(1, Math.ceil(width * cos + height * sin - 1e-9)),
    height: Math.max(1, Math.ceil(width * sin + height * cos - 1e-9)),
  };
}

/**
 * Largest axis-aligned rectangle inside a rotated rectangle.
 * For a right angle this is the rotated image itself.
 */
export function inscribedSize(width, height, degrees) {
  const wrapped = normalizeDegrees(degrees);
  if (isRightAngle(wrapped)) {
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
  let cropWidth;
  let cropHeight;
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
  return {
    width: Math.max(1, Math.floor(cropWidth)),
    height: Math.max(1, Math.floor(cropHeight)),
  };
}

export function inscribedOrigin(bounds, inscribed) {
  return {
    left: Math.max(0, Math.floor((bounds.width - inscribed.width) / 2)),
    top: Math.max(0, Math.floor((bounds.height - inscribed.height) / 2)),
  };
}

/** left/top floor, width/height round, then clamp inside the image. */
export function pixelCrop(norm, width, height) {
  const left = clamp(Math.floor(norm.x * width), 0, Math.max(0, width - 1));
  const top = clamp(Math.floor(norm.y * height), 0, Math.max(0, height - 1));
  let cropWidth = Math.round(norm.w * width);
  let cropHeight = Math.round(norm.h * height);
  cropWidth = clamp(cropWidth, 1, width - left);
  cropHeight = clamp(cropHeight, 1, height - top);
  return { left, top, width: cropWidth, height: cropHeight };
}

export function snapAspect(pixel, aspect, boundsWidth, boundsHeight) {
  if (aspect === 'free' || !RATIOS[aspect]) return pixel;
  const ratio = RATIOS[aspect];
  let width = pixel.width;
  let height = pixel.height;
  if (width / height > ratio) width = Math.max(1, Math.round(height * ratio));
  else height = Math.max(1, Math.round(width / ratio));
  width = Math.min(width, boundsWidth - pixel.left, pixel.width);
  height = Math.min(height, boundsHeight - pixel.top, pixel.height);
  for (let step = 0; step < 4; step += 1) {
    const widthError = Math.abs(width - height * ratio);
    const heightError = Math.abs(height - width / ratio);
    if (widthError <= 1 || heightError <= 1) break;
    if (width / height > ratio) width -= 1;
    else height -= 1;
  }
  return { left: pixel.left, top: pixel.top, width: Math.max(1, width), height: Math.max(1, height) };
}

export function aspectError(width, height, aspect) {
  if (aspect === 'free' || !RATIOS[aspect]) return 0;
  const ratio = RATIOS[aspect];
  return Math.min(Math.abs(width - height * ratio), Math.abs(height - width / ratio));
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}
