import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const watt = (id, state) => ({id, name:id, state:String(state), attrs:{device_class:'power', unit_of_measurement:'W', state_class:'measurement'}});
const make = (grid, battery, extra = {}) => {
  const c = cardWith(makeHass({language:'en', entities:[watt('sensor.grid', grid), watt('sensor.battery', battery), watt('sensor.home', -13)]}), {language:'en'});
  c.energyPrefs = {energy_sources:[{type:'grid', stat_energy_from:'sensor.g', stat_rate:'sensor.grid'}, {type:'battery', stat_energy_from:'sensor.b', stat_energy_to:'sensor.c', stat_rate:'sensor.battery'}], device_consumption:[]};
  c.setPrefs(p=>{ Object.assign(p.energy, extra); });
  return c.energyNow();
};

test('a small minus between two meters is shown as 0 W of home use', () => {
  const now = make(-287, 274);
  assert.equal(now.home, 0);
  assert.equal(now.grid, -287);
  assert.equal(now.battery, 274);
  assert.equal(make(-5200, 4800).home, 0);
});

test('normal home use is not changed', () => {
  assert.equal(make(-270, 274).home, 4);
  assert.equal(make(500, 274).home, 774);
});

test('a large minus stays visible, because it usually means a reversed sensor', () => {
  assert.equal(make(-800, 274).home, -526);
});

test('a home sensor chosen by the user is shown as it is', () => {
  assert.equal(make(-287, 274, {home_power:['sensor.home']}).home, -13);
});
