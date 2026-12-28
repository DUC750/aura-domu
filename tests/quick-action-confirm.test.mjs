// Quick actions on Home respect "Confirm before switching", e.g. for a gate
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const setup = (config = {}) => {
  const c = cardWith(makeHass({language:'en', entities:[{id:'switch.gate', state:'off'}, {id:'switch.pump', state:'off'}, {id:'script.gate', state:'off'}, {id:'scene.film', state:'unknown'}]}), config, {language:'en'});
  const ran = [];
  c.activateScene = async id => { ran.push(id); }; c.toast = () => {}; c.queue = () => {};
  const tap = (act, data, detail = 1) => {
    const button = {dataset:{act, ...data}, closest:s => s === 'button' ? button : null};
    c.click({target:button, detail, preventDefault() {}, stopPropagation() {}});
  };
  return {c, ran, run:(id, detail) => tap('scene', {id}, detail), tap};
};

test('a quick action with confirmation runs only after a second, separate tap', () => {
  const {c, ran, run} = setup();
  c.setPrefs(p => { p.entities['switch.gate'] = {confirm:true}; p.ui.quick = ['switch.gate','switch.pump']; });
  run('switch.gate');
  assert.deepEqual(ran, []);
  assert.match(c.presets([]), /class="preset arm"[^>]*data-id="switch\.gate"[^>]*>.*Tap again · /);
  run('switch.gate', 2);
  assert.deepEqual(ran, [], 'an accidental double tap does not open the gate');
  run('switch.gate');
  assert.deepEqual(ran, ['switch.gate']);
  assert.doesNotMatch(c.presets([]), /preset arm/);
  run('switch.pump');
  assert.deepEqual(ran, ['switch.gate','switch.pump']);
  clearTimeout(c.lockArmTimer);
});

test('a tap on another device resets the confirmation', () => {
  const {c, ran, run} = setup({confirm_toggles:['switch.gate','switch.pump']});
  run('switch.gate'); run('switch.pump'); run('switch.gate');
  assert.deepEqual(ran, []);
  clearTimeout(c.lockArmTimer);
});

test('confirm_toggles: true is for devices; a scene or script asks only when chosen itself', () => {
  const {c, ran, run} = setup({confirm_toggles:true});
  run('scene.film'); run('switch.gate');
  assert.deepEqual(ran, ['scene.film']);
  c.setPrefs(p => { p.entities['script.gate'] = {confirm:true}; });
  run('script.gate');
  assert.deepEqual(ran, ['scene.film']);
  run('script.gate');
  assert.deepEqual(ran, ['scene.film','script.gate']);
  clearTimeout(c.lockArmTimer);
});

test('Settings turn the confirmation on and off for each quick action', () => {
  const {c, tap} = setup();
  c.setPrefs(p => { p.ui.quick = ['switch.gate']; });
  tap('quick-confirm', {val:'switch.gate'});
  assert.equal(c.prefs().entities['switch.gate'].confirm, true);
  tap('quick-confirm', {val:'switch.gate'});
  assert.equal(c.prefs().entities['switch.gate']?.confirm, undefined);
});
