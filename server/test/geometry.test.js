import assert from 'node:assert/strict';
import test from 'node:test';

import { aspectError, inscribedSize, pixelCrop, snapAspect } from '../src/geometry.js';
import { assertCropSize } from '../src/validate.js';
import { rotateRightAngle } from '../src/pixels.js';

test('four 90° rotations return the same pixels', () => {
  const width = 6;
  const height = 4;
  const channels = 3;
  const data = new Uint8Array(width * height * channels);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const offset = (y * width + x) * channels;
      data[offset] = x * 40;
      data[offset + 1] = y * 60;
      data[offset + 2] = x + y * 10;
    }
  }
  let image = { data, width, height, channels };
  for (let turn = 0; turn < 4; turn += 1) image = rotateRightAngle(image, 90);
  assert.equal(image.width, width);
  assert.equal(image.height, height);
  assert.deepEqual(image.data, data);
});

test('a normalized crop maps onto the rotated pixels', () => {
  const width = 4;
  const height = 2;
  const channels = 3;
  const data = new Uint8Array([
    200, 0, 0, 200, 0, 0, 0, 0, 200, 0, 0, 200,
    200, 0, 0, 200, 0, 0, 0, 0, 200, 0, 0, 200,
  ]);
  const rotated = rotateRightAngle({ data, width, height, channels }, 90);
  assert.deepEqual([rotated.width, rotated.height], [2, 4]);
  const crop = pixelCrop({ x: 0, y: 0, w: 0.5, h: 1 }, rotated.width, rotated.height);
  assert.deepEqual(crop, { left: 0, top: 0, width: 1, height: 4 });
  const column = [];
  for (let y = 0; y < crop.height; y += 1) {
    const offset = ((crop.top + y) * rotated.width + crop.left) * channels;
    column.push([rotated.data[offset], rotated.data[offset + 1], rotated.data[offset + 2]]);
  }
  assert.deepEqual(column, [
    [200, 0, 0],
    [200, 0, 0],
    [0, 0, 200],
    [0, 0, 200],
  ]);
});

test('fixed aspect ratios land within one pixel', () => {
  const snapped = snapAspect({ left: 0, top: 0, width: 101, height: 80 }, '4:5', 200, 200);
  assert.ok(aspectError(snapped.width, snapped.height, '4:5') <= 1);
  const square = snapAspect({ left: 2, top: 2, width: 90, height: 70 }, '1:1', 200, 200);
  assert.ok(aspectError(square.width, square.height, '1:1') <= 1);
  const portrait = snapAspect({ left: 0, top: 0, width: 120, height: 300 }, '9:16', 400, 400);
  assert.ok(aspectError(portrait.width, portrait.height, '9:16') <= 1);
});

test('a crop smaller than 64 px is rejected', () => {
  assert.throws(() => assertCropSize(63, 80), (error) => error.status === 422 && error.code === 'crop_too_small');
  assert.doesNotThrow(() => assertCropSize(64, 64));
});

test('a fine rotation keeps an inscribed rectangle inside the canvas', () => {
  const size = inscribedSize(200, 100, 20);
  assert.ok(size.width < 200 + 100);
  assert.ok(size.width > 50);
  assert.ok(size.height > 40);
  assert.deepEqual(inscribedSize(80, 40, 90), { width: 40, height: 80 });
  assert.deepEqual(inscribedSize(80, 40, 180), { width: 80, height: 40 });
});
