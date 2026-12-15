import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

// Adapted from Shaurya-XD’s transport tests in #195.
const connection = {
  name:'Riverside < Central',
  departure:['sensor.departure','sensor.later'],
  delay:'sensor.delay',
  leave_at:'sensor.leave',
  travel_time:'sensor.travel',
  changes:'sensor.changes',
  disruption:'binary_sensor.disruption',
};

function fixture() {
  const hass = makeHass({language:'en',entities:[
    {id:'sensor.departure',state:'20:13'},
    {id:'sensor.later',state:'20:27'},
    {id:'sensor.delay',state:'14',attrs:{unit_of_measurement:'min'}},
    {id:'sensor.leave',state:'20:06'},
    {id:'sensor.travel',state:'31',attrs:{unit_of_measurement:'min'}},
    {id:'sensor.changes',state:'0'},
    {id:'binary_sensor.disruption',state:'on'},
  ]});
  return cardWith(hass,{language:'en'});
}

function render(card) { return card.departureTile(connection); }

function changeState(card,id,state) {
  const hass = card._hass;
  card.hass = {...hass,states:{...hass.states,[id]:{...hass.states[id],state}}};
}

test('a tile renders one connection and omits missing readings', () => {
  const card = fixture(), html = render(card);
  assert.match(html,/Riverside &lt; Central/);
  assert.match(html,/class="value">20:13<\/strong>\s*<small>20:27/);
  assert.match(html,/class="state-chip hot">\+14 min/);
  assert.match(html,/Leave at · 20:06/);
  assert.match(html,/Travel time · 31 min/);
  assert.match(html,/Changes · 0/);
  assert.match(card.departureTile({name:'Airport',departure:['sensor.missing','sensor.later']}),/Airport[\s\S]*class="value">20:27/);
});

test('Public transport reads updated states, omits zero and unavailable readings, and keeps negative delays', () => {
  const card = fixture();
  const model = card.getModel();
  changeState(card,'sensor.delay','-3');
  assert.equal(card.getModel(),model);
  assert.match(render(card),/class="state-chip">-3 min/);
  for (const state of ['0','unknown','unavailable',' ']) {
    changeState(card,'sensor.delay',state);
    assert.doesNotMatch(render(card),/class="state-chip(?: hot)?">[+-]?\d+ min/);
  }
  changeState(card,'sensor.travel','unknown');
  changeState(card,'sensor.departure','unavailable');
  changeState(card,'sensor.later','20:31');
  assert.doesNotMatch(render(card),/Travel time|20:13/);
  assert.match(render(card),/class="value">20:31/);
});

test('Public transport displays the earliest timestamp first even when it is mapped second', () => {
  const card = fixture();
  card._hass.config.time_zone = 'UTC';
  changeState(card,'sensor.departure','2099-12-13T20:13:00Z');
  changeState(card,'sensor.later','2099-12-13T19:58:00Z');
  assert.match(render(card),/class="value">[^<]*19:58<\/strong>\s*<small>[^<]*20:13/);
});

test('only an accessible active disruption sensor shows the warning',()=>{
  const card = fixture();
  assert.match(render(card),/Service disruption/);
  for (const state of ['off','unknown','unavailable','normal']) {
    changeState(card,'binary_sensor.disruption',state);
    assert.doesNotMatch(render(card),/Service disruption/);
  }
  card.row('sensor.departure').hidden = true;
  delete card._hass.states['sensor.later'];
  assert.doesNotMatch(render(card),/20:13|20:27/);
  assert.match(render(card),/class="value">—/);
});

test('editor selection, typed options and backup restore use the existing instance path',()=>{
  const card = fixture(), id = 't'+'a'.repeat(32);
  const instance = {type:'departures',options:connection};
  card.queue = card.toast = card.renderPageScene = ()=>{};
  card.$ = ()=>null;
  card.gotPrefs('user',{own:{own1:{icon:'tree',tiles:{special:{[id]:instance}}}}});
  card.ui.page = card.tabEdit = 'own1';
  const p = card.specialPickerOptions('departures','departure',connection);
  assert.equal(p.max,6);
  assert.ok(p.options.every(([id])=>id.startsWith('sensor.')));
  const binary = card.specialPickerOptions('departures','disruption',connection);
  assert.ok(binary.options.every(([id])=>!id || id.startsWith('binary_sensor.')));
  assert.equal(card.importPrefs(card.backupText()),true);
  assert.deepEqual(JSON.parse(JSON.stringify(card.tabCustom('own1').special[id])),instance);
  for (const patch of [{departure:[]},{departure:Array(7).fill('sensor.a')},{departure:['sensor.a#x']},{delay:'switch.a'},{name:'X'.repeat(121)},{disruption:'sensor.a'},{extra:true}]) {
    const changed = {...instance,options:{...connection,...patch}};
    assert.equal(card.editSpecialTile('own1','update',id,{expected:instance,instance:changed}).ok,false);
  }
  assert.ok(card.editSpecialTile('own1','update',id,{expected:instance,instance:{type:'departures',options:{departure:['sensor.later','sensor.later']}}}).ok);
  assert.equal(card.tabCustom('own1').special[id].options.departure.length,1);
  assert.equal(card.editSpecialTile('own1','update',id,{expected:instance,instance}).reason,'conflict');
});
