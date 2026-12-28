import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

// Home tiles: a width of 1-4 columns chosen in Customise. Without a choice nothing changes.
const plain = v => JSON.parse(JSON.stringify(v ?? null));
const make = (ui = {}) => {
  const c = cardWith(makeHass({language: 'en', devices: [], entities: [{id: 'light.a', state: 'on'}, {id: 'switch.pump', state: 'on'}, {id: 'switch.fan', state: 'on'}]}), {});
  const prefs = {entities: {}, rooms: {}, cameras: {}, energy: {}, ui};
  c.prefs = () => prefs;
  c.setPrefs = change => { change(prefs); };
  c.queue = () => {};
  return {c, tiles: () => plain(prefs.ui.tab_tiles?.home)};
};
const size = (c, key, width) => c.editTabTile('home', 'size', key, [], 1, {width});

test('the width is saved for one tile, and Automatic removes it without a trace', () => {
  const {c, tiles} = make();
  size(c, 'lights', 2); size(c, 'energy', 4);
  assert.deepEqual(tiles(), {size: {lights: 2, energy: 4}});
  size(c, 'energy', 0); size(c, 'lights', 0);
  assert.equal(tiles(), null);
});

test('only 1-4 whole columns are accepted', () => {
  const {c, tiles} = make();
  for (const w of [5, -1, 1.5, NaN, '<b>']) size(c, 'lights', w);
  assert.equal(tiles(), null);
});

test('hiding and moving a tile keep the widths; removing an added one drops its width, replacing it keeps it', () => {
  const {c, tiles} = make({tab_tiles: {home: {add: ['switch.pump'], size: {lights: 3, 'ent:switch.pump': 2}}}});
  c.editTabTile('home', 'hide', 'lights');
  assert.deepEqual(tiles().size, {lights: 3, 'ent:switch.pump': 2});
  c.editTabTile('home', 'swap', 'ent:switch.pump', [], 1, {to: 'switch.fan'});
  assert.deepEqual(tiles().size, {lights: 3, 'ent:switch.fan': 2});
  c.editTabTile('home', 'hide', 'ent:switch.fan');
  assert.deepEqual(tiles().size, {lights: 3});
});

test('Customise offers the width on Home only and marks the current one', () => {
  const {c} = make(), item = {key: 'lights', label: 'Lights', html: '<article class="tile"></article>'};
  const home = c.tileTools('home', item, 0, 2, ['lights', 'energy'], {sizes: true, width: 2});
  assert.equal((home.match(/data-act="tab-tile-size"/g) || []).length, 5);
  assert.match(home, /data-w="2" aria-pressed="true"/);
  assert.match(home, /data-w="0" aria-pressed="false">Automatic</);
  assert.doesNotMatch(c.tileTools('energy', item, 0, 2, ['lights', 'energy']), /tab-tile-size/);
});
