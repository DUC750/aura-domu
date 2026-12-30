// #451: a ventilation unit chosen in Settings. The unit in the issue is made of Modbus and template entities, so it is not a device in Home Assistant
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith, loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const plain = v => JSON.parse(JSON.stringify(v));
const deg = {device_class:'temperature', unit_of_measurement:'°C', state_class:'measurement'}, flow = {unit_of_measurement:'m³/h'};
const FIELDS = {entity:'fan.rekuperator', mode:'select.rekuperator_tryb_pracy', boost:'switch.rekuperator_wietrzenie', away:'switch.rekuperator_nieobecnosc',
  outdoor:'sensor.rekuperator_temperatura_czerpnia', supply:'sensor.rekuperator_temperatura_nawiew', extract:'sensor.rekuperator_temperatura_wywiew',
  supply_flow:'sensor.rekuperator_strumien_nawiew', extract_flow:'sensor.rekuperator_strumien_wywiew', bypass:'binary_sensor.rekuperator_silownik_bypassu',
  filter_alarms:['binary_sensor.rekuperator_wymiana_filtrow'], alarms:['binary_sensor.rekuperator_alarm', 'binary_sensor.rekuperator_error']};
const unit = (extra = {}) => [
  {id:FIELDS.entity, state:'on', name:'Rekuperator', attrs:{percentage:45, supported_features:1}},
  {id:FIELDS.mode, state:'Automatyczny', name:'Tryb pracy', attrs:{options:['Automatyczny', 'Ręczny']}},
  {id:FIELDS.boost, state:'off', name:'Wietrzenie'}, {id:FIELDS.away, state:'off', name:'Nieobecność'},
  {id:FIELDS.outdoor, state:'2.4', name:'Temperatura czerpnia', attrs:deg}, {id:FIELDS.supply, state:'19.1', name:'Temperatura nawiew', attrs:deg}, {id:FIELDS.extract, state:'21.8', name:'Temperatura wywiew', attrs:deg},
  {id:FIELDS.supply_flow, state:'180', name:'Strumień nawiew', attrs:flow}, {id:FIELDS.extract_flow, state:'175', name:'Strumień wywiew', attrs:flow},
  {id:FIELDS.bypass, state:'off', name:'Siłownik bypassu'}, {id:FIELDS.filter_alarms[0], state:'off', name:'Wymiana filtrów'},
  ...FIELDS.alarms.map(id => ({id, state:'off', name:id})),
].map(e => ({noRegistry:true, ...e, ...extra}));
const found = [
  {id:'fan.airpack_ventilation', device:'ap', state:'on', name:'AirPack', attrs:{percentage:60, supported_features:1}},
  {id:'sensor.airpack_supply_temperature', device:'ap', state:'19.8', name:'AirPack supply temperature', attrs:deg},
  {id:'sensor.airpack_outside_temperature', device:'ap', state:'3.5', name:'AirPack outside temperature', attrs:deg},
];
const make = ({entities = unit(), ui = {}, config = {}, readonly = [], areas = [{id:'tech', name:'Utility'}], devices = [{id:'ap', area:'tech', name:'AirPack', model:'AirPack Home'}]} = {}) => {
  const c = cardWith(makeHass({language:'en', areas, devices, entities:[...entities, {id:'fan.bathroom_fan', state:'off', name:'Bathroom fan', noRegistry:true, attrs:{supported_features:1}}, {id:'sensor.garden_temperature', state:'5', name:'Garden', attrs:deg, noRegistry:true}]}), config);
  const prefs = {entities:Object.fromEntries(readonly.map(id => [id, {readonly:true}])), rooms:{}, cameras:{}, energy:{}, ui}, toasts = [];
  c.prefs = () => prefs;
  c.setPrefs = change => { change(prefs); c.model = null; };
  c.queue = () => {}; c.toast = t => toasts.push(t);
  const act = (name, val) => c.hrvAction(name, {dataset:{val}});
  return {c, prefs, act, toasts, pick:(key, role) => c.hrvPickOptions(`hrv|${key}|${role}`), specs:() => plain(c.hrvSpecs())};
};
const climate = c => { let html = ''; c.setHTML = (sel, h) => { if (sel === '#climate-body') html = h; }; try { c.renderClimate(c.getModel().rooms); } catch {} return html; };

