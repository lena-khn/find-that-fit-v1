// @ts-nocheck
import assert from 'node:assert/strict';
import test from 'node:test';

import { cosine, decideMatch, parseQuery, retrievalScore } from './vision-rank.ts';

const black = [1, 0, 0, 0, 0, 0, 0, 0];
const navy = [0.96, 0.28, 0, 0, 0, 0, 0, 0];
const near = [0.8, 0.6, 0, 0, 0, 0, 0, 0];

test('exact requires color and structure, and uncertainty stays close', () => {
  const query = parseQuery('skirt', { color: 'black', pattern: 'solid', sleeve: 'unknown' });
  const exact = decideMatch(query, { title: 'Black silk skirt', price: 120, visualRank: 0 }, 100);
  const uncertain = decideMatch(parseQuery('skirt'), { title: 'Silk skirt', price: 120, visualRank: 0 }, 100);
  const otherColor = decideMatch(query, { title: 'Blue silk skirt', price: 110, visualRank: 0 }, 100);
  const floral = decideMatch(query, { title: 'Black floral skirt', price: 120, visualRank: 0 }, 100);
  assert.equal(exact.match_type, 'exact');
  assert.ok(exact.confidence >= 0.9);
  assert.equal(uncertain.match_type, 'close');
  assert.equal(otherColor.match_type, 'similar');
  assert.notEqual(floral.match_type, 'exact');
});

test('embeddings can confirm an exact match and a color clash cannot', () => {
  const query = parseQuery('coat', { color: 'black', embedding: black });
  const same = decideMatch(query, { title: 'Wool coat', price: 200, visualRank: 3, embedding: black, attributes: { color: 'black' } }, 180);
  const clash = decideMatch(query, { title: 'Wool coat', price: 200, visualRank: 0, embedding: navy, attributes: { color: 'red' } }, 180);
  const far = decideMatch(query, { title: 'Wool coat', price: 40, visualRank: 1, embedding: near, attributes: { color: 'black' } }, 180);
  assert.equal(same.match_type, 'exact');
  assert.equal(cosine(black, black), 1);
  assert.notEqual(clash.match_type, 'exact');
  assert.equal(far.match_type, 'dupe');
});

test('furniture, weak crops, and overlapping outfits stay in the right bucket', () => {
  const skirt = parseQuery('skirt neckline', { color: 'black' });
  assert.equal(skirt.category, 'bottom');
  assert.equal(skirt.part, 'neckline');
  assert.equal(decideMatch(skirt, { title: 'Leather sofa', price: 400, visualRank: 0 }, 100), null);
  assert.equal(decideMatch(skirt, { title: 'Black skirt', price: 80, visualRank: 6 }, 100), null);
  const top = decideMatch(parseQuery('shirt'), { title: 'White shirt', price: 60, visualRank: 0 }, 70);
  const bottom = decideMatch(parseQuery('jeans', { color: 'blue' }), { title: 'Blue jeans', price: 90, visualRank: 0 }, 90);
  assert.equal(top.match_type, 'close');
  assert.equal(bottom.match_type, 'exact');
  const resale = decideMatch(skirt, { title: 'Black skirt', price: 40, visualRank: 0, resale: true }, 100);
  assert.equal(resale.match_type, 'preowned');
});

test('retrieval keeps exact precision high on labeled pairs', () => {
  const cases = [
    rankedCase('a', ['exact-a', 'close-a'], ['exact-a', 'close-a'], ['exact-a'], ['exact-a']),
    rankedCase('b', ['close-b', 'similar-b'], ['close-b'], [], []),
    rankedCase('c', ['similar-c'], ['similar-c'], [], []),
    rankedCase('d', [], [], [], []),
    rankedCase('e', ['preowned-e'], ['preowned-e'], [], []),
  ];
  const score = retrievalScore(cases);
  assert.equal(score.exactPrecision, 1);
  assert.ok(score.top1 >= 0.8);
  assert.ok(score.top5 >= 0.8);
});

function rankedCase(id, ranked, relevant, exactTrue, exactPredicted) {
  assert.ok(id);
  return { ranked, relevant, exactTrue, exactPredicted };
}
