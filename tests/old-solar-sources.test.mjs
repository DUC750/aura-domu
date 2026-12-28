// The HA Energy dashboard often keeps old solar meters for their history. They must not hide the live solar power
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const watt = (id, state, device) => ({id, name:id, state:String(state), device, attrs:{device_class:'power', unit_of_measurement:'W', state_class:'measurement'}});
const meter = (id, state, device) => ({id, name:id, state:String(state), device, attrs:{device_class:'energy', unit_of_measurement:'kWh', state_class:'total_increasing'}});
const solar = (stat, rate) => ({type:'solar', stat_energy_from:stat, ...(rate && {stat_rate:rate})});
const make = (entities, sources, day) => {
  const c = cardWith(makeHass({language:'en', entities:[watt('sensor.grid', 409), ...entities]}), {language:'en'});
  c.energyPrefs = {energy_sources:[{type:'grid', stat_energy_from:'sensor.g', stat_rate:'sensor.grid'}, ...sources], device_consumption:[]};
  if (day) { c.loadEnergyDay = async () => {}; c.energyDayFor = c.dayKey(Date.now()); c.energyDay = day; }
  return c;
};
// one meter deleted, one unavailable, one never had a reading, one works
const mixed = [watt('sensor.pv', 80, 'inverter'), meter('sensor.old', 'unavailable', 'old'), meter('sensor.new', 'unknown', 'inverter'), meter('sensor.daily', 0.07, 'inverter')];

test('old solar meters without a reading do not hide the live solar power and home use', () => {
  for (const withPower of ['sensor.daily', 'sensor.new']) {
    const now = make(mixed, ['sensor.deleted', 'sensor.old', 'sensor.daily', 'sensor.new'].map(id=>solar(id, id === withPower && 'sensor.pv'))).energyNow();
    assert.equal(now.solar, 80, withPower);
    assert.equal(now.home, 489, withPower);
  }
});

test('a second working inverter without a power sensor still means incomplete data', () => {
  const now = make([watt('sensor.pv', 80, 'a'), meter('sensor.daily', 1, 'a'), meter('sensor.second', 5, 'b')], [solar('sensor.daily', 'sensor.pv'), solar('sensor.second')]).energyNow();
  assert.equal(now.solar, null);
  assert.equal(now.home, null);
});

test('a chosen power sensor without a reading still shows no value', () => {
  assert.equal(make([watt('sensor.pv', 'unavailable', 'a'), meter('sensor.old', 'unavailable', 'b')], [solar('sensor.daily', 'sensor.pv'), solar('sensor.old')]).energyNow().solar, null);
});

test('solar energy today skips old meters, but not a working one that has no value yet', () => {
  const sources = [solar('sensor.old'), solar('sensor.daily', 'sensor.pv')];
  const today = make(mixed, sources, {'sensor.g':3.41, 'sensor.daily':0.07}).energyToday();
  assert.equal(today.solar, 0.07);
  assert.equal(Math.round(today.home * 100) / 100, 3.48);
  assert.equal(make(mixed, sources, {'sensor.g':3.41}).energyToday().solar, null);
  assert.equal(make([...mixed, meter('sensor.second', 5, 'b')], [...sources, solar('sensor.second')], {'sensor.g':3.41, 'sensor.daily':0.07}).energyToday().solar, null);
});

const settings = c => {
  const html = {}; c.setHTML = (id, v) => { html[id] = v; }; c.queue = () => {}; c.renderSettings([], []);
  return Object.values(html).join('\n').split('<div class="energy-key">').find(x=>x.includes('<b>Solar power</b>'));
};

test('solar power chosen in Settings counts, also next to a working kWh meter of another device', () => {
  const c = make([watt('sensor.pv', 80, 'a'), meter('sensor.daily', 0.07, 'helper')], [solar('sensor.deleted'), solar('sensor.daily')]);
  assert.equal(c.energyNow().solar, undefined);
  c.setPrefs(p=>{ p.energy.solar_power = ['sensor.pv']; });
  assert.equal(c.energyNow().solar, 80);
  assert.equal(c.energyNow().home, 489);
});

test('Settings lists the solar meters without a power sensor and says when they hide the solar power', () => {
  const c = make([watt('sensor.pv', 80, 'a'), meter('sensor.daily', 0.07, 'helper')], [solar('sensor.<old>'), solar('sensor.daily')]);
  const before = settings(c);
  assert.match(before, /sensor\.daily<small>0\.1.kWh · from the HA Energy dashboard · no power sensor/);
  assert.match(before, /sensor\.&lt;old&gt;<small>No reading/);
  assert.match(before, /class="warn">Aura does not know the solar power/);
  c.setPrefs(p=>{ p.energy.solar_power = ['sensor.pv']; });
  const after = settings(c);
  assert.match(after, /sensor\.daily<small>/);
  assert.match(after, /Aura takes only kWh from them/);
  assert.doesNotMatch(after, /Aura does not know the solar power/);
});