test('the unit from #451: added in Settings, sensors matched by name, one card on Climate', () => {
  const {c, prefs, act, pick, specs, toasts} = make();
  assert.equal(specs().length, 0, 'Aura does not find it without a device');
  act('vent-add');
  assert.deepEqual(plain(prefs.ui.ventilation), {own1:{}});
  assert.equal(specs().length, 0);
  assert.match(c.hrvTile(), /Choose a fan or a mode/);
  assert.match(c.hrvTile(), /data-act="vent-match"[^>]* disabled/);
  pick('own1', 'entity').apply('fan.rekuperator');
  act('vent-match', 'own1');
  assert.deepEqual(plain(prefs.ui.ventilation.own1), FIELDS);
  assert.equal(toasts.at(-1), 'Sensors matched: 12');
  const [spec] = specs();
  for (const [k, v] of Object.entries(FIELDS)) assert.deepEqual(spec[k], v, k);
  assert.ok(!c.climateFans().has('fan.rekuperator'), 'not again under Fans');
  assert.ok(c.climateFans().has('fan.bathroom_fan'));
  const html = c.ventilationCard(spec);
  assert.match(html, /big-value">Automatyczny</);
  assert.match(html, /Outdoor air<\/span><b>2[.,]4/);
  assert.match(html, /Extract airflow<\/span><b>175/);
  assert.match(html, /Bypass<\/span><b>Off/);
  const page = climate(c);
  assert.equal(page.split('class="tile ventilation').length - 1, 1);
  act('vent-match', 'own1');
  assert.equal(toasts.at(-1), 'There are no more matching sensors.');
});

test('matching by name keeps what the user chose or turned off, and leaves a second unit alone', () => {
  const second = [{id:'fan.rekuperator_2', state:'on', name:'Rekuperator 2', noRegistry:true}, {id:'sensor.rekuperator_2_temperatura_wyrzutnia', state:'4', name:'Wyrzutnia 2', attrs:deg, noRegistry:true}];
  const {prefs, act, pick} = make({entities:[...unit(), ...second], ui:{ventilation:{own1:{entity:'fan.rekuperator', outdoor:'sensor.garden_temperature', away:'none', alarms:[]}}}});
  act('vent-match', 'own1');
  const u = plain(prefs.ui.ventilation.own1);
  assert.equal(u.outdoor, 'sensor.garden_temperature');
  assert.equal(u.away, 'none');
  assert.deepEqual(u.alarms, []);
  assert.equal(u.supply, FIELDS.supply);
  assert.equal(u.exhaust, undefined);
  act('vent-add');
  assert.ok(!pick('own2', 'entity').options.some(([id]) => id === 'fan.rekuperator'), 'the fan of another unit is not offered');
  pick('own2', 'entity').apply('fan.rekuperator_2');
  act('vent-match', 'own2');
  assert.deepEqual(plain(prefs.ui.ventilation.own2), {entity:'fan.rekuperator_2', extract:'sensor.rekuperator_2_temperatura_wyrzutnia'});
});

test('the beginning of the name: a fan called …_ventilation still finds its sensors', () => {
  const {prefs, act} = make({entities:[{id:'fan.airpack_ventilation', state:'on', noRegistry:true}, {id:'sensor.airpack_supply_temperature', state:'20', attrs:deg, noRegistry:true}, {id:'sensor.airpacks_outside_temperature', state:'20', attrs:deg, noRegistry:true}], ui:{ventilation:{own1:{entity:'fan.airpack_ventilation'}}}});
  act('vent-match', 'own1');
  assert.deepEqual(plain(prefs.ui.ventilation.own1), {entity:'fan.airpack_ventilation', supply:'sensor.airpack_supply_temperature'});
});

test('no second card when the unit is also in the YAML of a room; YAML wins', () => {
  const {c, specs} = make({ui:{ventilation:{own1:FIELDS}}, config:{rooms:[{id:'tech', name:'Utility', devices:[{type:'ventilation', entity:'fan.rekuperator', name:'From YAML'}]}]}});
  assert.equal(specs().length, 1);
  assert.equal(specs()[0].name, 'From YAML');
  assert.ok(!c.climateFans().has('fan.rekuperator'));
});

test('a found unit: corrected, renamed, hidden and back to automatic', () => {
  const {c, prefs, act, pick, specs} = make({entities:found}), key = 'd:ap';
  assert.equal(c.hrvList()[0].name, 'AirPack');
  assert.match(c.hrvTile(), /Found automatically/);
  pick(key, 'outdoor').apply('sensor.garden_temperature');
  pick(key, 'supply').apply('none');
  c.hrvRename(key, '  Attic unit ');
  let [spec] = specs();
  assert.equal(spec.outdoor, 'sensor.garden_temperature');
  assert.equal(spec.supply, undefined);
  assert.match(c.ventilationCard(spec), /Attic unit<\/span>/);
  assert.doesNotMatch(c.ventilationCard(spec), /Supply air</);
  act('vent-hide', key);
  assert.equal(specs().length, 0);
  assert.ok(!c.getModel().roomsCfg.some(r => (r.devices || []).some(d => d.type === 'ventilation')));
  assert.equal(c.hrvList().length, 1, 'still in Settings');
  act('vent-hide', key);
  act('vent-reset', key);
  [spec] = specs();
  assert.equal(spec.outdoor, 'sensor.airpack_outside_temperature');
  assert.equal(spec.name, 'Attic unit', 'the name stays');
  c.hrvRename(key, 'AirPack');
  assert.equal(prefs.ui.ventilation, undefined);
});

test('a fan chosen by hand is not shown again by a found unit; removing it brings the found one back', () => {
  const {c, act, specs} = make({entities:found, ui:{ventilation:{own1:{entity:'fan.airpack_ventilation', name:'Mine'}}}});
  assert.deepEqual(specs().map(s => s.name), ['Mine']);
  assert.equal(c.hrvList().length, 1);
  assert.doesNotMatch(c.ventilationCard(specs()[0]), /Supply air</, 'only the chosen sensors');
  act('vent-del', 'own1');
  assert.deepEqual(specs().map(s => s.name), ['AirPack']);
});

test('in a room the unit is one card, and its sensors are not the temperature of the room; another sensor stays', () => {
  const entities = [...unit({area:'tech', noRegistry:false}), {id:'sensor.shed_temperature', area:'tech', state:'9', name:'Shed', attrs:deg}];
  const {c} = make({entities, ui:{ventilation:{own1:{...FIELDS, outdoor:'sensor.shed_temperature'}}}});
  const room = c.getModel().roomsCfg.find(r => r.id === 'tech');
  assert.equal(room.devices.filter(d => d.type === 'ventilation').length, 1);
  assert.ok(!(room.lights || []).some(l => l.entity === 'fan.rekuperator'));
  assert.equal(room.temperature, 'sensor.shed_temperature');
});

test('the lists offer only entities that fit', () => {
  const {pick} = make({ui:{ventilation:{own1:{entity:'fan.rekuperator'}}}}), ids = role => plain(pick('own1', role).options).map(([id]) => id).filter(id => id && id !== 'none');
  assert.deepEqual(ids('entity').sort(), ['fan.bathroom_fan', 'fan.rekuperator']);
  assert.deepEqual(ids('mode'), [FIELDS.mode]);
  assert.ok(ids('supply').every(id => /temperatur/.test(id)));
  assert.deepEqual(ids('supply').at(-1), 'sensor.garden_temperature', 'the unit\'s own sensors first');
  assert.deepEqual(ids('supply_flow').sort(), [FIELDS.supply_flow, FIELDS.extract_flow].sort());
  assert.ok(ids('alarms').every(id => id.startsWith('binary_sensor.')));
  assert.equal(pick('own1', 'constructor'), null);
  assert.equal(pick('own9', 'mode'), null);
});

test('broken saved data is cleaned, and a missing fan does not break the page', () => {
  const clean = loadCard().run('cleanHrvUnits');
  assert.equal(clean([]), undefined);
  assert.equal(clean({x:{entity:'fan.a'}, 'd:q':'no'}), undefined);
  assert.deepEqual(plain(clean({own1:{entity:'none', mode:'bad id', outdoor:'none', alarms:['binary_sensor.a', 'binary_sensor.a', 5], name:7, evil:1}, own12:{mode:'select.a'}, own2:null})), {own1:{outdoor:'none', alarms:['binary_sensor.a']}});
  const {c, specs} = make({ui:{ventilation:{own1:{entity:'fan.gone', mode:'none'}, own2:{entity:'fan.rekuperator'}, own3:{entity:'fan.rekuperator'}}}});
  assert.equal(specs().length, 1);
  assert.equal(c.hrvList().length, 3);
  for (const k of ['own1', 'own2', 'own3']) c.hrvAction('vent-fold', {dataset:{val:k}});
  assert.match(c.hrvTile(), /hrv-set/);
  const odd = make({ui:{ventilation:['x']}});
  assert.equal(odd.c.hrvList().length, 0);
});

test('a view-only unit shows its readings without buttons', () => {
  const {c, specs} = make({ui:{ventilation:{own1:FIELDS}}, readonly:[FIELDS.entity, FIELDS.mode, FIELDS.boost, FIELDS.away]}), html = c.ventilationCard(specs()[0]);
  assert.match(html, /Supply air<\/span><b>19[.,]1/);
  assert.doesNotMatch(html, /data-act="toggle"|hrv-speed|data-pick="select"/);
  assert.match(html, /data-act="details"/);
});

test('Settings → Heating has the tile, with a row for every field', () => {
  const {c, act} = make({ui:{ventilation:{own1:FIELDS}}});
  act('vent-fold', 'own1');
  const html = c.hrvTile();
  assert.equal(html.match(/data-id="hrv\|own1\|/g).length, 16);
  assert.match(html, /Chosen: 2|Selected: 2/);
  assert.doesNotMatch(html, /undefined|null|\[object/);
});

test('matching by name does not put a sensor into a second field', () => {
  const twice = {id:'sensor.rekuperator_temperatura_wyrzutnia', state:'21.8', name:'Temperatura wyrzutnia', attrs:deg, noRegistry:true};
  const {prefs, act} = make({entities:[...unit(), twice], ui:{ventilation:{own1:{entity:'fan.rekuperator', extract:twice.id}}}});
  act('vent-match', 'own1');
  assert.equal(prefs.ui.ventilation.own1.extract, twice.id);
  assert.equal(prefs.ui.ventilation.own1.exhaust, undefined);
});

test('a filter sensor in % without a device class can be chosen, and extra readings get their own rows', () => {
  const more = [{id:'sensor.rekuperator_zuzycie_filtrow', state:'37', name:'Zużycie filtrów', attrs:{unit_of_measurement:'%'}, noRegistry:true},
    {id:'sensor.rekuperator_temperatura_fpx', state:'1.5', name:'Temperatura za FPX', attrs:deg, noRegistry:true}, {id:'select.rekuperator_sezon', state:'Zima', name:'Sezon', attrs:{options:['Lato','Zima']}, noRegistry:true}];
  const {c, prefs, pick, specs} = make({entities:[...unit(), ...more], ui:{ventilation:{own1:{entity:'fan.rekuperator'}}}});
  assert.ok(pick('own1', 'filter').options.some(([v]) => v === more[0].id));
  pick('own1', 'filter').apply(more[0].id);
  pick('own1', 'extra').save([more[1].id, more[2].id]);
  assert.deepEqual(plain(prefs.ui.ventilation.own1.extra), [more[1].id, more[2].id]);
  const html = c.ventilationCard(specs()[0]);
  assert.match(html, /Temperatura za FPX<\/span><b>1[.,]5/);
  assert.match(html, /Sezon<\/span><b>Zima/);
  assert.match(html, /Filter<\/span><b>37/);
});
