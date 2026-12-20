// #371: statystyki ładowania dla każdego auta (i dla samej ładowarki) na zakładce Energia, z gotowych czujników HA
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const e = (id, state, attrs = {}) => ({id, name:id, state:String(state), attrs});
function setup(over = {}, evOver = {}, extra = []) {
  const base = {
    'sensor.car_battery_level': e('sensor.car_battery_level', 64, {device_class:'battery', unit_of_measurement:'%'}),
    'sensor.car_charge_energy': e('sensor.car_charge_energy', 182.46, {device_class:'energy', unit_of_measurement:'kWh', meter_period:'monthly'}),
    'sensor.car_charge_cost': e('sensor.car_charge_cost', 91.23, {unit_of_measurement:'PLN', meter_period:'monthly'}),
    'sensor.car_charge_sessions': e('sensor.car_charge_sessions', 9),
    'sensor.car_charge_solar': e('sensor.car_charge_solar', 120000, {device_class:'energy', unit_of_measurement:'Wh'}),
    'sensor.car_charge_grid': e('sensor.car_charge_grid', 40, {device_class:'energy', unit_of_measurement:'kWh'}),
    ...over};
  const h = makeHass({language:'en', entities:Object.values(base)});
  const ev = {name:'Car', soc:'sensor.car_battery_level', charge_energy:'sensor.car_charge_energy', charge_cost:'sensor.car_charge_cost',
    charge_sessions:'sensor.car_charge_sessions', charge_solar:'sensor.car_charge_solar', charge_grid:'sensor.car_charge_grid', ...evOver};
  const c = cardWith(h, {energy_page:{ev:[ev, ...extra]}});
  return {c, html:() => c.evCards()};
}

test('car card shows charging energy, cost, sessions, average cost, solar and grid energy and the period', () => {
  const out = setup().html();
  assert.match(out, /class="ev-charge"/);
  assert.match(out, /Charging statistics · this month/);
  assert.match(out, /Charging energy<\/span><b>182\.5 kWh/);
  assert.match(out, /Charging cost<\/span><b>91\.23 PLN/);
  assert.match(out, /Charging sessions<\/span><b>9</);
  assert.match(out, /Average cost<\/span><b>0\.50 PLN\/kWh/);
  // Wh przeliczone na kWh; udział PV liczony tylko z energii PV i z sieci
  assert.match(out, /From solar<\/span><b>120 kWh/);
  assert.match(out, /From the grid<\/span><b>40 kWh/);
  assert.match(out, /Solar share<\/span><b>75%/);
});

test('fields without a sensor are hidden; a sensor without a reading says so and is never shown as zero', () => {
  const out = setup({'sensor.car_charge_cost':e('sensor.car_charge_cost','unavailable',{unit_of_measurement:'PLN'})},{charge_sessions:undefined,charge_solar:undefined,charge_grid:undefined}).html();
  assert.match(out, /Charging cost<\/span><b>No reading/);
  assert.doesNotMatch(out, /Charging sessions|From solar|From the grid|Solar share|Average cost/);
  const zero = setup({'sensor.car_charge_energy':e('sensor.car_charge_energy',0,{unit_of_measurement:'kWh',meter_period:'monthly'})}).html();
  assert.match(zero, /Charging energy<\/span><b>0 kWh/);
  assert.doesNotMatch(zero, /Average cost/, 'no average cost for zero energy');
});

test('no average cost when energy and cost come from different periods; own period label wins', () => {
  const mixed = setup({'sensor.car_charge_cost':e('sensor.car_charge_cost',300,{unit_of_measurement:'EUR',meter_period:'yearly'})}).html();
  assert.doesNotMatch(mixed, /Average cost/);
  const own = setup({}, {charge_period:'last month'}).html();
  assert.match(own, /Charging statistics · last month/);
  assert.match(setup({}, {charge_period:'yearly'}).html(), /Charging statistics · this year/);
});

test('a car without charging sensors has no statistics block', () => {
  const out = setup({}, {card:true,charge_energy:undefined,charge_cost:undefined,charge_sessions:undefined,charge_solar:undefined,charge_grid:undefined}).html();
  assert.match(out, /ev-card/);
  assert.doesNotMatch(out, /ev-charge/);
});

test('an entry without a car battery (shared wallbox) is labelled as a charger, not a car', () => {
  const {c, html} = setup({}, {}, [{name:'', charge_energy:'sensor.car_charge_energy'}]);
  const out = html();
  assert.match(out, /class="tile wide-tile ev-card ev-charger"><span class="label">[^]*?Charger/);
  // na zakładce Energia: osobny kafelek z kontrolkami trybiku „Dostosuj”
  const h = {};
  c.setHTML = (sel, v) => { h[sel] = v; };
  c.$ = () => ({hidden:false});
  c.tabEdit = 'energy';
  c.ui.page = 'energy';
  c.renderEnergy(c.getModel().rows);
  assert.match(h['#energy-body'], /data-act="tab-tile-hide" data-tab="energy" data-val="ev:charger:sensor\.car_charge_energy"/);
  assert.match(h['#energy-body'], /data-act="tab-tile-hide" data-tab="energy" data-val="ev:sensor\.car_battery_level"/);
});
