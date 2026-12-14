import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCard} from './harness.mjs';

test('Home stage keeps the orb in the first row when forecast or notices span two columns', () => {
  const {run} = loadCard();
  const css = run('AURA_CSS');
  const rule = /\.stage:is\(\[data-forecast\],\[data-notices\]\) \.orb-zone\{grid-column:2;grid-row:1\}/g;
  assert.equal((css.match(rule) || []).length, 2);
});
