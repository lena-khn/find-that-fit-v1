// @ts-nocheck
import assert from 'node:assert/strict';
import test from 'node:test';

import { garmentKind, outfitParts } from './outfit-parts.ts';

const box = { x: 0.2, y: 0.1, w: 0.5, h: 0.6 };

test('labels map onto the main garment groups', () => {
  assert.equal(garmentKind('jacket'), 'outerwear');
  assert.equal(garmentKind('jeans'), 'bottom');
  assert.equal(garmentKind('dress'), 'dress');
  assert.equal(garmentKind('heels'), 'shoes');
  assert.equal(garmentKind('bag'), 'bag');
  assert.equal(garmentKind('necklace'), null);
});

test('a top splits into neckline, sleeves, bodice, and hem inside the garment', () => {
  const parts = outfitParts('top-1', 'top', box);
  assert.deepEqual(parts.map((part) => part.part), ['whole', 'neckline', 'sleeves', 'bodice', 'hem']);
  const hem = parts.find((part) => part.part === 'hem');
  assert.ok(hem.bbox.y > box.y + box.h * 0.5);
  for (const part of parts) {
    assert.ok(part.bbox.x >= box.x - 0.001);
    assert.ok(part.bbox.y >= box.y - 0.001);
    assert.ok(part.bbox.x + part.bbox.w <= box.x + box.w + 0.001);
    assert.ok(part.bbox.y + part.bbox.h <= box.y + box.h + 0.001);
  }
});

test('shoes stay one piece and a dress includes the waist', () => {
  assert.deepEqual(outfitParts('shoe', 'shoes', box).map((part) => part.part), ['whole']);
  assert.ok(outfitParts('dress', 'dress', box).some((part) => part.part === 'waist'));
});

test('dress zones follow the collar, torso, waist, and hem', () => {
  const dress = { x: 0.18, y: 0.08, w: 0.62, h: 0.84 };
  const parts = outfitParts('dress-1', 'dress', dress);
  const byName = Object.fromEntries(parts.map((part) => [part.part, part.bbox]));
  assert.deepEqual(parts.map((part) => part.part), ['whole', 'neckline', 'bodice', 'waist', 'hem']);
  assert.deepEqual(byName.whole, dress);

  const neckline = byName.neckline;
  const bodice = byName.bodice;
  const waist = byName.waist;
  const hem = byName.hem;
  for (const zone of [neckline, bodice, waist, hem]) {
    assert.ok(zone.x >= dress.x - 0.001);
    assert.ok(zone.y >= dress.y - 0.001);
    assert.ok(zone.x + zone.w <= dress.x + dress.w + 0.001);
    assert.ok(zone.y + zone.h <= dress.y + dress.h + 0.001);
  }

  assert.ok(neckline.y + neckline.h <= bodice.y + 0.001);
  assert.ok(bodice.y + bodice.h <= waist.y + 0.001);
  assert.ok(waist.y + waist.h < hem.y);
  assert.ok(neckline.w < dress.w * 0.5);
  assert.ok(Math.abs(neckline.x + neckline.w / 2 - (dress.x + dress.w / 2)) < dress.w * 0.05);
  assert.ok(bodice.y < dress.y + dress.h * 0.25);
  assert.ok(waist.h < dress.h * 0.15);
  assert.ok(waist.w > dress.w * 0.45);
  assert.ok(hem.y >= dress.y + dress.h * 0.8);
  assert.ok(Math.abs(hem.y + hem.h - (dress.y + dress.h)) < 0.001);
});

test('a longer dress raises the waist and keeps the hem on the bottom edge', () => {
  const shortBox = { x: 0.2, y: 0.2, w: 0.55, h: 0.55 };
  const longBox = { x: 0.3, y: 0.05, w: 0.28, h: 0.9 };
  const fraction = (zone: { y: number; h: number }, parent: { y: number; h: number }) => (zone.y - parent.y) / parent.h;
  const short = outfitParts('short', 'dress', shortBox);
  const long = outfitParts('long', 'dress', longBox);
  const shortWaist = short.find((part) => part.part === 'waist').bbox;
  const longWaist = long.find((part) => part.part === 'waist').bbox;
  assert.ok(fraction(longWaist, longBox) < fraction(shortWaist, shortBox));
  for (const [parent, parts] of [[shortBox, short], [longBox, long]]) {
    const zones = parts.filter((part) => part.part !== 'whole').sort((a, b) => a.bbox.y - b.bbox.y);
    for (const part of zones) {
      assert.ok(part.bbox.x >= parent.x - 0.001);
      assert.ok(part.bbox.y >= parent.y - 0.001);
      assert.ok(part.bbox.x + part.bbox.w <= parent.x + parent.w + 0.001);
      assert.ok(part.bbox.y + part.bbox.h <= parent.y + parent.h + 0.001);
    }
    for (let index = 1; index < zones.length; index += 1) {
      assert.ok(zones[index - 1].bbox.y + zones[index - 1].bbox.h <= zones[index].bbox.y + 0.001);
    }
  }
});
