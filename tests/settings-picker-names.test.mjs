// #139: Settings lists show the full HA name (with the device), tiles keep the short name.
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const devices = [{id:'hp',name:'Heat pump'},{id:'fridge',name:'Fridge'},{id:'freezer',name:'Freezer'},{id:'hall',name:'Hall'},{id:'plug',name:'Desk plug'}];
function fixture() {
  const hass = makeHass({devices,entities:[
    {id:'binary_sensor.hp_defrost',name:'Heat pump Defrost',state:'off',device:'hp',platform:'mqtt'},
    {id:'binary_sensor.fridge_defrost',name:'Fridge Defrost',state:'off',device:'fridge',platform:'mqtt'},
    {id:'binary_sensor.freezer_defrost',name:'Freezer Defrost',state:'off',device:'freezer',platform:'mqtt'},
    {id:'sensor.hp_temp',name:'Heat pump Temperature',state:'35',attrs:{device_class:'temperature',unit_of_measurement:'°C'},device:'hp'},
    {id:'sensor.hall_temp_2',name:'Hall Temperature 2',state:'21',attrs:{device_class:'temperature',unit_of_measurement:'°C'},device:'hall'},
    {id:'sensor.fridge_temp',name:'Fridge Temperature',state:'4',attrs:{device_class:'temperature',unit_of_measurement:'°C'},device:'fridge'},
    {id:'sensor.plug_power',name:'Desk plug Power',state:'40',attrs:{device_class:'power',unit_of_measurement:'W'},device:'plug'},
    {id:'sensor.plug_power_2',name:'Desk plug Power 2',state:'12',attrs:{device_class:'power',unit_of_measurement:'W'},device:'plug'},
    {id:'switch.plug',name:'Desk plug',device:'plug'},
    {id:'switch.hp_defrost',name:'Heat pump Defrost mode',state:'off',device:'hp'},
    {id:'switch.fridge_defrost',name:'Fridge Defrost mode',state:'off',device:'fridge'},
  ]});
  for (const [id,short] of [['binary_sensor.hp_defrost','Defrost'],['binary_sensor.fridge_defrost','Defrost'],['binary_sensor.freezer_defrost','Defrost'],
    ['sensor.hp_temp','Temperature'],['sensor.hall_temp_2','Temperature 2'],['sensor.fridge_temp','Temperature'],['sensor.plug_power','Power'],['sensor.plug_power_2','Power 2'],
    ['switch.hp_defrost','Defrost mode'],['switch.fridge_defrost','Defrost mode']]) hass.entities[id].original_name = short;
  return hass;
}
const prefsOf = (c, ui = {}, entities = {}) => {
  const p = {...c.prefs(),ui:{heat_pump:'on',...ui},entities};
  c.prefs = () => p; c.uiPrefs = () => p.ui; c.setPrefs = change => change(p);
  return p;
};
const names = p => p.options.map(([,n])=>n);
const unique = list => assert.equal(new Set(list).size,list.length,list.join(' | '));

test('#139 heat pump defrost: full names with device, short name on tiles unchanged', () => {
  const c = cardWith(fixture());
  prefsOf(c,{heat_pump_defrost:'binary_sensor.fridge_defrost'});
  const p = c.pickOptions('ui','heat_pump_defrost'), opts = Object.fromEntries(p.options);
  assert.equal(p.value,'binary_sensor.fridge_defrost');
  assert.match(opts['binary_sensor.hp_defrost'],/^Heat pump Defrost · /);
  assert.match(opts['binary_sensor.fridge_defrost'],/^Fridge Defrost · /);
  assert.match(opts['binary_sensor.freezer_defrost'],/^Freezer Defrost · /);
  unique(names(p));
  // best matches stay on top (order from heatPumpOptions unchanged)
  assert.equal(p.options[1][0],'binary_sensor.hp_defrost');
  assert.equal(c.labelFor(c.row('binary_sensor.hp_defrost')),'Defrost');
});

test('#139 numbered names keep device prefix in lists (GENERIC_NAME from #138)', () => {
  const c = cardWith(fixture());
  prefsOf(c);
  const opts = Object.fromEntries(c.pickOptions('ui','outdoor_temp').options);
  assert.match(opts['sensor.hall_temp_2'],/^Hall Temperature 2 · /);
  assert.match(opts['sensor.hp_temp'],/^Heat pump Temperature · /);
  assert.match(opts['sensor.fridge_temp'],/^Fridge Temperature · /);
  const sock = Object.fromEntries(c.pickOptions('sockpow','switch.plug').options);
  assert.match(sock['sensor.plug_power'],/^Desk plug Power · /);
  assert.match(sock['sensor.plug_power_2'],/^Desk plug Power 2 · /);
});

