import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

test('lock tile with LockEntityFeature.OPEN puts action buttons on their own row (#141)', () => {
  const card = cardWith(makeHass({
    entities: [
      {id: 'lock.front', name: 'Drzwi wejściowe', state: 'unlocked', attrs: {supported_features: 1}},
      {id: 'lock.plain', name: 'Zamek garaż', state: 'locked', attrs: {supported_features: 0}},
    ],
  }), {});

  const openLockHtml = card.lockTile({entity: 'lock.front'});
  assert.match(openLockHtml, /class="entity has-lock-row"/);
  assert.match(openLockHtml, /Drzwi wejściowe/);
  assert.match(openLockHtml, /data-cmd="open"/);

  const plainLockHtml = card.lockTile({entity: 'lock.plain'});
  assert.doesNotMatch(plainLockHtml, /has-lock-row/);
  assert.match(plainLockHtml, /Zamek garaż/);

  const src = fs.readFileSync('src/aura-domu.js', 'utf8');
  assert.match(src, /\.entity\.has-lock-row\{flex-wrap:wrap\}/);
  assert.match(src, /@media \(max-width:520px\)\{\.entity:has\(\.lock-btns\)\{flex-wrap:wrap\}/);
});
