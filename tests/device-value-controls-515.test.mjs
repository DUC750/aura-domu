// #515: a picker for select rows and − / + for number rows, the same on a device written in YAML and on a virtual device
import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const plain = v => JSON.parse(JSON.stringify(v));
const wait = ms => new Promise(resolve=>setTimeout(resolve,ms));
const ENTITIES = [
  {id:'switch.heater', name:'Fan heater', state:'on'},
  {id:'select.level', name:'Level', state:'low', attrs:{options:['low','medium','high']}},
  {id:'input_select.plan', name:'Plan', state:'day', attrs:{options:['day','night']}},
  {id:'number.target', name:'Target', state:'21', attrs:{min:5, max:35, step:0.5, unit_of_measurement:'°C'}},
  {id:'input_number.timer', name:'Timer', state:'60', attrs:{min:0, max:60, step:5, unit_of_measurement:'min'}},
];
function setup({device = {}, rows = ['select.level','input_select.plan','number.target','input_number.timer'], entities = ENTITIES} = {}) {
  const calls = [], {AuraDomu, run} = loadCard(), c = new AuraDomu();
  c.config = {rooms:[]}; c._hass = makeHass({language:'en', entities}); c.applyLang();
  c.queue = c.toast = () => {};
  c._hass.callService = async (domain, service, data) => { calls.push({domain, service, data}); };
  const html = (opts) => c.deviceCard({name:'Fan heater', entity:'switch.heater', rows:rows.map(entity=>({entity})), ...device}, opts);
  const setState = (id, state) => { c._hass.states[id] = {...c._hass.states[id], state}; c.invalidate(); };
  return {c, calls, html, setState, virtual:run('VIRTUAL_DEVICE')};
}
const press = (c, dataset) => { const button = {dataset, closest:sel => sel === 'button' ? button : null}; c.click({target:button, preventDefault(){}, stopPropagation(){}}); };
const stepper = (id, dir) => new RegExp(`data-act="number-step" data-id="${id.replace('.','\\.')}" data-step="${dir}"[^>]*>`);

test('YAML rows get a picker for lists and − / + for numbers', () => {
  const html = setup().html();
  assert.match(html, /data-act="pick" data-pick="select" data-id="select\.level"/);
  assert.match(html, /data-act="pick" data-pick="select" data-id="input_select\.plan"/);
  assert.match(html, stepper('number.target',-1));
  assert.match(html, /data-act="details" data-ha="1" data-id="number\.target" aria-label="Target: 21 °C"/);
  assert.match(html, /aria-label="More: Target"/);
  // at the maximum only − works
  assert.match(html.match(stepper('input_number.timer',1))[0], /disabled/);
  assert.doesNotMatch(html.match(stepper('input_number.timer',-1))[0], /disabled/);
});

test('a virtual device has the same controls, and its preview cannot be used', () => {
  const {c, html, virtual} = setup(), def = {name:'Fan heater', icon:'device', status:'', rows:ENTITIES.slice(1).map(e=>({entity:e.id})), [virtual]:`virtual:${'a'.repeat(32)}`};
  const rows = s => s.match(/<div class="device-rows">(.*?<\/div>)<\/div>/s)[1];
  assert.match(rows(html()), stepper('number.target',1));
  assert.equal(rows(c.deviceCard(def)), rows(html()));
  const preview = rows(c.deviceCard(def,{preview:true}));
  assert.equal(preview.match(/<button/g).length, preview.match(/<button[^>]*disabled/g).length);
});

test('quick taps send one value, on the grid and inside min and max', async () => {
  const {c, calls, html} = setup();
  for (let i = 0; i < 3; i++) press(c, {act:'number-step', id:'number.target', step:'1'});
  assert.match(html(), /Target: 22\.5 °C/);
  press(c, {act:'number-step', id:'input_number.timer', step:'1'});
  press(c, {act:'number-step', id:'input_number.timer', step:'-1'});
  await wait(750);
  assert.deepEqual(plain(calls), [
    {domain:'number', service:'set_value', data:{entity_id:'number.target', value:22.5}},
    {domain:'input_number', service:'set_value', data:{entity_id:'input_number.timer', value:55}},
  ]);
});

