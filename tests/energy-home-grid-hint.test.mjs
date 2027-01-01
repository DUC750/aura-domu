// Settings → Energy sensors: home use set to the grid sensor is wrong when the home has solar panels or a battery, so Settings says so
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const watt = id => ({id, name:id, state:'1800', attrs:{device_class:'power', unit_of_measurement:'W', state_class:'measurement'}});
const settings = energy => {
  const c = cardWith(makeHass({language:'en', entities:['sensor.g','sensor.gx','sensor.b','sensor.h'].map(watt)}), {language:'en'}), html = {};
  c.setPrefs(p=>{ Object.assign(p.energy, energy); });
  c.setHTML = (id, v) => { html[id] = v; }; c.queue = () => {}; c.renderSettings([], []);
  return Object.values(html).join('\n');
};
const hint = /class="warn">This is the same sensor as the grid/;

test('the hint shows for a home with a battery or solar panels', () => {
  assert.match(settings({grid_power:['sensor.g'], battery_power:['sensor.b'], home_power:['sensor.g']}), hint);
  assert.match(settings({grid_power:['sensor.g'], solar_power:['sensor.b'], home_power:['sensor.g']}), hint);
  assert.match(settings({grid_import_power:['sensor.g'], grid_export_power:['sensor.gx'], battery_power:['sensor.b'], home_power:['sensor.g']}), hint);
});

test('no hint without solar and battery, or with a real home sensor', () => {
  assert.doesNotMatch(settings({grid_power:['sensor.g'], home_power:['sensor.g']}), hint);
  assert.doesNotMatch(settings({grid_power:['sensor.g'], battery_power:['sensor.b'], home_power:['sensor.h']}), hint);
  assert.doesNotMatch(settings({grid_power:['sensor.g'], battery_power:['sensor.b']}), hint);
});

test('the same sensor as the grid and as the panels: Settings names it, and only then', () => {
  const twin = /class="warn">The same sensor is used for the grid and the solar panels: ([^<]*?)\. Keep it/;
  const phases = ['sensor.g','sensor.gx','sensor.h'];
  const both = settings({grid_power:[...phases,'sensor.b'], solar_power:['sensor.b'], home_power:phases});
  assert.equal(both.match(twin)?.[1], 'sensor.b');
  assert.match(both, hint, 'the phases chosen as the home are named too');
  assert.match(settings({grid_import_power:['sensor.b'], grid_export_power:['sensor.gx'], solar_power:['sensor.b']}), twin);
  assert.doesNotMatch(settings({grid_power:phases, solar_power:['sensor.b']}), twin);
  assert.doesNotMatch(settings({grid_power:[...phases,'sensor.b']}), twin);
});
