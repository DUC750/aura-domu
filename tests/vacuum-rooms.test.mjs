// Robot vacuum window: rooms from the Home Assistant area mapping as buttons
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const mapping = {kitchen:['0_6'], hall:['0_1'], bath:['1_4'], gone:['0_9']};
const segments = [{id:'0_6', name:'Kitchen', group:'Ground floor'}, {id:'0_1', name:'Hallway', group:'Ground floor'}, {id:'1_4', name:'Bath', group:'Upstairs'}];
const tick = () => new Promise(r => setTimeout(r, 0));
const setup = async ({state = 'docked', options = {area_mapping:mapping, last_seen_segments:segments}, features = 4 + 16 + 8192 + 16384, floor = 'Ground floor', ok = true} = {}) => {
  const hass = makeHass({language:'en', areas:[{id:'kitchen', name:'Kitchen'}, {id:'hall', name:'Hall'}, {id:'bath', name:'Bathroom'}], devices:[{id:'d', name:'Robot'}], entities:[
    {id:'vacuum.robot', name:'Robot', state, device:'d', attrs:{supported_features:features}},
    {id:'select.robot_map', name:'Robot Selected map', state:floor, device:'d', tkey:'selected_map', attrs:{options:['Ground floor', 'Upstairs']}},
  ]});
  const asked = []; hass.callWS = async m => { asked.push(m.type); if (options === 'error') throw new Error('no'); return {options:{vacuum:options}}; };
  const c = cardWith(hass, {}), calls = [];
  c.call = async (...a) => { calls.push(JSON.parse(JSON.stringify(a))); return ok; }; c.queue = () => {};
  const parts = () => c.popupParts(c.row('vacuum.robot'));
  parts(); await tick();
  return {c, calls, asked, parts, controls:() => String(parts().controls || '')};
};

test('the rooms of the selected floor are offered by their area name; one request, however often the window is drawn', async () => {
  const {controls, asked} = await setup(), html = controls(); controls();
  assert.deepEqual([...html.matchAll(/data-act="vac-room"[^>]*data-val="([^"]+)" aria-pressed="false">([^<]+)/g)].map(m => [m[1], m[2]]), [['kitchen', 'Kitchen'], ['hall', 'Hall']]);
  assert.deepEqual(asked, ['config/entity_registry/get']);
  assert.match((await setup({floor:'Upstairs'})).controls(), /data-val="bath"/);
});

test('chosen rooms change the start button and are sent as areas; a refused call keeps the choice', async () => {
  const {c, calls, controls} = await setup();
  c.pickVacuumRoom('vacuum.robot', 'kitchen'); c.pickVacuumRoom('vacuum.robot', 'hall'); c.pickVacuumRoom('vacuum.robot', 'hall'); c.pickVacuumRoom('vacuum.robot', 'bath');
  assert.match(controls(), /data-focus="start" data-act="vacuum" data-cmd="clean_area"[^>]*>.*Clean selected \(1\)/); assert.doesNotMatch(controls(), /data-cmd="start"/);
  await c.cleanVacuumRooms('vacuum.robot');
  assert.deepEqual(calls, [['vacuum.robot:clean_area', 'vacuum', 'clean_area', {entity_id:'vacuum.robot', cleaning_area_id:['kitchen']}, 'Odkurzacz nie przyjął polecenia.']]);
  assert.match(controls(), /data-cmd="start"/);
  const no = await setup({ok:false}); no.c.pickVacuumRoom('vacuum.robot', 'kitchen'); await no.c.cleanVacuumRooms('vacuum.robot');
  assert.match(no.controls(), /Clean selected \(1\)/);
});

test('no mapping: a short hint; no support, no answer or a robot at work: no rooms', async () => {
  assert.match((await setup({options:{}})).controls(), /assign them to areas/);
  for (const o of [{features:4 + 16 + 8192}, {options:'error'}]) assert.doesNotMatch((await setup(o)).controls(), /vac-room|assign them/);
  const busy = await setup({state:'cleaning'}); busy.c.pickVacuumRoom('vacuum.robot', 'kitchen');
  assert.doesNotMatch(busy.controls(), /vac-room|clean_area/);
});

test('all assigned rooms are on another floor: neither buttons nor the hint to assign them', async () => {
  const {controls} = await setup({options:{area_mapping:{bath:['1_4']}, last_seen_segments:segments}});
  assert.doesNotMatch(controls(), /vac-room|assign them/); assert.match(controls(), /data-cmd="start"/);
});

test('view only: no rooms and no request', async () => {
  const {c} = await setup(); c.readOnly = () => true;
  assert.equal(c.vacuumRooms(c.row('vacuum.robot')), null);
  c.pickVacuumRoom('vacuum.robot', 'kitchen'); await c.cleanVacuumRooms('vacuum.robot');
  assert.equal(c.vacPick, undefined);
});

test('the room buttons can be hidden in Customise', async () => {
  const {c, controls} = await setup(), prefs = {}; c.prefs = () => ({entities:{'vacuum.robot':prefs}});
  const editor = () => c.vacuumEditor(c.row('vacuum.robot'), (act, label, val, on) => `[${act} ${label} ${val} ${on}]`);
  assert.match(editor(), /\[ed-robot Rooms as buttons robot_rooms true\]/); assert.match(controls(), /vac-room/);
  prefs.robot_rooms = false;
  assert.match(editor(), /robot_rooms false/); assert.doesNotMatch(controls(), /vac-room|assign them/); assert.match(controls(), /data-cmd="start"/);
});

test('keyboard: the focus moves from Clean selected to Pause, both are the start button of the window', async () => {
  const picked = await setup(); picked.c.pickVacuumRoom('vacuum.robot', 'kitchen');
  const button = (html, cmd) => html.match(new RegExp(`<button[^>]*data-cmd="${cmd}"[^>]*>`))?.[0] || '';
  const where = tag => ['data-id', 'data-act', 'data-focus'].map(k => tag.match(new RegExp(`${k}="([^"]*)"`))?.[1]);
  const before = where(button(picked.controls(), 'clean_area')), after = where(button((await setup({state:'cleaning'})).controls(), 'pause'));
  assert.deepEqual(before, ['vacuum.robot', 'vacuum', 'start']);
  assert.deepEqual(after, before);
});