test('#139 identical names: device, then integration, then entity ID as last resort', () => {
  const hass = fixture();
  for (const id of ['sensor.hp_temp','sensor.hall_temp_2','sensor.fridge_temp']) hass.states[id].attributes.friendly_name = 'Temperature';
  delete hass.entities['sensor.fridge_temp'].device_id;
  hass.entities['sensor.fridge_temp'].platform = 'zha';
  for (const id of ['sensor.extra','sensor.extra2']) {
    hass.states[id] = {...hass.states['sensor.fridge_temp'],entity_id:id};
    hass.entities[id] = {...hass.entities['sensor.fridge_temp'],entity_id:id,platform:'mqtt'};
  }
  const c = cardWith(hass);
  prefsOf(c);
  const p = c.pickOptions('ui','outdoor_temp'), opts = Object.fromEntries(p.options);
  unique(names(p));
  assert.match(opts['sensor.hp_temp'],/^Temperature · Heat pump · /);
  assert.match(opts['sensor.hall_temp_2'],/^Temperature · Hall · /);
  assert.match(opts['sensor.fridge_temp'],/^Temperature · zha · /);
  assert.match(opts['sensor.extra'],/^Temperature · mqtt · sensor\.extra · /);
  assert.match(opts['sensor.extra2'],/^Temperature · mqtt · sensor\.extra2 · /);
});

test('#139 missing friendly name: device + entity name, else entity ID', () => {
  const hass = fixture();
  delete hass.states['sensor.hp_temp'].attributes.friendly_name;
  hass.states['sensor.fridge_temp'].attributes.friendly_name = 'sensor.fridge_temp';
  delete hass.entities['sensor.fridge_temp'];
  const c = cardWith(hass);
  prefsOf(c);
  const opts = Object.fromEntries(c.pickOptions('ui','outdoor_temp').options);
  assert.match(opts['sensor.hp_temp'],/^Heat pump Temperature · /);
  assert.match(opts['sensor.fridge_temp'],/^sensor\.fridge_temp · /);
});

test('#139 custom names win (Aura name, YAML labels) and stored IDs stay the same', () => {
  const c = cardWith(fixture(),{language:'en',labels:{en:{'Defrost mode':'Ice guard'}}});
  const p = prefsOf(c,{quick:['switch.hp_defrost'],heat_pump_defrost:'binary_sensor.hp_defrost'},{'binary_sensor.fridge_defrost':{name:'My fridge'}});
  const before = structuredClone(p);
  const hp = Object.fromEntries(c.pickOptions('ui','heat_pump_defrost').options);
  assert.match(hp['binary_sensor.fridge_defrost'],/^My fridge · /);
  const quick = c.pickOptions('ui','quick'), q = Object.fromEntries(quick.options);
  assert.deepEqual([...quick.selected],['switch.hp_defrost']);
  // a YAML label on the short name is a custom name: kept, duplicates get the device
  assert.match(q['switch.hp_defrost'],/^Ice guard · Heat pump/);
  assert.match(q['switch.fridge_defrost'],/^Ice guard · Fridge/);
  for (const key of ['quick','outdoor_temp','energy_tile','greeting_entity','notice_entities','pets','people','todo_lists','heat_pump_defrost','heat_pump_status']) c.pickOptions('ui',key);
  c.pickOptions('tab_add','home'); c.pickOptions('energy','home_power'); c.pickOptions('price'); c.pickOptions('sockpow','switch.plug');
  assert.deepEqual(structuredClone(p),before);
});

test('#139 every entity list in Settings has distinct names', () => {
  const c = cardWith(fixture());
  prefsOf(c);
  for (const key of ['quick','outdoor_temp','energy_tile','notice_entities','heat_pump_defrost','heat_pump_status','heat_pump_flow_temp','heat_pump_power'])
    unique(names(c.pickOptions('ui',key)));
  unique(names(c.pickOptions('tab_add','home')));
  unique(names(c.pickOptions('energy','home_power')));
});
