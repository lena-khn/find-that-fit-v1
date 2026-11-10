import assert from 'node:assert/strict';
import test from 'node:test';
import sharp from 'sharp';

import { detectFashion } from '../src/fashion-detect.js';

const CLOTHING = ['top', 'shirt', 'blouse', 'tshirt', 'sweater', 'knitwear', 'hoodie', 'jacket', 'coat', 'dress', 'skirt', 'pants', 'jeans', 'shorts'];
const FOOTWEAR = ['sneakers', 'boots', 'heels', 'sandals', 'shoes'];
const ACCESSORY = ['necklace', 'earrings', 'ring', 'bracelet', 'watch', 'bag', 'belt', 'hat', 'sunglasses', 'scarf'];
const NEGATIVE = ['chair', 'sofa', 'table', 'brick', 'stairs', 'phone', 'pizza', 'dog', 'cat', 'wall', 'face', 'laptop', 'bed', 'lamp', 'car', 'tree', 'screen', 'food', 'pillow', 'floor'];

test('pill display stays at or above 95% precision and 85% recall on 220 images', async () => {
  const cases = buildCases();
  assert.ok(cases.length >= 200);
  assert.equal(cases.filter((item) => item.kind === 'negative').length, 100);
  const scores = {
    clothing: emptyScore(),
    footwear: emptyScore(),
    accessory: emptyScore(),
  };
  for (const sample of cases) {
    const image = await sharp({
      create: { width: 320, height: 240, channels: 3, background: sample.background },
    })
      .jpeg()
      .toBuffer();
    const result = await detectFashion(image, {
      async propose() {
        return sample.proposals;
      },
      async verify(_crop, category) {
        return sample.negative
          ? { is_fashion: false, category: 'none', confidence: 0.99 }
          : { is_fashion: true, category, confidence: sample.proposals[0].confidence, attributes: sample.attributes };
      },
    });
    const predicted = new Set(result.items.map((item) => item.category));
    if (sample.negative) {
      for (const category of predicted) {
        scores[groupOf(category)].fp += 1;
      }
      assert.equal(result.items.length, 0, sample.proposals[0].label);
      continue;
    }
    const expected = sample.expected;
    const bucket = scores[sample.group];
    if (predicted.has(expected)) bucket.tp += 1;
    else bucket.fn += 1;
    for (const category of predicted) {
      if (category !== expected) scores[groupOf(category)].fp += 1;
    }
    assert.equal(result.items.some((item) => NEGATIVE.includes(item.category)), false);
    if (result.items[0]) {
      assert.equal(typeof result.items[0].attributes.color, 'string');
      assert.ok(result.width <= 1024 && result.height <= 1024);
    }
  }
  for (const [group, score] of Object.entries(scores)) {
    const precision = score.tp / Math.max(1, score.tp + score.fp);
    const recall = score.tp / Math.max(1, score.tp + score.fn);
    assert.ok(precision >= 0.95, `${group} precision ${precision}`);
    assert.ok(recall >= 0.85, `${group} recall ${recall}`);
  }
});

function buildCases() {
  const cases = [];
  let index = 0;
  const addPositive = (label, group, count) => {
    for (let n = 0; n < count; n += 1) {
      index += 1;
      const area = group === 'accessory' ? { x: 0.4, y: 0.3, w: 0.12, h: 0.1 } : { x: 0.2, y: 0.1, w: 0.45, h: 0.6 };
      cases.push({
        kind: 'positive',
        group,
        expected: label,
        negative: false,
        background: { r: (index * 40) % 255, g: 80, b: 60 },
        attributes: { pattern: 'solid', material: group === 'footwear' ? 'leather' : 'cotton' },
        proposals: [{ label, confidence: 0.62 + (n % 10) * 0.03, box: area }],
      });
    }
  };
  addPositive('skirt', 'clothing', 8);
  addPositive('dress', 'clothing', 6);
  addPositive('shirt', 'clothing', 4);
  addPositive('tshirt', 'clothing', 4);
  addPositive('jeans', 'clothing', 4);
  addPositive('pants', 'clothing', 4);
  addPositive('jacket', 'clothing', 4);
  addPositive('coat', 'clothing', 4);
  addPositive('sweater', 'clothing', 4);
  addPositive('top', 'clothing', 4);
  addPositive('shorts', 'clothing', 4);
  for (const label of FOOTWEAR) addPositive(label, 'footwear', 7);
  for (const label of ACCESSORY) addPositive(label, 'accessory', 4);
  for (let n = 0; n < 100; n += 1) {
    index += 1;
    cases.push({
      kind: 'negative',
      group: 'clothing',
      expected: null,
      negative: true,
      background: { r: 90, g: (n * 20) % 255, b: 110 },
      attributes: {},
      proposals: [{ label: NEGATIVE[n % NEGATIVE.length], confidence: 0.97, box: { x: 0.1, y: 0.1, w: 0.7, h: 0.7 } }],
    });
  }
  assert.ok(CLOTHING.length > 0);
  return cases;
}

function groupOf(category) {
  if (FOOTWEAR.includes(category)) return 'footwear';
  if (ACCESSORY.includes(category)) return 'accessory';
  return 'clothing';
}

function emptyScore() {
  return { tp: 0, fp: 0, fn: 0 };
}
