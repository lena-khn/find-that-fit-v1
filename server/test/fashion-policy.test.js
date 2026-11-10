import assert from 'node:assert/strict';
import test from 'node:test';

import { mapLabel, selectPills, stableItems } from '../src/fashion-policy.js';

const box = { x: 0.2, y: 0.15, w: 0.4, h: 0.5 };

test('unmapped labels never create a pill', () => {
  const banned = ['chair', 'sofa', 'brick', 'stairs', 'phone', 'pizza', 'dog', 'cat', 'wall', 'face', 'laptop', 'bed', 'lamp', 'car', 'tree'];
  for (const label of banned) {
    assert.equal(mapLabel(label), null, label);
    const result = selectPills([{ label, confidence: 0.99, box, is_fashion: true }]);
    assert.equal(result.items.length, 0, label);
    assert.equal(result.rejected_count, 1, label);
  }
});

test('fashion synonyms map onto the whitelist and keep their group thresholds', () => {
  assert.equal(mapLabel('Midi-Skirt'), 'skirt');
  assert.equal(mapLabel('t-shirt'), 'tshirt');
  assert.equal(mapLabel('trainers'), 'sneakers');
  assert.equal(mapLabel('handbag'), 'bag');
  const skirt = selectPills([{ label: 'midi skirt', confidence: 0.6, box }]);
  assert.equal(skirt.items[0].category, 'skirt');
  assert.equal(skirt.items[0].group, 'clothing');
  const low = selectPills([{ label: 'skirt', confidence: 0.59, box }]);
  assert.equal(low.items.length, 0);
  const jewel = selectPills([{ label: 'necklace', confidence: 0.5, box: { x: 0.4, y: 0.2, w: 0.08, h: 0.08 } }]);
  assert.equal(jewel.items[0].category, 'necklace');
  const tiny = selectPills([{ label: 'ring', confidence: 0.9, box: { x: 0.4, y: 0.4, w: 0.04, h: 0.08 } }]);
  assert.equal(tiny.items.length, 0);
});

test('a box that is mostly outside the frame is ignored', () => {
  const result = selectPills([{ label: 'dress', confidence: 0.9, box: { x: -0.9, y: 0.1, w: 1, h: 0.4 } }]);
  assert.equal(result.items.length, 0);
});

test('a product photo is kept when the garment is not being worn', () => {
  const result = selectPills([{ label: 'shoes', confidence: 0.95, box, worn: false, is_fashion: true }]);
  assert.equal(result.items.length, 1);
  assert.equal(result.items[0].category, 'shoes');
});

test('overlapping duplicates collapse and the pill count stops at 8', () => {
  const duplicates = selectPills([
    { label: 'skirt', confidence: 0.91, box },
    { label: 'skirt', confidence: 0.8, box: { x: 0.22, y: 0.16, w: 0.4, h: 0.5 } },
    { label: 'shirt', confidence: 0.88, box: { x: 0.1, y: 0.05, w: 0.5, h: 0.3 } },
  ]);
  assert.deepEqual(
    duplicates.items.map((item) => item.category),
    ['skirt', 'shirt'],
  );
  const many = [];
  for (let index = 0; index < 10; index += 1) {
    many.push({ label: 'earring', category: 'earrings', confidence: 0.9 - index * 0.01, box: { x: index * 0.08, y: 0.1, w: 0.07, h: 0.08 } });
  }
  const capped = selectPills(many);
  assert.equal(capped.items.length, 8);
  assert.ok(capped.items[0].confidence >= capped.items[7].confidence);
});

test('a live pill waits until the same item appears in 3 of the last 5 frames', () => {
  const item = { category: 'skirt', box, confidence: 0.8 };
  const other = { category: 'phone', box: { x: 0.7, y: 0.7, w: 0.2, h: 0.2 }, confidence: 0.9 };
  assert.equal(stableItems([[item], [item]]).length, 0);
  assert.equal(stableItems([[item], [other], [item], [item]]).length, 1);
  assert.equal(stableItems([[item], [item], [item], [], []]).length, 0);
});
