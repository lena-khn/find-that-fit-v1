import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

/**
 * Fit the exact-match cosine gate on labeled pairs.
 * A sample needs relation plus cosine, category_match, color_match, pattern_match, structure_match.
 * color_match / pattern_match / structure_match use true, false, or null (unknown).
 */
export function fitExactThreshold(samples) {
  let best = null;
  for (let step = 88; step <= 97; step += 1) {
    const threshold = step / 100;
    let tp = 0;
    let fp = 0;
    let fn = 0;
    for (const sample of samples || []) {
      const predicted = predictExact(sample, threshold);
      const actual = sample.relation === 'exact';
      if (predicted && actual) tp += 1;
      else if (predicted && !actual) fp += 1;
      else if (!predicted && actual) fn += 1;
    }
    const precision = tp / Math.max(1, tp + fp);
    const recall = tp / Math.max(1, tp + fn);
    if (precision < 1 || recall < 0.5) continue;
    if (!best || threshold > best.threshold) best = { threshold, precision, recall };
  }
  return best || { threshold: 0.92, precision: 0, recall: 0 };
}

export function predictExact(sample, threshold) {
  if (!sample || sample.cosine < threshold || sample.category_match !== true) return false;
  if (sample.color_match === false || sample.pattern_match === false || sample.structure_match === false) return false;
  if (sample.color_match !== true && sample.cosine < 0.96) return false;
  return true;
}

export function loadSamples(file) {
  return readFileSync(file, 'utf8')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => JSON.parse(line));
}

const entry = process.argv[1] ? pathToFileURL(process.argv[1]).href : '';
if (import.meta.url === entry) {
  const file = process.argv[2];
  if (!file) {
    process.stderr.write('usage: node src/fashion-train.js <samples.jsonl>\n');
    process.exit(1);
  }
  const fitted = fitExactThreshold(loadSamples(file));
  process.stdout.write(`${JSON.stringify(fitted)}\n`);
}
