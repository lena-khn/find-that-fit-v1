const ASPECTS = new Set(['free', '4:5', '1:1', '9:16']);
const MAX_BYTES = 15 * 1024 * 1024;

export function detectImage(bytes) {
  if (bytes.length < 12) return null;
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'image/png';
  if (bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  if (bytes.toString('ascii', 4, 8) === 'ftyp') {
    const brand = bytes.toString('ascii', 8, 12).toLowerCase();
    if (brand === 'heic' || brand === 'heix' || brand === 'heif' || brand === 'mif1' || brand === 'msf1') return 'image/heic';
  }
  return null;
}

export function assertUpload(bytes) {
  if (!bytes || bytes.length === 0) fail(400, 'empty_file');
  if (bytes.length > MAX_BYTES) fail(413, 'file_too_large');
  const type = detectImage(bytes);
  if (!type) fail(415, 'unsupported_type');
  return type;
}

export function parseEdit(body) {
  if (!body || typeof body !== 'object') fail(400, 'invalid_edit');
  const rotation = Number(body.rotation_deg ?? 0);
  if (!Number.isFinite(rotation)) fail(400, 'invalid_rotation');
  const fine = ((rotation % 360) + 360) % 360;
  const quarter = Math.round(fine / 90) * 90;
  const straight = fine - quarter;
  const wrappedStraight = straight > 180 ? straight - 360 : straight;
  if (wrappedStraight < -45.001 || wrappedStraight > 45.001) fail(400, 'straighten_out_of_range');
  const aspect = body.aspect ?? 'free';
  if (!ASPECTS.has(aspect)) fail(400, 'invalid_aspect');
  const crop = body.crop ?? { x: 0, y: 0, w: 1, h: 1 };
  for (const key of ['x', 'y', 'w', 'h']) {
    const value = Number(crop[key]);
    if (!Number.isFinite(value)) fail(400, 'invalid_crop');
    crop[key] = value;
  }
  if (crop.w <= 0 || crop.h <= 0) fail(400, 'invalid_crop');
  if (crop.x < -0.001 || crop.y < -0.001 || crop.x + crop.w > 1.001 || crop.y + crop.h > 1.001) fail(400, 'crop_out_of_bounds');
  return {
    rotation_deg: rotation,
    flip_h: Boolean(body.flip_h),
    crop: {
      x: clamp01(crop.x),
      y: clamp01(crop.y),
      w: Math.min(1, crop.w),
      h: Math.min(1, crop.h),
    },
    aspect,
    enhance: Boolean(body.enhance),
  };
}

export function assertCropSize(width, height) {
  if (width < 64 || height < 64) fail(422, 'crop_too_small');
}

export function fail(status, code) {
  const error = new Error(code);
  error.status = status;
  error.code = code;
  throw error;
}

function clamp01(value) {
  return Math.max(0, Math.min(1, value));
}
