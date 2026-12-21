// #354: liczniki dzienne (prąd i gaz dziś, koszty, opłaty stałe) wybierane w Ustawieniach zamiast YAML
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const ents = [
  {id:'sensor.el_use', state:'7.25', attrs:{unit_of_measurement:'kWh', device_class:'energy'}},
  {id:'sensor.el_cost', state:'2.31', attrs:{unit_of_measurement:'GBP', device_class:'monetary'}},
  {id:'sensor.el_standing', state:'0.53', attrs:{unit_of_measurement:'GBP', device_class:'monetary'}},
  {id:'sensor.gas_use', state:'21.4', attrs:{unit_of_measurement:'kWh', device_class:'energy'}},
  {id:'sensor.gas_cost', state:'1.62', attrs:{unit_of_measurement:'GBP', device_class:'monetary'}},
  {id:'sensor.gas_standing', state:'0.31', attrs:{unit_of_measurement:'GBP', device_class:'monetary'}},
  {id:'sensor.gas_rate', state:'0.06', attrs:{unit_of_measurement:'GBP/kWh'}},
];
const setup = (energy = {}, config = {}) => {
  const c = cardWith(makeHass({language:'en', entities:ents}), config);
  const base = c.prefs.bind(c);
  c.prefs = () => { const p = base(); return {...p, energy:{...p.energy, ...energy}}; };
  const html = {};
  c.setHTML = (sel, v) => { html[sel] = v; };
  c.$ = () => ({hidden:false});
  c.ui.page = 'energy';
  return {c, html, render:() => { c.renderEnergy(c.getModel().rows); return html['#energy-body'] || ''; }};
};
const prefs = {el_today:'sensor.el_use', el_cost:'sensor.el_cost', el_standing:'sensor.el_standing', gas_today_kwh:'sensor.gas_use', gas_cost:'sensor.gas_cost', gas_standing:'sensor.gas_standing'};

test('sensors chosen in Settings fill the Electricity today and Gas today tiles without YAML', () => {
  const out = setup(prefs).render();
  assert.match(out, /Electricity today[^]*?7\.3 kWh/);
  assert.match(out, /Gas today[^]*?21\.4 kWh/);
  assert.match(out, /Standing charge/);
  assert.equal((out.match(/Standing charge/g) || []).length, 2, 'electricity and gas standing charge');
});

test('the Settings choice wins over YAML, YAML still works alone', () => {
  const {c} = setup({el_today:'sensor.el_use'}, {energy_page:{el_today:'sensor.gas_use', gas_today_kwh:'sensor.gas_use'}});
  assert.equal(c.energyPage().el_today, 'sensor.el_use');
  assert.equal(c.energyPage().gas_today_kwh, 'sensor.gas_use');
  const {c:yaml} = setup({}, {energy_page:{el_today:'sensor.gas_use'}});
  assert.equal(yaml.energyPage().el_today, 'sensor.gas_use');
});

test('Settings list: one row per meter, and the picker offers only fitting sensors', () => {
  const {c} = setup();
  const tile = c.dailyMetersSettings();
  assert.match(tile, /Daily meters/);
  assert.equal((tile.match(/data-pick="meter"/g) || []).length, 8);
  const ids = key => JSON.parse(JSON.stringify(c.pickOptions("meter", key).options.map(([v]) => v)));
  assert.deepEqual(ids('el_today').filter(Boolean).sort(), ['sensor.el_use', 'sensor.gas_use']);
  assert.ok(ids('gas_cost').includes('sensor.gas_cost') && !ids('gas_cost').includes('sensor.gas_rate') && !ids('gas_cost').includes('sensor.el_use'));
  assert.deepEqual(ids('gas_rate').filter(Boolean), ['sensor.gas_rate']);
});
