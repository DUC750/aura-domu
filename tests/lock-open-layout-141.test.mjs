import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

test('lock tiles wrap by tile width via container queries across 2- and 3-button locks and translations (#144)', () => {
  for (const lang of ['pl', 'en', 'de']) {
    const hass = makeHass({
      entities: [
        {id: 'lock.front', name: 'Drzwi wejściowe', state: 'unlocked', attrs: {supported_features: 1}},
        {id: 'lock.plain', name: 'Zamek garaż', state: 'locked', attrs: {supported_features: 0}},
      ],
      lang,
    });
    const card = cardWith(hass, {});

    const openHtml = card.lockTile({entity: 'lock.front'});
    assert.match(openHtml, /class="entity"/);
    assert.match(openHtml, /Drzwi wejściowe/);
    assert.match(openHtml, /<span class="entity-extra lock-btns">/);
    assert.match(openHtml, /data-cmd="unlock"/);
    assert.match(openHtml, /data-cmd="lock"/);
    assert.match(openHtml, /data-cmd="open"/);

    const plainHtml = card.lockTile({entity: 'lock.plain'});
    assert.match(plainHtml, /Zamek garaż/);
    assert.match(plainHtml, /<span class="entity-extra lock-btns">/);
    assert.match(plainHtml, /data-cmd="unlock"/);
    assert.match(plainHtml, /data-cmd="lock"/);
    assert.doesNotMatch(plainHtml, /data-cmd="open"/);
  }

  for (const file of ['src/aura-domu.js', 'dist/aura-domu.js']) {
    const code = fs.readFileSync(file, 'utf8');
    assert.match(code, /\.entity:has\(\.lock-btns\)\{flex-wrap:wrap;container-type:inline-size\}/);
    assert.match(code, /@container \(max-width:520px\)\{/);
    assert.doesNotMatch(code, /@media \(max-width:520px\)\{\.entity:has\(\.lock-btns\)/);
    assert.doesNotMatch(code, /\.entity\.has-lock-row/);
  }
});
