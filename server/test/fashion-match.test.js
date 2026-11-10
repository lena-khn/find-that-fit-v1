import assert from 'node:assert/strict';
import test from 'node:test';
import sharp from 'sharp';

import { detectFashion } from '../src/fashion-detect.js';
import { describeCrop } from '../src/fashion-embed.js';
import { resolveParts } from '../src/fashion-parts.js';

const box = { x: 0.2, y: 0.12, w: 0.5, h: 0.7 };

test('a crop embedding matches the same colour and separates a different one', async () => {
  const red = await swatch(180, 40, 40);
  const redAgain = await swatch(176, 42, 38);
  const blue = await swatch(40, 70, 170);
  const stripes = await stripesImage();
  const solid = await describeCrop(red);
  const close = await describeCrop(redAgain);
  const other = await describeCrop(blue);
  const pattern = await describeCrop(stripes);
  assert.equal(solid.embedding.length, 32);
  assert.ok(dot(solid.embedding, close.embedding) > dot(solid.embedding, other.embedding));
  assert.equal(solid.color, 'red');
  assert.equal(solid.pattern, 'solid');
  assert.equal(pattern.pattern, 'striped');
});

test('part boxes stay inside the garment', () => {
  const parts = resolveParts('shirt', box, [{ part: 'neckline', box: { x: 0.3, y: 0.12, w: 0.2, h: 0.08 } }]);
  assert.deepEqual(parts.map((part) => part.part), ['neckline', 'sleeves', 'bodice', 'hem']);
  const neckline = parts.find((part) => part.part === 'neckline');
  assert.equal(neckline.box.y, 0.12);
  for (const part of parts) {
    assert.ok(part.box.x >= box.x - 0.001);
    assert.ok(part.box.y >= box.y - 0.001);
    assert.ok(part.box.x + part.box.w <= box.x + box.w + 0.001);
    assert.ok(part.box.y + part.box.h <= box.y + box.h + 0.001);
  }
  assert.deepEqual(resolveParts('heels', box).map((part) => part.part), []);
});

test('failure cases keep fashion and drop everything else', async () => {
  const image = await sharp({ create: { width: 320, height: 420, channels: 3, background: { r: 180, g: 40, b: 40 } } }).jpeg().toBuffer();
  const none = await detectFashion(image, proposals([]));
  assert.equal(none.items.length, 0);

  const busy = await detectFashion(image, proposals([
    { label: 'chair', confidence: 0.99, box },
    { label: 'pizza', confidence: 0.9, box: { x: 0.6, y: 0.6, w: 0.2, h: 0.2 } },
    { label: 'shirt', confidence: 0.9, box },
  ], ['shirt']));
  assert.deepEqual(busy.items.map((item) => item.category), ['shirt']);

  const screenshot = await detectFashion(image, proposals([
    { label: 'screen', confidence: 0.95, box: { x: 0.05, y: 0.05, w: 0.9, h: 0.9 } },
    { label: 'dress', confidence: 0.88, box },
  ], ['dress']));
  assert.deepEqual(screenshot.items.map((item) => item.category), ['dress']);
  assert.ok(screenshot.items[0].embedding.length >= 8);
  assert.ok(screenshot.items[0].parts.some((part) => part.part === 'hem'));

  const occluded = await detectFashion(image, proposals([{ label: 'shirt', confidence: 0.4, box }], ['shirt']));
  assert.equal(occluded.items.length, 0);

  const overlap = await detectFashion(image, proposals([
    { label: 'shirt', confidence: 0.9, box: { x: 0.2, y: 0.08, w: 0.5, h: 0.36 } },
    { label: 'skirt', confidence: 0.86, box: { x: 0.22, y: 0.4, w: 0.48, h: 0.46 } },
  ], ['shirt', 'skirt']));
  assert.deepEqual(overlap.items.map((item) => item.category).sort(), ['shirt', 'skirt']);
});

function proposals(rows, allowed = []) {
  return {
    async propose() {
      return rows;
    },
    async verify(_crop, category) {
      if (!allowed.includes(category)) return { is_fashion: false, category: 'none', confidence: 0.2 };
      return {
        is_fashion: true,
        category,
        confidence: 0.9,
        attributes: { pattern: 'solid', material: 'cotton', sleeve: 'short', length: 'regular' },
      };
    },
  };
}

function dot(left, right) {
  return left.reduce((sum, value, index) => sum + value * right[index], 0);
}

async function swatch(r, g, b) {
  return sharp({ create: { width: 64, height: 64, channels: 3, background: { r, g, b } } }).jpeg().toBuffer();
}

async function stripesImage() {
  const width = 64;
  const height = 64;
  const data = Buffer.alloc(width * height * 3);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const shade = Math.floor(x / 4) % 2 === 0 ? 20 : 230;
      const index = (y * width + x) * 3;
      data[index] = shade;
      data[index + 1] = shade;
      data[index + 2] = shade;
    }
  }
  return sharp(data, { raw: { width, height, channels: 3 } }).jpeg().toBuffer();
}
