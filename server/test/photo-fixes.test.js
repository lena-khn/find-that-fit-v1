import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import test from 'node:test';
import sharp from 'sharp';

import { renderEdit, renderPixels } from '../src/render.js';
import { createService } from '../src/service.js';
import { createLocalStorage } from '../src/storage.js';

const full = { x: 0, y: 0, w: 1, h: 1 };
const evidence = 'evidence';
mkdirSync(evidence, { recursive: true });

test('four quarter turns of the same original return the original pixels', async () => {
  const source = await paint(128, 96, (x, y) => [x * 2, y * 2, 40]);
  const upright = await renderPixels(source.bytes, edit({ rotation_deg: 0 }));
  const turned = await renderPixels(source.bytes, edit({ rotation_deg: 360 }));
  assert.deepEqual(Buffer.from(turned.image.data), Buffer.from(upright.image.data));
  let current = source.bytes;
  for (let turn = 0; turn < 4; turn += 1) {
    const rendered = await renderPixels(current, edit({ rotation_deg: 90 }));
    current = await sharp(rendered.image.data, {
      raw: { width: rendered.image.width, height: rendered.image.height, channels: rendered.image.channels },
    })
      .png()
      .toBuffer();
  }
  const back = await sharp(current).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const start = await sharp(source.bytes).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  assert.equal(back.info.width, start.info.width);
  assert.equal(back.info.height, start.info.height);
  assert.deepEqual(Buffer.from(back.data), Buffer.from(start.data));
});

test('phone photos with EXIF come out upright and the tag is stripped', async () => {
  const iphone = await taggedPhoto(160, 90, 6, (x, y, width) => (x < width / 2 ? [220, 20, 20] : [20, 20, 220]));
  const android = await taggedPhoto(120, 80, 8, (x, y, width) => (x < width / 2 ? [20, 180, 40] : [230, 210, 40]));
  const portrait = await taggedPhoto(80, 140, 1, (x, y, height) => (y < height / 2 ? [240, 180, 40] : [40, 80, 160]));
  const landscape = await taggedPhoto(140, 80, 1, (x, y, width) => (x < width / 2 ? [80, 80, 80] : [200, 200, 200]));

  const iphoneOut = await renderPixels(iphone.bytes, edit({ rotation_deg: 0 }));
  const androidOut = await renderPixels(android.bytes, edit({ rotation_deg: 0 }));
  const portraitOut = await renderPixels(portrait.bytes, edit({ rotation_deg: 0 }));
  const landscapeOut = await renderPixels(landscape.bytes, edit({ rotation_deg: 0 }));

  assert.equal(iphoneOut.width, 90);
  assert.equal(iphoneOut.height, 160);
  assert.ok(channel(iphoneOut, 4, 4, 0) > 180, 'iPhone orientation 6 keeps the left strip on top');
  assert.equal(androidOut.width, 80);
  assert.equal(androidOut.height, 120);
  assert.ok(channel(androidOut, 4, androidOut.height - 6, 1) > 140, 'Android orientation 8 keeps the left strip at the bottom');
  assert.equal(portraitOut.width, 80);
  assert.equal(portraitOut.height, 140);
  assert.equal(landscapeOut.width, 140);
  assert.equal(landscapeOut.height, 80);

  await sharp(iphone.bytes).png().toFile(`${evidence}/rotate-exif-before.png`);
  await writeRaster(iphoneOut, `${evidence}/rotate-exif-after.png`);
  await writeRaster(await renderPixels(landscape.bytes, edit({ rotation_deg: 0 })), `${evidence}/rotate-landscape-before.png`);
  await writeRaster(await renderPixels(landscape.bytes, edit({ rotation_deg: 90 })), `${evidence}/rotate-landscape-after.png`);

  for (const bytes of [iphone.bytes, android.bytes, portrait.bytes, landscape.bytes]) {
    const rendered = await renderEdit(bytes, edit({ rotation_deg: 0 }));
    const meta = await sharp(rendered.edited).metadata();
    assert.ok(!meta.orientation || meta.orientation === 1);
  }
});

test('a crop made after rotation uses the rotated frame', async () => {
  const source = await paint(160, 80, (x, y, width) => (x < width / 2 ? [0, 255, 255] : [255, 0, 0]));
  const rendered = await renderPixels(source.bytes, edit({ rotation_deg: 90, crop: { x: 0, y: 0, w: 1, h: 0.5 } }));
  assert.equal(rendered.width, 80);
  assert.equal(rendered.height, 80);
  assert.ok(channel(rendered, 4, 4, 0) < 20);
  assert.ok(channel(rendered, 4, 4, 1) > 200);
  await writeRaster(await renderPixels(source.bytes, edit({ rotation_deg: 0 })), `${evidence}/crop-before.png`);
  await writeRaster(rendered, `${evidence}/crop-after-rotation.png`);
});

