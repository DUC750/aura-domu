// A browser can block localStorage: the copy of the settings must still work
import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const setup = block => {
  const h = loadCard({storage:new Map([['aura-domu:theme','dark']])});
  const c = new h.AuraDomu();
  c.config = {}; c._hass = makeHass({}); c.applyLang(); c.queue = () => {};
  c.ensureStore();
  if (block) h.run("localStorage.getItem = () => { throw new Error('blocked'); }");
  return c;
};

test('the copy has the settings of this screen when the storage works', () => {
  const copy = JSON.parse(setup(false).backupText());
  assert.equal(copy.screenComplete,true);
  assert.equal(copy.screen.theme,'dark');
});

test('blocked storage: the copy is made without the settings of this screen', () => {
  const c = setup(true);
  const copy = JSON.parse(c.backupText());
  assert.equal(copy.screen,undefined);
  assert.equal(copy.screenComplete,undefined, 'a restore must not clear the other screen');
  assert.equal(c.screenValue('theme'),undefined);
});
