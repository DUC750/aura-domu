// #501: a thermostat that only heats has a warm dial; blue stays on devices that can also cool.
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

import fs from 'node:fs';

const BLUE = '#7aa7e0', SRC = fs.readFileSync(new URL('../src/aura-domu.js', import.meta.url), 'utf8');
function dial(modes) {
  const c = cardWith(makeHass({areas:[{id:'den', name:'Den'}], entities:[
    {id:'climate.den', area:'den', state:'heat', attrs:{hvac_modes:modes, current_temperature:20.5, temperature:20.5}}]}), {});
  const html = c.climateBody(c.row('climate.den'));
  clearTimeout(c.prefsTimer);
  const id = html.match(/stroke="url\(#([^)]+)\)"/)[1], colours = SRC.match(new RegExp(`\\['${id}',([^\\]]+)\\]`))[1];
  return {id, blue:colours.includes(BLUE)};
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

test('#501: the warm dial goes clearly from light orange to red, the other dial keeps its colours', async () => {
  const src = await (await import('node:fs/promises')).readFile(new URL('../src/aura-domu.js', import.meta.url), 'utf8');
  for (const colour of ['#f7c794', '#f08a3c', '#d93a1e', '#7aa7e0', '#e9a56b', '#e9643f']) assert.ok(src.includes(colour), colour);
});
