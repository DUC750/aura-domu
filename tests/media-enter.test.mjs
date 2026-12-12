import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

test('the open player refreshes during tab entry without redrawing the animated tiles', () => {
  const c = cardWith(makeHass({}));
  const node = {dataset:{},toggleAttribute(){},setAttribute(){},querySelector(sel){return sel.startsWith('.nav-') ? node : null;},querySelectorAll(){return [];},
    classList:{toggle(){}}};
  c.root = node;
  c.$ = sel => sel.startsWith('.nav [data-go=') ? null : node;
  c.applyScreen = c.setHTML = c.renderRing = c.revealTab = () => {};
  c.tabVisible = () => true;
  c.ui.page = 'media';
  c.enterSection = node;
  c.player = {};
  let updates = 0;
  c.renderPlayer = () => updates++;
  c.renderMedia = () => assert.fail('tiles redrawn during entry');
  c.render();
  assert.equal(updates,1);
});
