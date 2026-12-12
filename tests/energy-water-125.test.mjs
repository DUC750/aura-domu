import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

// #125: water from the HA Energy dashboard (energy/get_prefs, type: water) shows like gas
const sensor = (id, state, unit, deviceClass) => ({id, name:id, state:String(state), attrs:{unit_of_measurement:unit, device_class:deviceClass}});
const plain = v => JSON.parse(JSON.stringify(v));
const water = (stat, extra = {}) => ({type:'water', stat_energy_from:stat, ...extra});

function render({entities = [], energyPage = {}, sources = [], day = {}, config = {}, costSensors = {}, currency = 'EUR', system} = {}) {
  const hass = makeHass({entities});
  hass.config = {...hass.config, currency, ...(system ? {unit_system:{...hass.config.unit_system, length:system}} : {})};
  const c = cardWith(hass, {energy_page:energyPage, ...config});
  c.energyPrefs = {energy_sources:sources, device_consumption:[]};
  c.energyCostSensors = costSensors;
  c.energyAt = Date.now();
  c.energyDayFor = c.dayKey(Date.now());
  c.energyDayAt = Date.now();
  c.energyDay = day;
  c.fillDiagram = () => {};
  const html = {}, nodes = {};
  c.setHTML = (selector, value) => { html[selector] = value; };
  c.$ = selector => nodes[selector] ??= {};
  c.renderEnergy(c.getModel().rows);
  const plain = v => String(v || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
  return {c, hero:html['#energy-hero-copy'], heroText:plain(html['#energy-hero-copy']), body:plain(html['#energy-body']), html};
}

test('#125: water from the HA Energy dashboard shows next to gas, with cost from the HA price', () => {
  const r = render({
    entities:[sensor('sensor.gas_kwh', 900, 'kWh', 'energy')],
    sources:[{type:'grid', stat_energy_from:'sensor.grid_kwh'}, {type:'gas', stat_energy_from:'sensor.gas_kwh'}, water('sensor.water_meter', {number_energy_price:2.1})],
    day:{'sensor.grid_kwh':7, 'sensor.gas_kwh':12, 'sensor.water_meter':184, 'sensor.water_meter_cost':0.39},
    costSensors:{'sensor.water_meter':'sensor.water_meter_cost'}, config:{language:'en'},
  });
  assert.match(r.heroText, /Gas today · 12 kWh/);
  assert.match(r.heroText, /Water today · 184 L/);
  assert.match(r.body, /Water today 184 L Cost €0\.39/);
});

test('#125: the Energy tab appears when only water is set up in HA', () => {
  const {c} = render({sources:[water('sensor.water_meter')], day:{'sensor.water_meter':50}});
  assert.equal(c.tabAvailable('energy'), true);
  const only = render({sources:[water('sensor.water_meter')], day:{'sensor.water_meter':50}, config:{language:'en'}});
  assert.match(only.heroText, /Water today 50 L/);
});

test('#125: several water meters are added up, one missing reading gives "—" instead of a low total', () => {
  const sources = [water('sensor.house_water', {stat_cost:'sensor.house_water_cost'}), water('sensor.garden_water', {stat_cost:'sensor.garden_water_cost'}), water('sensor.house_water')];
  const both = render({sources, day:{'sensor.house_water':120, 'sensor.garden_water':80, 'sensor.house_water_cost':0.3, 'sensor.garden_water_cost':0.2}, config:{language:'en'}});
  assert.deepEqual(plain(both.c.energyExtras().water.map(x=>x.stat)), ['sensor.house_water','sensor.garden_water']);
  assert.match(both.body, /Water today 200 L Cost €0\.50/);
  const missing = render({sources, day:{'sensor.house_water':120, 'sensor.garden_water':null}, config:{language:'en'}});
  assert.match(missing.body, /Water today — /);
  assert.doesNotMatch(missing.body, /Water today[^]*Cost/);
});

test('#125: no price in HA = water without a cost line; partly priced meters show no cost', () => {
  const none = render({sources:[water('sensor.water_meter')], day:{'sensor.water_meter':90}, config:{language:'en'}});
  assert.match(none.body, /Water today 90 L/);
  assert.doesNotMatch(none.body, /Cost/);
  const part = render({sources:[water('sensor.a', {stat_cost:'sensor.a_cost'}), water('sensor.b')], day:{'sensor.a':10, 'sensor.b':5, 'sensor.a_cost':0.1}, config:{language:'en'}});
  assert.match(part.body, /Water today 15 L/);
  assert.doesNotMatch(part.body, /Cost/);
  const noCurrency = render({sources:[water('sensor.a', {stat_cost:'sensor.a_cost'})], day:{'sensor.a':10, 'sensor.a_cost':0.1}, currency:'', config:{language:'en'}});
  assert.doesNotMatch(noCurrency.body, /Cost/);
});

test('#125: manual energy_page water options keep priority and the old tile stays as it was', () => {
  const entities = [sensor('sensor.water_yday', 230, 'L', 'water'), sensor('sensor.water_cost', 0.5, 'EUR', 'monetary')];
  const r = render({entities, energyPage:{water_yday:'sensor.water_yday', water_cost:'sensor.water_cost'}, sources:[water('sensor.water_meter')], day:{'sensor.water_meter':184}, config:{language:'en'}});
  assert.deepEqual(plain(r.c.energyExtras().water), []);
  assert.match(r.body, /Water yesterday 230 L/);
  assert.doesNotMatch(r.body, /Water today/);
  for (const key of ['water_cost','sewer_cost','water_reading']) {
    const c = render({entities, energyPage:{[key]:'sensor.water_cost'}, sources:[water('sensor.water_meter')]}).c;
    assert.deepEqual(plain(c.energyExtras().water), [], key);
  }
});

test('#125: water today asks HA for litres (gallons in imperial), gas keeps m³ / ft³', async () => {
  for (const [system, w, g] of [[undefined, 'L', 'm³'], ['mi', 'gal', 'ft³']]) {
    const hass = makeHass({});
    hass.config = {...hass.config, unit_system:{...hass.config.unit_system, ...(system ? {length:system} : {})}};
    const calls = [];
    hass.callWS = async msg => { calls.push(msg); return {change:1}; };
    const c = cardWith(hass, {});
    c.energyPrefs = {energy_sources:[{type:'gas', stat_energy_from:'sensor.gas_m3'}, water('sensor.water_meter', {stat_cost:'sensor.water_cost'})], device_consumption:[]};
    await c.loadEnergyDay();
    const unit = id => calls.find(x=>x.statistic_id === id)?.units?.volume;
    assert.equal(unit('sensor.water_meter'), w);
    assert.equal(unit('sensor.gas_m3'), g);
    assert.ok(calls.some(x=>x.statistic_id === 'sensor.water_cost'), 'cost statistic is read too');
    assert.equal(system === 'mi' ? render({sources:[water('sensor.water_meter')], day:{'sensor.water_meter':40}, system, config:{language:'en'}}).body.includes('Water today 40 gal') : true, true);
  }
});

test('#125: a water price without a cost statistic asks HA for its cost sensor (energy/info)', async () => {
  const hass = makeHass({});
  const calls = [];
  hass.callWS = async msg => {
    calls.push(msg.type);
    if (msg.type === 'energy/get_prefs') return {energy_sources:[water('sensor.water_meter', {entity_energy_price:'sensor.water_price'})], device_consumption:[]};
    if (msg.type === 'energy/info') return {cost_sensors:{'sensor.water_meter':'sensor.water_meter_cost'}};
    return null;
  };
  const c = cardWith(hass, {});
  c.invalidate = () => {}; c.queue = () => {};
  await c.loadEnergyPrefs(true);
  assert.ok(calls.includes('energy/info'));
  assert.deepEqual(plain(c.energyExtras().water), [{stat:'sensor.water_meter', cost:'sensor.water_meter_cost'}]);
});

test('#125: water with a cost statistic in HA does not need energy/info; odd sources are ignored', async () => {
  const hass = makeHass({});
  const calls = [];
  hass.callWS = async msg => {
    calls.push(msg.type);
    if (msg.type === 'energy/get_prefs') return {energy_sources:[water('sensor.w', {stat_cost:'sensor.w_cost'}), {type:'water'}, water(42), 'x'], device_consumption:[]};
    return null;
  };
  const c = cardWith(hass, {});
  c.invalidate = () => {}; c.queue = () => {};
  await c.loadEnergyPrefs(true);
  assert.ok(!calls.includes('energy/info'));
  assert.deepEqual(plain(c.energyExtras().water), [{stat:'sensor.w', cost:'sensor.w_cost'}]);
});
