// @ts-nocheck
import assert from 'node:assert/strict';
import test from 'node:test';

import { applyMatchDecisions, chooseProducts, coerceProducts, keepDetections, limitReached, normalizeVisualHits, orderStores, searchCatalog, toMatchItem } from './pipeline.ts';

const box = { x: 0.1, y: 0.2, w: 0.3, h: 0.4 };

test('weak detections are dropped', () => {
  const kept = keepDetections([
    { id: 'a', category: 'skirt', group: 'clothing', box, confidence: 0.9, attributes: { color: '', pattern: '', material: '' } },
    { id: 'b', category: 'bag', group: 'accessory', box, confidence: 0.2, attributes: { color: '', pattern: '', material: '' } },
  ]);
  assert.equal(kept.length, 1);
  assert.equal(kept[0].label, 'skirt');
  assert.equal(kept[0].confidence, 0.9);
});

test('no clothing stays an empty list', () => {
  assert.deepEqual(keepDetections([]), []);
});

test('free plan blocks at five searches and pro does not', () => {
  assert.equal(limitReached('Free', 4), false);
  assert.equal(limitReached('Free', 5), true);
  assert.equal(limitReached('Pro', 5), false);
  assert.equal(limitReached('Monthly', 9), false);
});

test('stores that ship to the user come first', () => {
  const ordered = orderStores(
    [
      { name: 'Far', price: 10, url: 'https://example.com/a', ships: ['INTL'], ships_to_user: false },
      { name: 'Home', price: 40, url: 'https://example.com/b', ships: ['GB'], ships_to_user: false },
    ],
    'GB',
  );
  assert.equal(ordered[0].name, 'Home');
  assert.equal(ordered[0].ships_to_user, true);
});

test('international stores are the fallback', () => {
  const ordered = orderStores(
    [
      { name: 'Local only', price: 10, url: 'https://example.com/a', ships: ['US'], ships_to_user: false },
      { name: 'World', price: 22, url: 'https://example.com/b', ships: ['INTL'], ships_to_user: false },
    ],
    'JP',
  );
  assert.deepEqual(ordered.map((store) => store.name), ['World']);
});

test('visual offers become close, similar, dupe, and pre-owned products', () => {
  const products = normalizeVisualHits(
    [
      { title: 'Silk skirt', seller: 'Arlo', price: 120, url: 'https://arlo.example/skirt', image: 'https://cdn.example/a.jpg', currency: 'USD' },
      { title: 'Pleated skirt', seller: 'Vela', price: 90, url: 'https://vela.example/skirt', image: 'https://cdn.example/b.jpg' },
      { title: 'Skirt lookalike', seller: 'Market', price: 28, url: 'https://market.example/skirt' },
      { title: 'Vintage skirt', seller: 'Depop seller', price: 40, url: 'https://www.depop.com/item/1', domain: 'depop.com' },
      { title: '', seller: 'Nope', price: 10, url: 'https://example.com' },
    ],
    'skirt',
    'US',
    'USD',
    true,
  );
  assert.deepEqual(products.map((product) => product.match_type), ['close', 'similar', 'dupe', 'preowned']);
  assert.equal(products[0].stores[0].ships_to_user, true);
  assert.equal(products[0].image_urls[0], 'https://cdn.example/a.jpg');
  assert.equal(products[3].condition, 'preowned');
  const row = toMatchItem(products[0], 0);
  assert.equal(row.imageUrl, 'https://cdn.example/a.jpg');
  assert.equal(row.currency, 'USD');
});

test('a second search without local stores is marked international', () => {
  const products = normalizeVisualHits(
    [{ title: 'Coat', seller: 'Far', price: 80, url: 'https://far.example/coat' }],
    'coat',
    'JP',
    'JPY',
    false,
  );
  assert.equal(products[0].stores[0].ships_to_user, false);
  assert.ok(products[0].stores[0].ships.includes('INTL'));
});

test('incomplete provider rows are dropped', () => {
  const products = coerceProducts([
    { product_id: 'ok', title: 'Skirt', price: 40, stores: [{ name: 'Vela', price: 40, url: 'https://vela.example/s', ships_to_user: true }] },
    { product_id: 'bad', title: 'Missing store' },
    null,
  ]);
  assert.equal(products.length, 1);
  assert.equal(products[0].brand, 'Vela');
  assert.equal(products[0].stores[0].ships_to_user, true);
});

test('live products are kept and an empty response uses the catalog', () => {
  const catalog = searchCatalog('coat', 'US', 'USD');
  const live = [{ ...catalog[0], product_id: 'vis-coat-0', title: 'Wool coat' }];
  const chosen = chooseProducts(live, catalog);
  assert.equal(chosen.source, 'live');
  assert.deepEqual(chosen.products.map((product) => product.product_id), ['vis-coat-0']);
  const empty = chooseProducts([], catalog);
  assert.equal(empty.source, 'catalog');
  assert.equal(empty.products.length, catalog.length);
});

test('catalog covers exact, close, similar, dupe, and pre-owned', () => {
  const products = searchCatalog('knit top', 'US', 'USD');
  assert.equal(products.length, 5);
  assert.deepEqual(products.map((product) => product.match_type), ['exact', 'close', 'similar', 'dupe', 'preowned']);
  const exact = products[0];
  assert.equal(exact.condition, 'new');
  assert.ok(exact.confidence >= 0.9);
  assert.equal(exact.stores[0].ships_to_user, true);
  const close = toMatchItem(products[1], 1);
  assert.equal(close.kind, 'close');
  const preowned = products[4];
  assert.equal(preowned.condition, 'preowned');
  const row = toMatchItem(preowned, 4);
  assert.equal(row.preOwned, true);
  assert.equal(row.kind, 'similar');
  const dupe = toMatchItem(products[3], 3);
  assert.equal(dupe.kind, 'dupe');
  assert.ok(dupe.price < exact.price);
});

test('a black skirt with the same title cues is exact, and a sofa is dropped', () => {
  const products = normalizeVisualHits(
    [
      { title: 'Black silk skirt', seller: 'Arlo', price: 120, url: 'https://arlo.example/skirt' },
      { title: 'Blue silk skirt', seller: 'Vela', price: 110, url: 'https://vela.example/skirt' },
      { title: 'Leather sofa', seller: 'Room', price: 400, url: 'https://room.example/sofa' },
    ],
    'skirt',
    'US',
    'USD',
    true,
    { attributes: { color: 'black', pattern: 'solid', material: 'silk' } },
  );
  assert.deepEqual(products.map((product) => product.match_type), ['exact', 'similar']);
  assert.equal(products[0].confidence >= 0.9, true);
  const reranked = applyMatchDecisions(products, 'skirt', { attributes: { color: 'black' } });
  assert.equal(reranked[0].match_type, 'exact');
});
