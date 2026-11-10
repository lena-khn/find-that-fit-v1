// @ts-nocheck
import assert from 'node:assert/strict';
import test from 'node:test';

import { nextActiveTool, quarterFromExif, toolLook } from './adjust-tools.ts';

test('opening the screen selects crop and leaves enhance off', () => {
  const activeTool = 'crop';
  const enhanceOn = false;
  assert.equal(toolLook(activeTool, enhanceOn, 'crop'), 'active');
  assert.equal(toolLook(activeTool, enhanceOn, 'rotate'), 'idle');
  assert.equal(toolLook(activeTool, enhanceOn, 'enhance'), 'idle');
});

test('tapping rotate makes only rotate active', () => {
  const activeTool = nextActiveTool('crop', 'rotate');
  assert.equal(activeTool, 'rotate');
  assert.equal(toolLook(activeTool, false, 'rotate'), 'active');
  assert.equal(toolLook(activeTool, false, 'crop'), 'idle');
  assert.equal(toolLook(activeTool, false, 'enhance'), 'idle');
});

test('tapping crop makes only crop active', () => {
  const activeTool = nextActiveTool('rotate', 'crop');
  assert.equal(activeTool, 'crop');
  assert.equal(toolLook(activeTool, false, 'crop'), 'active');
  assert.equal(toolLook(activeTool, false, 'rotate'), 'idle');
  assert.equal(toolLook(activeTool, false, 'enhance'), 'idle');
});

test('enhance toggles on its own and leaves the mode alone', () => {
  const activeTool = 'crop';
  assert.equal(toolLook(activeTool, true, 'enhance'), 'on');
  assert.equal(toolLook(activeTool, true, 'crop'), 'active');
  assert.equal(toolLook(activeTool, true, 'rotate'), 'idle');
  assert.equal(toolLook(activeTool, false, 'enhance'), 'idle');
  assert.equal(toolLook(activeTool, false, 'crop'), 'active');
});

test('camera EXIF tags become upright quarter turns', () => {
  assert.equal(quarterFromExif(1), 0);
  assert.equal(quarterFromExif(6), 1);
  assert.equal(quarterFromExif(3), 2);
  assert.equal(quarterFromExif(8), 3);
});

test('tapping the active tool clears it', () => {
  assert.equal(nextActiveTool('crop', 'crop'), null);
  assert.equal(nextActiveTool('rotate', 'rotate'), null);
  assert.equal(toolLook(null, false, 'crop'), 'idle');
  assert.equal(toolLook(null, false, 'rotate'), 'idle');
});
