// #501: a thermostat that only heats has a warm dial; blue stays on devices that can also cool.
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const BLUE = '#7aa7e0';
function dial(modes) {
  const c = cardWith(makeHass({areas:[{id:'den', name:'Den'}], entities:[
    {id:'climate.den', area:'den', state:'heat', attrs:{hvac_modes:modes, current_temperature:20.5, temperature:20.5}}]}), {});
  const html = c.climateBody(c.row('climate.den'));
  clearTimeout(c.prefsTimer);
  const id = html.match(/<linearGradient id="([^"]+)"/)[1];
  assert.ok(html.includes(`stroke="url(#${id})"`), 'the arc uses the gradient of its own tile');
  return {id, blue:html.includes(BLUE)};
}

test('#501: heat-only thermostats have no blue on the dial', () => {
  for (const modes of [['off','heat'], ['off','heat','auto'], ['heat','fan_only','off']]) assert.equal(dial(modes).blue, false, modes.join());
});

test('#501: devices that can cool, and unknown ones, keep the blue start', () => {
  for (const modes of [['off','cool','heat'], ['off','heat_cool'], ['off','cool'], ['off','auto'], undefined]) assert.equal(dial(modes).blue, true, String(modes));
});

test('#501: the two dials do not share one gradient id', () => {
  assert.notEqual(dial(['off','heat']).id, dial(['off','cool','heat']).id);
});
