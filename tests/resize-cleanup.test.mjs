import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

test('disconnect cancels the pending resize callback', async () => {
  const c = cardWith(makeHass({}));
  let runs = 0;
  c.topTimer = setTimeout(()=>runs++,0);
  c.disconnectedCallback();
  await new Promise(resolve=>setTimeout(resolve,10));
  assert.equal(runs,0);
});