test('enhance on the original twice matches one pass and does not stack', async () => {
  const source = await paint(128, 96, (x) => (x < 64 ? [180, 40, 30] : [30, 50, 170]));
  const plain = await renderPixels(source.bytes, edit({ enhance: false }));
  const once = await renderPixels(source.bytes, edit({ enhance: true }));
  const twice = await renderPixels(source.bytes, edit({ enhance: true }));
  assert.deepEqual(Buffer.from(once.image.data), Buffer.from(twice.image.data));
  assert.notDeepEqual(Buffer.from(once.image.data), Buffer.from(plain.image.data));
  const encoded = await sharp(once.image.data, {
    raw: { width: once.image.width, height: once.image.height, channels: once.image.channels },
  })
    .png()
    .toBuffer();
  const stacked = await renderPixels(encoded, edit({ enhance: true }));
  assert.notDeepEqual(Buffer.from(stacked.image.data), Buffer.from(once.image.data));
  const red = [channel(once, 20, 40, 0), channel(once, 20, 40, 1), channel(once, 20, 40, 2)];
  const blue = [channel(once, once.width - 20, 40, 0), channel(once, once.width - 20, 40, 1), channel(once, once.width - 20, 40, 2)];
  assert.ok(red[0] > red[1] && red[0] > red[2], `red patch became ${red}`);
  assert.ok(blue[2] > blue[0] && blue[2] > blue[1], `blue patch became ${blue}`);
  await writeRaster(plain, `${evidence}/enhance-before.png`);
  await writeRaster(once, `${evidence}/enhance-after.png`);
});

test('capture, adjust, and find-items keep the same oriented photo', async () => {
  const captured = await taggedPhoto(900, 500, 6, (x, y, width, height) => {
    const shade = 40 + Math.round((180 * x) / width);
    return [shade, 70, Math.round((120 * y) / height)];
  });
  const prepared = await sharp(captured.bytes).rotate().resize({ width: 2048, height: 2048, fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 90 }).toBuffer();
  const preparedMeta = await sharp(prepared).metadata();
  assert.equal(preparedMeta.width, 500);
  assert.equal(preparedMeta.height, 900);
  assert.ok(!preparedMeta.orientation || preparedMeta.orientation === 1);

  const storage = createLocalStorage({
    PHOTO_DATA_DIR: 'data/test-capture',
    PHOTO_PUBLIC_BASE: 'http://photo.test',
    PHOTO_SIGNING_SECRET: 'test',
  });
  const service = createService(storage);
  const saved = await service.saveOriginal(prepared, 'image/jpeg');
  const state = edit({ rotation_deg: 0, enhance: false, crop: full });
  const rendered = await service.render(saved.photo_id, state);
  assert.equal(rendered.width, preparedMeta.width);
  assert.equal(rendered.height, preparedMeta.height);
  const direct = await renderEdit(prepared, state);
  assert.equal(direct.width, preparedMeta.width);
  assert.equal(direct.height, preparedMeta.height);
});

function edit(overrides) {
  return { rotation_deg: 0, flip_h: false, crop: full, aspect: 'free', enhance: false, ...overrides };
}

function channel(raster, x, y, index) {
  const offset = (y * raster.image.width + x) * raster.image.channels + index;
  return raster.image.data[offset];
}

async function paint(width, height, color) {
  const data = Buffer.alloc(width * height * 3);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const [r, g, b] = color(x, y, width, height);
      const offset = (y * width + x) * 3;
      data[offset] = r;
      data[offset + 1] = g;
      data[offset + 2] = b;
    }
  }
  const bytes = await sharp(data, { raw: { width, height, channels: 3 } }).png().toBuffer();
  return { bytes, width, height };
}

async function taggedPhoto(width, height, orientation, color) {
  const data = Buffer.alloc(width * height * 3);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const [r, g, b] = color(x, y, width, height);
      const offset = (y * width + x) * 3;
      data[offset] = r;
      data[offset + 1] = g;
      data[offset + 2] = b;
    }
  }
  const bytes = await sharp(data, { raw: { width, height, channels: 3 } })
    .jpeg({ quality: 95, chromaSubsampling: '4:4:4' })
    .withMetadata({ orientation })
    .toBuffer();
  return { bytes, width, height, orientation };
}

async function writeRaster(raster, path) {
  await sharp(raster.image.data, {
    raw: { width: raster.image.width, height: raster.image.height, channels: raster.image.channels },
  })
    .png()
    .toFile(path);
}
