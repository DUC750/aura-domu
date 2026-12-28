// Settings → Energy sensors: ⇅ must also turn the grid, solar and battery sensors when the home use comes from `power_entity` in YAML
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const watt = (id, state) => ({id, name:id, state:String(state), attrs:{device_class:'power', unit_of_measurement:'W', state_class:'measurement'}});
const now = (config, invert) => {
  const c = cardWith(makeHass({entities:[watt('sensor.g', 300), watt('sensor.s', -900), watt('sensor.b', 1200), watt('sensor.h', 800)]}), config);
  c.setPrefs(p=>{ Object.assign(p.energy, {grid_power:['sensor.g'], solar_power:['sensor.s'], battery_power:['sensor.b'], invert}); });
  return c.energyNow();
};

for (const [name, config] of [['power_entity', {power_entity:'sensor.h'}], ['energy_page.power', {energy_page:{power:'sensor.h'}}], ['no YAML', {}]]) {
  test(`⇅ turns the battery, grid and solar sensors (${name})`, () => {
    assert.equal(now(config, []).battery, 1200);
    const flipped = now(config, ['sensor.b', 'sensor.g', 'sensor.s']);
    assert.equal(flipped.battery, -1200);
    assert.equal(flipped.grid, -300);
    assert.equal(flipped.solar, 900);
  });
}

test('the home use from power_entity itself keeps its sign', () => {
  assert.equal(now({power_entity:'sensor.h'}, ['sensor.h', 'sensor.b']).home, 800);
});
