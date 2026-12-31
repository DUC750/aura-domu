// #491: a gate with chosen sensors asks before it moves when one of them reports something
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const gate = 'cover.gate', person = 'binary_sensor.gate_person_occupancy', cars = 'sensor.gate_car_count', cam = 'camera.gate', plain = v => JSON.parse(JSON.stringify(v));
const setup = ({state = 'closed', on = 'off', count = '0', checks = [person,cars], attrs = {}} = {}) => {
  const c = cardWith(makeHass({entities:[
    {id:gate, name:'Driveway gate', state, attrs:{device_class:'gate',supported_features:15,...attrs}},
    {id:'cover.blind', name:'Blind', state:'open', attrs:{device_class:'blind',supported_features:15}},
    {id:person, name:'Person at the gate', state:on, attrs:{device_class:'occupancy'}},
    {id:cars, name:'Cars at the gate', state:count}, {id:'sensor.outside', name:'Outside', state:'12', attrs:{device_class:'temperature',unit_of_measurement:'°C'}},
    {id:cam, name:'Gate camera', state:'idle', attrs:{entity_picture:`/api/camera_proxy/${cam}?token=t`}}]}));
  const dialog = {open:false,showModal(){ this.open = true; },close(){ this.open = false; c.gateAsk = null; },querySelector:()=>null,contains:()=>false};
  c.sent = []; c._hass.callService = async (...a) => { c.sent.push(plain(a.slice(0,3))); };
  c.queue = () => {}; c.toast = () => {}; c.stopSectionEnter = () => {}; c.renderEditor = () => {}; c.renderPopup = () => {};
  c.$ = sel => sel === '.aura-dialog' ? dialog : null; c.signatures = {}; c.dialog = dialog;
  if (checks.length) c.pickOptions('gatecheck',gate).save(checks);
  return c;
};
const set = (c,id,state) => { c._hass.states[id] = {...c._hass.states[id],state}; const r = c.row(id); if (r) r.state = state; };
const click = (c,dataset,detail = 1) => { const button = {dataset,closest:s=>s === 'button' ? button : null}; c.click({target:button,detail,preventDefault(){},stopPropagation(){}}); };
const open = c => click(c,{act:'gate-open',id:gate}), close = c => click(c,{act:'cover',cmd:'close_cover',id:gate});
const ask = (c,val,detail) => click(c,{act:'gate-ask',val,id:gate},detail);
const done = c => clearTimeout(c.lockArmTimer);

test('without chosen sensors a gate works as before', () => {
  const c = setup({on:'on',checks:[]});
  open(c); assert.equal(c.gateAsk,undefined); assert.equal(c.sent.length,0);
  open(c); assert.deepEqual(c.sent,[['cover','open_cover',{entity_id:gate}]]); done(c);
});

test('a clear way changes nothing: two taps open, one tap closes', () => {
  const c = setup();
  open(c); open(c); assert.equal(c.sent[0][1],'open_cover');
  const d = setup({state:'open'}); close(d); assert.equal(d.sent[0][1],'close_cover'); done(c);
});

test('someone at the gate: the window asks, and only two more taps open it', () => {
  const c = setup({on:'on'});
  open(c);
  assert.equal(c.sent.length,0); assert.equal(c.dialog.open,true);
  let parts = c.deviceParts(c.row(gate));
  assert.match(parts.controls,/Person at the gate/); assert.doesNotMatch(parts.controls,/Cars at the gate/);
  assert.equal(parts.info,undefined);
  ask(c,'go'); assert.equal(c.sent.length,0); assert.match(c.deviceParts(c.row(gate)).controls,/mini arm/);
  ask(c,'go',2); assert.equal(c.sent.length,0,'a double click is not a confirmation');
  ask(c,'go'); assert.deepEqual(c.sent,[['cover','open_cover',{entity_id:gate}]]);
  assert.equal(c.gateAsk,null); done(c);
});

test('the check is made at the second tap too, when somebody comes in between', () => {
  const c = setup(); open(c); set(c,person,'on'); open(c);
  assert.equal(c.sent.length,0); assert.equal(c.gateAsk.service,'open_cover'); done(c);
});

test('a new sensor on the list needs a new confirmation', () => {
  const c = setup({on:'on'}); open(c); ask(c,'go'); set(c,cars,'1'); ask(c,'go');
  assert.equal(c.sent.length,0); ask(c,'go'); assert.equal(c.sent.length,1); done(c);
});

test('when the way is clear again, one tap in the window is enough', () => {
  const c = setup({on:'on'}); open(c); set(c,person,'off');
  assert.match(c.deviceParts(c.row(gate)).state,/data-tone="good"/);
  ask(c,'go'); assert.equal(c.sent.length,1); done(c);
});

test('closing and a position are checked, Stop never waits', () => {
  const c = setup({state:'open',count:'2',attrs:{current_position:100}});
  close(c); assert.equal(c.sent.length,0); assert.equal(c.gateAsk.service,'close_cover');
  c.gateAsk = null; click(c,{act:'cover-preset',id:gate,val:'50'}); assert.equal(c.sent.length,0); assert.equal(c.gateAsk.position,50);
  ask(c,'go'); ask(c,'go'); assert.deepEqual(c.sent,[['cover','set_cover_position',{entity_id:gate,position:50}]]);
  const d = setup({state:'closing',on:'on'}); click(d,{act:'cover',cmd:'stop_cover',id:gate}); assert.equal(d.sent[0][1],'stop_cover'); done(c);
});

test('no reading is a warning, also when the sensor is gone', () => {
  for (const state of ['unavailable','unknown']) { const c = setup({on:state}); open(c); assert.equal(c.gateWarnings(gate)[0].known,false); assert.equal(c.sent.length,0); assert.match(c.deviceParts(c.row(gate)).controls,/Brak odczytu|No reading/); }
  const c = setup(); delete c._hass.states[cars]; assert.equal(c.gateWarnings(gate)[0].id,cars);
});

test('Do not move sends nothing and closes a window opened from a tile', () => {
  const c = setup({on:'on'}); open(c); ask(c,'no');
  assert.equal(c.sent.length,0); assert.equal(c.gateAsk,null); assert.equal(c.dialog.open,false);
});

test('the button on a camera asks too, and then shows the camera again', () => {
  const c = setup({on:'on'}); c.pickOptions('camgates',cam).save([gate]);
  click(c,{act:'cam-gate',cam,id:gate});
  assert.equal(c.sent.length,0); assert.equal(c.gateAsk.cam,cam); assert.ok(c.deviceParts(c.row(gate)).visual);
  ask(c,'no'); assert.equal(c.editing.id,cam); assert.equal(c.sent.length,0);
});

test('the question ends when the gate already does it', () => {
  const c = setup({on:'on'}); open(c); set(c,gate,'opening');
  assert.equal(c.gateAskFor(c.row(gate)),null); ask(c,'go'); assert.equal(c.sent.length,0);
});

test('Settings: only for gates and garages, only fitting sensors, kept in a backup', () => {
  const c = setup({checks:[]}), p = c.pickOptions('gatecheck',gate);
  assert.equal(c.pickOptions('gatecheck','cover.blind'),null);
  const ids = plain(p.options.map(([v])=>v)); assert.ok(ids.includes(person) && ids.includes(cars)); assert.ok(!ids.includes('sensor.outside'));
  assert.equal(p.none,true); p.save([person]);
  const r = setup({checks:[]}); assert.equal(r.importPrefs(c.backupText()),true); assert.deepEqual(plain(r.gateChecks(gate)),[person]);
  p.save([]); assert.deepEqual(plain(c.gateChecks(gate)),[]);
});
