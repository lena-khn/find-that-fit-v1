import sharp from 'sharp';

import { aspectError, inscribedOrigin, inscribedSize, isRightAngle, normalizeDegrees, pixelCrop, rotatedBounds, snapAspect } from './geometry.js';
import { autoLevelsLuma, bilateral, claheL, extractRect, flipHorizontal, rotateLanczos, rotateRightAngle, saturate, unsharp } from './pixels.js';
import { assertCropSize, fail } from './validate.js';

const MAX_EDGE = 2048;

export async function renderPixels(original, edit) {
  const oriented = await orient(original);
  let image = oriented;
  if (edit.flip_h) image = flipHorizontal(image);
  image = rotateImage(image, edit.rotation_deg);
  if (!isRightAngle(edit.rotation_deg)) image = cropInscribed(image, edit.rotation_deg, oriented.width, oriented.height);
  const cropped = applyCrop(image, edit);
  assertCropSize(cropped.width, cropped.height);
  if (aspectError(cropped.width, cropped.height, edit.aspect) > 1) fail(422, 'aspect_mismatch');

  const colour = edit.enhance ? await capLongestSide(bilateral(cropped)) : cropped;
  let edited = cropped;
  if (edit.enhance) edited = await upscaleIfSmall(enhance(cropped));
  edited = await capLongestSide(edited);
  return { image: edited, colour, width: edited.width, height: edited.height };
}

export async function renderEdit(original, edit) {
  const raster = await renderPixels(original, edit);
  const [edited, colour] = await Promise.all([encodeJpeg(raster.image), encodeJpeg(raster.colour)]);
  return { edited, colour, width: raster.width, height: raster.height };
}

async function orient(original) {
  const { data, info } = await sharp(original, { failOn: 'none' }).rotate().removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height, channels: info.channels };
}

function rotateImage(image, degrees) {
  const wrapped = normalizeDegrees(degrees);
  if (isRightAngle(wrapped)) return rotateRightAngle(image, wrapped);
  return rotateLanczos(image, wrapped);
}

function cropInscribed(image, degrees, sourceWidth, sourceHeight) {
  const bounds = rotatedBounds(sourceWidth, sourceHeight, degrees);
  const size = inscribedSize(sourceWidth, sourceHeight, degrees);
  const origin = inscribedOrigin(
    { width: image.width, height: image.height },
    { width: Math.min(size.width, image.width), height: Math.min(size.height, image.height) },
  );
  const width = Math.min(size.width, image.width - origin.left);
  const height = Math.min(size.height, image.height - origin.top);
  if (bounds.width < 1 || bounds.height < 1) return image;
  return extractRect(image, { left: origin.left, top: origin.top, width, height });
}

function applyCrop(image, edit) {
  const pixels = pixelCrop(edit.crop, image.width, image.height);
  const snapped = snapAspect(pixels, edit.aspect, image.width, image.height);
  assertCropSize(snapped.width, snapped.height);
  return extractRect(image, snapped);
}

function enhance(image) {
  const denoised = bilateral(image);
  const leveled = autoLevelsLuma(denoised);
  const contrasted = claheL(leveled);
  const sharp = unsharp(contrasted);
  return saturate(sharp, 0.08);
}

async function upscaleIfSmall(image) {
  const short = Math.min(image.width, image.height);
  const long = Math.max(image.width, image.height);
  if (short >= 800) return image;
  const scale = Math.min(2, MAX_EDGE / long);
  if (scale <= 1.01) return image;
  return resize(image, scale, 'lanczos3');
}

async function capLongestSide(image) {
  const long = Math.max(image.width, image.height);
  if (long <= MAX_EDGE) return image;
  return resize(image, MAX_EDGE / long, 'lanczos3');
}

async function resize(image, scale, kernel) {
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));
  const { data, info } = await sharp(image.data, {
    raw: { width: image.width, height: image.height, channels: image.channels },
  })
    .resize(width, height, { kernel, fit: 'fill' })
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height, channels: info.channels };
}

async function encodeJpeg(image) {
  return sharp(image.data, { raw: { width: image.width, height: image.height, channels: image.channels } })
    .jpeg({ quality: 90, mozjpeg: true, chromaSubsampling: '4:4:4' })
    .toBuffer();
}
