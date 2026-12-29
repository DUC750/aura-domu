// The energy picture names a sensor without a reading, and Settings say when the grid is only worked out
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const attrs = {unit_of_measurement:'W', device_class:'power', state_class:'measurement'};
function home({grid, battery = '-294', solar = '0', house = '494', picks = {}, panelGrid = true} = {}) {
  const c = cardWith(makeHass({language:'en', entities:[['meter', grid ?? '200'], ['bat', battery], ['pv', solar], ['house', house]].map(([k, state]) => ({id:'sensor.' + k, name:k, state, attrs}))}), {});
  c.energyPrefs = {energy_sources:panelGrid ? [{type:'grid', stat_energy_from:'sensor.kwh'}] : [], device_consumption:[]};
  const p = {...c.prefs()}; p.energy = {...p.energy, solar_power:['sensor.pv'], battery_power:['sensor.bat'], invert:['sensor.bat'], home_power:['sensor.house'], ...picks}; c.prefs = () => p;
  const now = c.energyNow(), html = {};
  return {c, now, labels:c.energyDiagram(now).labels, settings() { c.setHTML = (k, v) => { html[k] = v; }; c.queue = () => {}; c.renderSettings([], []); return Object.values(html).join(''); }};
}
const meter = {grid_power:['sensor.meter']};

test('a chosen sensor without a reading says so in the picture, a real 0 W does not', () => {
  assert.equal(home({grid:'unavailable', picks:meter}).labels['grid-s'], 'No reading');
  assert.equal(home({grid:'0', picks:meter}).labels['grid-s'], 'Grid');
  assert.equal(home({grid:'200', picks:meter}).labels['grid-s'], 'importing');
  assert.equal(home({solar:'unknown', picks:meter}).labels['solar-s'], 'No reading');
  const dead = home({battery:'unavailable', picks:meter});
  assert.equal(dead.labels.battery, '—'); assert.equal(dead.labels['battery-s'], 'No reading');
  assert.equal(dead.labels['grid-s'], 'importing', 'the meter does not depend on the battery');
});

test('Settings: a grid that is only worked out, a grid that cannot be worked out, and a chosen meter', () => {
  const worked = home(); assert.equal(worked.now.grid, 200); assert.match(worked.settings(), /Aura works out the grid from the home, solar and battery/);
  const lost = home({battery:'unavailable'}); assert.equal(lost.now.grid, undefined); assert.match(lost.settings(), /Aura does not know the grid power now/);
  assert.match(home({panelGrid:false}).settings(), /Aura does not know the grid power now/);
  assert.doesNotMatch(home({picks:meter}).settings(), /works out the grid|does not know the grid/);
});
