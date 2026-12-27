import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

// Window with all lights: opened from the Lights tile when chosen in Settings
const light = (id, name, state, area) => ({id: `light.${id}`, state, area, attrs: {friendly_name: name}});
const make = (ui = {}) => {
  const c = cardWith(makeHass({language: 'en', devices: [], areas: [{id: 'kitchen', name: 'Kitchen'}, {id: 'hall', name: 'Hall'}],
    entities: [light('a', 'Ceiling', 'on', 'kitchen'), light('b', 'Ławka lamp', 'off', 'hall'), light('c', 'Garden', 'unavailable', 'hall')]}), {});
  const prefs = {entities: {}, rooms: {}, cameras: {}, energy: {}, ui};
  c.prefs = () => prefs;
  c.queue = () => {};
  const went = [];
  c.navigate = page => went.push(page);
  c.openEditor = what => went.push(what.type);
  return {c, went};
};
const ids = html => [...new Set([...html.matchAll(/data-act="details" data-id="(light\.\w+)"/g)].map(m => m[1]))].sort();

test('the tile opens Rooms as before; the window only when chosen', () => {
  const a = make(); a.c.openGroup('lights'); assert.deepEqual(a.went, ['rooms']);
  const b = make({lights_window: true}); b.c.openGroup('lights'); assert.deepEqual(b.went, ['lights']);
});

test('all lights, the number that is on and one button for all', () => {
  const html = make().c.lightsListHTML();
  assert.deepEqual(ids(html), ['light.a', 'light.b', 'light.c']);
  assert.match(html, /data-act="all-off"/);
});

test('search by name or room, without Polish letters; no button for all next to a filtered list', () => {
  const {c} = make();
  c.lightQuery = 'lawka'; assert.deepEqual(ids(c.lightsListHTML()), ['light.b']);
  assert.doesNotMatch(c.lightsListHTML(), /all-off/);
  c.lightQuery = 'KITCHEN ceil'; assert.deepEqual(ids(c.lightsListHTML()), ['light.a']);
  c.lightQuery = '<b>zzz'; assert.match(c.lightsListHTML(), /No results/);
});
