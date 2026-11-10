import assert from 'node:assert/strict';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { fitExactThreshold, loadSamples, predictExact } from '../src/fashion-train.js';

test('the exact gate stays precise on labeled match pairs', () => {
  const samples = loadSamples(fileURLToPath(new URL('../data/fashion-samples.example.jsonl', import.meta.url)));
  const fitted = fitExactThreshold(samples);
  assert.equal(fitted.precision, 1);
  assert.ok(fitted.threshold >= 0.92);
  assert.equal(predictExact(samples.find((sample) => sample.relation === 'exact'), fitted.threshold), true);
  assert.equal(predictExact(samples.find((sample) => sample.relation === 'close'), fitted.threshold), false);
  assert.equal(predictExact(samples.find((sample) => sample.relation === 'unrelated'), fitted.threshold), false);
  const positives = samples.filter((sample) => sample.relation === 'exact').length;
  const hits = samples.filter((sample) => sample.relation === 'exact' && predictExact(sample, fitted.threshold)).length;
  assert.ok(hits / positives >= 0.5);
});
