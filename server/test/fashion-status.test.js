import assert from 'node:assert/strict';
import test from 'node:test';
import sharp from 'sharp';

import { analyzeFashion, matchProducts } from '../src/fashion-analyze.js';

const outfitBox = { x: 0.2, y: 0.12, w: 0.5, h: 0.7 };
const objectBox = { x: 0.05, y: 0.1, w: 0.4, h: 0.45 };

test('street, food, a room, and a blurry photo stop before product search', async () => {
  const street = await picture(960, 640, (x, y, width, height) => noise(x, y, y < height * 0.45 ? [120, 170, 210] : [90, 90, 90], width));
  const food = await picture(800, 640, (x, y, width) => noise(x, y, [210, 120, 60], width));
  const room = await picture(900, 700, (x, y, width) => noise(x, y, [186, 170, 150], width));
  const blurry = await picture(800, 600, (_x, y, _width, height) => {
    const shade = Math.round(40 + (160 * y) / height);
    return [shade, shade, shade];
  });
  const outfit = await picture(900, 1200, (x, y, width) => noise(x, y, checker(x, y) ? [150, 70, 40] : [230, 210, 180], width));

  const searches = [];
  const search = async (items) => {
    searches.push(items);
    return [{ id: 'product-1' }];
  };

  const empty = detector([]);
  const streetResult = await analyzeFashion(street, empty);
  const foodResult = await analyzeFashion(food, empty);
  const roomResult = await analyzeFashion(room, detector([{ label: 'chair', confidence: 0.93, box: objectBox }]));
  let blurProposals = 0;
  const blurryResult = await analyzeFashion(blurry, {
    async propose() {
      blurProposals += 1;
      return [{ label: 'skirt', confidence: 0.9, box: outfitBox }];
    },
    async verify() {
      return { is_fashion: true, category: 'skirt', confidence: 0.9 };
    },
  });
  const outfitResult = await analyzeFashion(
    outfit,
    detector([{ label: 'skirt', confidence: 0.86, box: outfitBox }], { skirt: true }),
  );
  const mixedResult = await analyzeFashion(
    outfit,
    detector(
      [
        { label: 'skirt', confidence: 0.9, box: outfitBox },
        { label: 'chair', confidence: 0.95, box: objectBox },
        { label: 'phone', confidence: 0.88, box: { x: 0.7, y: 0.72, w: 0.2, h: 0.18 } },
      ],
      { skirt: true },
    ),
  );

  assert.equal(streetResult.status, 'no_item_detected');
  assert.equal(foodResult.status, 'no_item_detected');
  assert.equal(roomResult.status, 'item_not_relevant');
  assert.equal(blurryResult.status, 'low_quality');
  assert.equal(blurProposals, 0);
  for (const result of [streetResult, foodResult, roomResult, blurryResult]) {
    assert.deepEqual(result.items, []);
    assert.equal(result.retry_allowed, true);
    assert.equal(result.message_code, result.status);
    assert.deepEqual(await matchProducts(result, search), []);
  }
  assert.equal(searches.length, 0);

  assert.equal(outfitResult.status, 'ok');
  assert.deepEqual(
    outfitResult.items.map((item) => item.category),
    ['skirt'],
  );
  assert.equal((await matchProducts(outfitResult, search)).length, 1);

  assert.equal(mixedResult.status, 'ok');
  assert.deepEqual(
    mixedResult.items.map((item) => item.category),
    ['skirt'],
  );
  assert.equal(searches.length, 1);
});

function detector(proposals, allowed = {}) {
  return {
    async propose() {
      return proposals;
    },
    async verify(_crop, category) {
      if (!allowed[category]) return { is_fashion: false, category: 'none', confidence: 0.2 };
      return { is_fashion: true, category, confidence: 0.9, attributes: { pattern: 'solid', material: 'cotton' } };
    },
  };
}

function noise(x, y, base, width) {
  const wobble = ((x * 13 + y * 7 + width) % 41) - 20;
  return base.map((channel) => clamp(channel + wobble));
}

function checker(x, y) {
  return Math.floor(x / 24) % 2 === Math.floor(y / 24) % 2;
}

async function picture(width, height, paint) {
  const data = Buffer.alloc(width * height * 3);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const [r, g, b] = paint(x, y, width, height);
      const index = (y * width + x) * 3;
      data[index] = r;
      data[index + 1] = g;
      data[index + 2] = b;
    }
  }
  return sharp(data, { raw: { width, height, channels: 3 } }).jpeg({ quality: 90 }).toBuffer();
}

function clamp(value) {
  return Math.max(0, Math.min(255, value));
}
