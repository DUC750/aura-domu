// #371: czujniki statystyk ładowania wybierane w Ustawieniach, bez YAML
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith, loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const kwh = {device_class:'energy', unit_of_measurement:'kWh', meter_period:'monthly'};
const STATS = [
  {id:'sensor.ev_energy', name:'EV energy', state:'100', attrs:kwh},
  {id:'sensor.ev_energy_2', name:'EV energy 2', state:'7', attrs:kwh},
  {id:'sensor.ev_cost', name:'EV cost', state:'50', attrs:{unit_of_measurement:'PLN', device_class:'monetary', meter_period:'monthly'}},
  {id:'counter.ev_sessions', name:'EV sessions', state:'9'},
  {id:'sensor.ev_text', name:'EV text', state:'hello'},
];
const CAR = [{id:'sensor.car_soc', name:'Car battery', state:'64', attrs:{device_class:'battery', unit_of_measurement:'%'}}];
const KEY = 'ev_charge:sensor.car_soc';
function setup({ev = [{name:'Car', soc:'sensor.car_soc', card:true}], entities = [...CAR, ...STATS]} = {}) {
  const c = cardWith(makeHass({language:'en', entities}), {language:'en', ...(ev === null ? {} : {energy_page:{ev}})});
  c.queue = () => {};
  const pick = (key, field, val) => { c.evChargeOptions(`${key}|${field}`).apply(val); c.invalidate(); };
  return {c, pick};
}

test('sensors chosen in Settings show the statistics on the car card', () => {
  const {c, pick} = setup();
  assert.doesNotMatch(c.evCards(), /ev-charge"/, 'nothing changes without a choice');
  pick(KEY, 'charge_energy', 'sensor.ev_energy');
  pick(KEY, 'charge_cost', 'sensor.ev_cost');
  pick(KEY, 'charge_sessions', 'counter.ev_sessions');
  const out = c.evCards();
  assert.match(out, /Charging energy<\/span><b>100 kWh/);
  assert.match(out, /Charging cost<\/span><b>50\.00 PLN/);
  assert.match(out, /Charging sessions<\/span><b>9</);
  assert.match(out, /Average cost<\/span><b>0\.50 PLN\/kWh/);
  pick(KEY, 'charge_period', 'yearly');
  assert.match(c.evCards(), /Charging statistics · this year/);
  for (const f of ['charge_energy','charge_cost','charge_sessions','charge_period']) pick(KEY, f, '');
  assert.equal(c.prefs().energy[KEY], undefined, 'clearing the last field removes the entry');
  assert.doesNotMatch(c.evCards(), /ev-charge"/);
});

test('YAML keeps working; the choice in Settings wins and can be cleared back to YAML', () => {
  const {c, pick} = setup({ev:[{name:'Car', soc:'sensor.car_soc', charge_energy:'sensor.ev_energy'}]});
  assert.match(c.evCards(), /Charging energy<\/span><b>100 kWh/);
  assert.match(c.evChargeOptions(`${KEY}|charge_energy`).options[0][1], /YAML.*sensor\.ev_energy/);
  pick(KEY, 'charge_energy', 'sensor.ev_energy_2');
  assert.match(c.evCards(), /Charging energy<\/span><b>7 kWh/);
  pick(KEY, 'charge_energy', '');
  assert.match(c.evCards(), /Charging energy<\/span><b>100 kWh/);
});

test('each car has its own sensors', () => {
  const second = {id:'sensor.van_soc', name:'Van battery', state:'20', attrs:{device_class:'battery', unit_of_measurement:'%'}};
  const {c, pick} = setup({ev:[{name:'Car', soc:'sensor.car_soc', card:true}, {name:'Van', soc:'sensor.van_soc', card:true}], entities:[...CAR, second, ...STATS]});
  pick('ev_charge:sensor.van_soc', 'charge_energy', 'sensor.ev_energy_2');
  assert.equal(c.evList()[0].charge_energy, undefined);
  assert.equal(c.evList()[1].charge_energy, 'sensor.ev_energy_2');
});

test('pickers offer only fitting sensors', () => {
  const {c} = setup();
  const ids = f => c.evChargeOptions(`${KEY}|${f}`).options.map(([v]) => v).filter(Boolean);
  assert.deepEqual([...ids('charge_energy')].sort(), ['sensor.ev_energy','sensor.ev_energy_2']);
  assert.deepEqual([...ids('charge_cost')], ['sensor.ev_cost']);
  assert.ok(ids('charge_sessions').includes('counter.ev_sessions'));
  assert.ok(!ids('charge_sessions').includes('sensor.ev_text'));
  assert.equal(c.evChargeOptions(`${KEY}|constructor`), null);
});

test('a home without a car in HA can show the charger statistics; ev: false hides everything', () => {
  const {c, pick} = setup({ev:null, entities:STATS});
  assert.equal(c.evList().length, 0);
  assert.match(c.evChargeSettings(), /data-id="ev_charge:charger\|charge_energy"/);
  pick('ev_charge:charger', 'charge_energy', 'sensor.ev_energy');
  assert.match(c.evCards(), /ev-charger[\s\S]*Charging energy<\/span><b>100 kWh/);
  assert.doesNotMatch(c.energyFlowItems((...a) => a[1]).map(x => x.key).join(), /flow:ev/, 'no empty charger tile');
  c.config = {language:'en', energy_page:{ev:false}}; c.invalidate();
  assert.equal(c.evList().length, 0);
  assert.equal(c.evChargeSettings(), '');
});

test('the Settings page has the picker tile and the saved form is checked', () => {
  const {c} = setup();
  const html = c.evChargeSettings();
  assert.match(html, /Charging statistics/);
  assert.equal((html.match(/data-pick="evcharge"/g) || []).length, 6);
  assert.match(c.constructor.toString(), /topic\('energy-charging'[^\n]*this\.evChargeSettings\(\)/);
  const {run} = loadCard();
  const out = JSON.parse(run(`JSON.stringify(normPrefs({energy:{'ev_charge:sensor.a':{charge_energy:'sensor.b',charge_cost:'<x>',charge_period:'monthly',evil:1},'ev_charge:<x>':{charge_energy:'sensor.b'},'ev_charge:sensor.c':{charge_period:'nope'}}}).energy)`));
  assert.deepEqual(out, {'ev_charge:sensor.a':{charge_energy:'sensor.b',charge_period:'monthly'}});
});