test('when Home Assistant refuses the value, the old reading comes back', async () => {
  const {c, html} = setup();
  c._hass.callService = async () => { throw new Error('no'); };
  press(c, {act:'number-step', id:'number.target', step:'1'});
  assert.match(html(), /Target: 21\.5 °C/);
  await wait(750);
  assert.match(html(), /Target: 21 °C/);
});

test('a device that rounds the value shows its own reading after a moment', async () => {
  const {c, html, setState} = setup();
  press(c, {act:'number-step', id:'number.target', step:'1'});
  await wait(750);
  setState('number.target', '22');
  await wait(3100);
  assert.match(html(), /Target: 22 °C/);
});

test('steps: decimals stay exact, a value between two steps goes to the next one', () => {
  const step = loadCard().run('numberStep');
  assert.equal(step({min:0, max:1, step:0.1}, 0.2, 1), 0.3);
  assert.equal(step({min:0, max:1, step:0.1}, 0.3, -1), 0.2);
  assert.equal(step({min:0, max:1, step:0.05}, 0.1, 1), 0.15);
  assert.equal(step({min:5, max:35, step:0.5}, 21.3, 1), 21.5);
  assert.equal(step({min:5, max:35, step:0.5}, 21.3, -1), 21);
  assert.equal(step({min:1, max:10, step:2}, 9, 1), 10);
  assert.equal(step({min:-5, max:5, step:1}, -5, -1), -5);
  assert.equal(step({}, 3, 1), 4);
  assert.equal(step({min:0, max:10, step:0}, 3, 1), 4);
  const two = setup({entities:[{id:'number.ph', name:'pH', state:'7.15', attrs:{min:6, max:8, step:0.05}}], rows:['number.ph'], device:{entity:undefined}});
  assert.match(two.html(), /pH: 7\.15"/);
});

test('view only: no control for the row, and none at all when the device is view only', async () => {
  const {c, calls, html} = setup();
  c.setPrefs(p=>{ p.entities['number.target'] = {readonly:true}; });
  assert.doesNotMatch(html(), stepper('number.target',1));
  assert.match(html(), /<span>Target<\/span><b>21 °C<\/b>/);
  assert.match(html(), /data-pick="select"/);
  press(c, {act:'number-step', id:'number.target', step:'1'});
  await wait(750);
  assert.deepEqual(calls, []);
  c.setPrefs(p=>{ p.entities = {'switch.heater':{readonly:true}}; });
  assert.doesNotMatch(html(), /number-step|data-pick/);
  assert.match(html(), /<span>Level<\/span><b>Low<\/b>/);
});

test('without a reading there is no control', () => {
  const {html, setState} = setup();
  setState('number.target', 'unavailable'); setState('select.level', 'unavailable');
  assert.match(html(), /<span>Target<\/span><b>Unavailable<\/b>/);
  assert.match(html(), /<span>Level<\/span><b>Unavailable<\/b>/);
  assert.doesNotMatch(html(), /data-id="(number\.target|select\.level)"/);
});

test('an appliance: the program and the start list never get a second picker in the rows', () => {
  const entities = [
    {id:'sensor.oven', name:'Oven', state:'ready'},
    {id:'select.oven_program', name:'Program', state:'a', attrs:{options:['a','b']}},
    {id:'select.oven_start', name:'Active program', state:'a', attrs:{options:['a','b']}},
    {id:'select.oven_light', name:'Light', state:'dim', attrs:{options:['dim','bright']}},
  ];
  const {c, html} = setup({entities, rows:['select.oven_program','select.oven_start','select.oven_light'],
    device:{type:'oven', name:'Oven', entity:undefined, status:'sensor.oven', program:'select.oven_program', start:'select.oven_start'}});
  assert.doesNotMatch(html(), /data-pick="select" data-id="select\.oven_(program|start)"/);
  assert.match(html(), /data-pick="select" data-id="select\.oven_light"/);
  // hidden buttons on the tile: text only, the details window keeps the control
  c.setPrefs(p=>{ p.entities['sensor.oven'] = {tile_hide:['controls']}; });
  assert.doesNotMatch(html(), /data-pick="select"/);
  assert.match(html({detail:true}), /data-pick="select" data-id="select\.oven_light"/);
});
