import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const src = fs.readFileSync(new URL('../src/aura-domu.js', import.meta.url), 'utf8');

test('#274 Sport cards keep a gap under the match hero', () => {
  assert.match(src, /\.fb-hero \+ \.f1-grid\{margin-top:17px\}/);
});

test('#274 grids of different tile kinds in one custom tab section keep a gap', () => {
  assert.match(src, /\.own-sep > :is\(\.cards,\.cams,\.entity-grid\) \+ :is\(\.cards,\.cams,\.entity-grid\)\{margin-top:15px\}/);
});
