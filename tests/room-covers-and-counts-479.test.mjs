// #479 the header of People and Blinds does not count tiles hidden there; all blinds of a room from the page of the room
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const cov = (id, pos = 100, more = {}) => ({id, name:id, state:pos ? 'open' : 'closed', attrs:{current_position:pos, supported_features:15, device_class:'shutter', ...more}});
const person = (id, state) => ({id, name:id, state, attrs:{}});
const home = (covers = [cov('cover.a', 0), cov('cover.b', 0), cov('cover.virtual')]) => {
  const c = cardWith(makeHass({entities:[...covers, person('person.ala','home'), person('person.slawek','home'), person('person.mqtt','unknown')]}),
    {rooms:[{id:'salon', name:'Salon', covers:covers.map(x => ({entity:x.id}))}]});
  c.calls = [];
  c._hass.callService = async (...a) => { c.calls.push(a); };
  return c;
};
const hide = (c, tab, ...keys) => c.setPrefs(p => { p.ui.tab_tiles = {...p.ui.tab_tiles, [tab]:{hide:keys}}; });
const scene = (c, render) => {
  let seen = null;
  c.setHTML = () => {}; c.sceneMotion = () => {}; c.popLag = () => {}; c.$ = () => null; c.queue = () => {};
  c.renderPageScene = (tab, label, big, sub, chips) => { seen = [big, ...chips.map(x => x[1])]; };
  c[render]();
  return seen;
};
const room = c => c.getModel().rooms.find(r => r.id === 'salon');
const tap = (c, cmd) => c.click({target:{closest:() => ({dataset:{act:'room-covers', id:'salon', cmd}, setAttribute() {}})}});

test('People: a tile hidden on the tab is not counted or named in its header', () => {
  const c = home();
  assert.equal(scene(c, 'renderPersons')[0], 'W domu 2/3');
  hide(c, 'persons', 'per:person.mqtt');
  const [big, , away] = scene(c, 'renderPersons');
  assert.deepEqual([big, away], ['W domu 2/2', '']);
  hide(c, 'persons', 'per:person.mqtt', 'per:person.ala', 'per:person.slawek');
  assert.equal(scene(c, 'renderPersons')[0], 'W domu 2/3');
});

test('Blinds: a hidden tile is not counted, and “all” still reaches every blind', () => {
  const c = home();
  assert.equal(scene(c, 'renderCovers')[1], '3 rolety');
  hide(c, 'covers', 'cov:cover.virtual');
  assert.deepEqual(scene(c, 'renderCovers'), ['Zamknięte', '2 rolety']);
  assert.equal(c.shadeRows().length, 3);
});

test('room page: open, 50%, close and stop for two or more blinds', () => {
  const c = home(), html = c.roomCoverButtons(room(c));
  assert.deepEqual([...html.matchAll(/data-cmd="(\w+)"/g)].map(x => x[1]), ['open','half','close','stop']);
  tap(c, 'half');
  tap(c, 'stop');
  assert.deepEqual(JSON.parse(JSON.stringify(c.calls.map(x => x.slice(0, 3)))), [
    ['cover','set_cover_position',{entity_id:['cover.a','cover.b','cover.virtual'], position:50}],
    ['cover','stop_cover',{entity_id:['cover.a','cover.b','cover.virtual']}]]);
});

test('room page: no buttons for one blind; a gate is not counted and not moved', () => {
  let c = home([cov('cover.a')]);
  assert.equal(c.roomCoverButtons(room(c)), '');
  c = home([cov('cover.a'), cov('cover.gate', 100, {device_class:'gate'})]);
  assert.equal(c.roomCoverButtons(room(c)), '');
  c = home([cov('cover.a'), cov('cover.b'), cov('cover.garage', 100, {device_class:'garage'})]);
  tap(c, 'close');
  assert.deepEqual([...c.calls[0][2].entity_id], ['cover.a','cover.b']);
});

test('room page: Close stops each blind at its own light gap, and view-only blinds are left alone', () => {
  const c = home([cov('cover.a'), cov('cover.b'), cov('cover.c')]);
  c.setPrefs(p => { p.entities['cover.a'] = {closed_at:19}; p.entities['cover.c'] = {readonly:true}; });
  tap(c, 'close');
  const sent = JSON.parse(JSON.stringify(c.calls.map(x => [x[1], x[2]])));
  assert.deepEqual(sent, [['close_cover',{entity_id:['cover.b']}],['set_cover_position',{entity_id:'cover.a', position:19}]]);
});

test('Close fully: only with a light gap in the room, in the round menu and on the page, and it goes down to the end', () => {
  const c = home([cov('cover.a'), cov('cover.b'), cov('cover.c'), cov('cover.garage', 100, {device_class:'garage'})]);
  const keys = () => [...c.ringOptions('blinds', room(c))].map(o => o.key);
  assert.deepEqual(keys(), ['open','half','close','stop']);
  c.setPrefs(p => { p.entities['cover.a'] = {closed_at:19}; p.entities['cover.c'] = {readonly:true}; });
  assert.deepEqual(keys(), ['open','half','close','full','stop']);
  assert.match(c.roomCoverButtons(room(c)), /data-cmd="full"[^>]*>.*?Domknij/);
  tap(c, 'full');
  assert.deepEqual(JSON.parse(JSON.stringify(c.calls.map(x => x.slice(0, 3)))), [['cover','close_cover',{entity_id:['cover.a','cover.b']}]]);
  c.setPrefs(p => { p.entities['cover.a'] = {closed_at:19, readonly:true}; delete p.entities['cover.c']; });
  assert.deepEqual(keys(), ['open','half','close','stop']);
});
