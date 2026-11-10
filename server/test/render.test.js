import assert from 'node:assert/strict';
import test from 'node:test';
import sharp from 'sharp';

import { renderEdit, renderPixels } from '../src/render.js';
import { createService } from '../src/service.js';
import { createLocalStorage } from '../src/storage.js';
import { parseEdit } from '../src/validate.js';

const full = { x: 0, y: 0, w: 1, h: 1 };

test('EXIF orientation 6 is turned upright and the original EXIF is not required to view it', async () => {
  const width = 128;
  const height = 64;
  const raw = Buffer.alloc(width * height * 3);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const offset = (y * width + x) * 3;
      raw[offset] = x < width / 2 ? 220 : 10;
      raw[offset + 1] = 0;
      raw[offset + 2] = x < width / 2 ? 10 : 220;
    }
  }
  const tagged = await sharp(raw, { raw: { width, height, channels: 3 } })
    .jpeg({ quality: 100, chromaSubsampling: '4:4:4' })
    .withMetadata({ orientation: 6 })
    .toBuffer();
  const raster = await renderPixels(tagged, edit({ rotation_deg: 0 }));
  assert.equal(raster.width, height);
  assert.equal(raster.height, width);
  const at = (x, y) => {
    const offset = (y * raster.image.width + x) * raster.image.channels;
    return [raster.image.data[offset], raster.image.data[offset + 2]];
  };
  const top = at(2, 2);
  const lower = at(2, 100);
  assert.ok(top[0] > 180 && top[1] < 80, `expected the left strip on top, got ${top}`);
  assert.ok(lower[0] < 80 && lower[1] > 180, `expected the right strip below, got ${lower}`);
  const rendered = await renderEdit(tagged, edit({ rotation_deg: 0 }));
  const exif = await sharp(rendered.edited).metadata();
  assert.ok(!exif.orientation || exif.orientation === 1);
});

test('a 90° rotation round trip returns the same pixels', async () => {
  const width = 64;
  const height = 64;
  const raw = Buffer.alloc(width * height * 3);
  for (let i = 0; i < raw.length; i += 1) raw[i] = (i * 17) % 251;
  const source = await sharp(raw, { raw: { width, height, channels: 3 } }).png().toBuffer();
  let current = source;
  for (let turn = 0; turn < 4; turn += 1) {
    const rendered = await renderPixels(current, edit({ rotation_deg: 90 }));
    current = await sharp(rendered.image.data, {
      raw: { width: rendered.image.width, height: rendered.image.height, channels: rendered.image.channels },
    })
      .png()
      .toBuffer();
  }
  const back = await sharp(current).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  assert.equal(back.info.width, width);
  assert.equal(back.info.height, height);
  assert.equal(back.data.length, raw.length);
  for (let i = 0; i < raw.length; i += 1) assert.equal(back.data[i], raw[i]);
});

test('the crop is taken from the image after it has been rotated', async () => {
  const width = 160;
  const height = 80;
  const raw = Buffer.alloc(width * height * 3, 255);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width / 2; x += 1) raw[(y * width + x) * 3] = 0;
  }
  const source = await sharp(raw, { raw: { width, height, channels: 3 } }).png().toBuffer();
  const rendered = await renderPixels(source, edit({ rotation_deg: 90, crop: { x: 0, y: 0, w: 1, h: 0.5 } }));
  assert.equal(rendered.width, 80);
  assert.equal(rendered.height, 80);
  const data = rendered.image.data;
  for (let i = 0; i < data.length; i += 3) {
    assert.equal(data[i], 0);
    assert.equal(data[i + 1], 255);
    assert.equal(data[i + 2], 255);
  }
});

test('render is cached for the same photo and edit state', async () => {
  const storage = createLocalStorage({ PHOTO_DATA_DIR: 'data/test-cache', PHOTO_PUBLIC_BASE: 'http://photo.test', PHOTO_SIGNING_SECRET: 'test' });
  const service = createService(storage);
  const png = await sharp({ create: { width: 128, height: 128, channels: 3, background: { r: 20, g: 140, b: 90 } } }).png().toBuffer();
  const saved = await service.saveOriginal(png, 'image/png');
  const state = edit({ rotation_deg: 90, enhance: false, aspect: '1:1', crop: { x: 0.1, y: 0.1, w: 0.8, h: 0.8 } });
  const first = await service.render(saved.photo_id, parseEdit(state));
  const second = await service.render(saved.photo_id, parseEdit(state));
  assert.equal(second.edited_url, first.edited_url);
  assert.equal(second.width, first.width);
  assert.equal(second.height, first.height);
  assert.ok(Math.abs(first.width - first.height) <= 1);
});

function edit(overrides) {
  return {
    rotation_deg: 0,
    flip_h: false,
    crop: full,
    aspect: 'free',
    enhance: false,
    ...overrides,
  };
}
