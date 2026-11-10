// @ts-nocheck
import assert from 'node:assert/strict';
import test from 'node:test';

import { cropFrame, rotationDegrees } from './photo-edit.ts';

test('rotation is stored modulo 360 and applied once', () => {
  assert.equal(rotationDegrees(0, 0), 0);
  assert.equal(rotationDegrees(1, 0), 90);
  assert.equal(rotationDegrees(4, 0), 0);
  assert.equal(rotationDegrees(5, 0), 90);
  assert.equal(rotationDegrees(0, -10), 350);
  assert.equal(rotationDegrees(3, 15), 285);
});

test('aspect frames sit on the photo', () => {
  const stageW = 320;
  const stageH = 500;
  const imageW = 400;
  const imageH = 300;
  for (const [ratio, name] of [
    [null, 'free'],
    [4 / 5, '4:5'],
    [1, '1:1'],
    [9 / 16, '9:16'],
  ] as const) {
    const frame = cropFrame(stageW, stageH, imageW, imageH, ratio);
    const boxW = stageW;
    const boxH = stageW * (imageH / imageW);
    const boxY = (stageH - boxH) / 2;
    assert.ok(frame.x >= -0.5, name);
    assert.ok(frame.y >= boxY - 0.5, name);
    assert.ok(frame.x + frame.w <= boxW + 0.5, name);
    assert.ok(frame.y + frame.h <= boxY + boxH + 0.5, name);
    if (ratio) assert.ok(Math.abs(frame.w / frame.h - ratio) < 0.02, name);
  }
});
