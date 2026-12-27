// A battery chosen in Settings while the HA Energy dashboard has a second battery entry: the same sensor counts once,
// and Settings also shows the entry that Aura adds from the dashboard
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const watt = (id, state) => ({id, name:id, state:String(state), attrs:{device_class:'power', unit_of_measurement:'W', state_class:'measurement'}});
const battery = (n, rate) => ({type:'battery', stat_energy_from:`sensor.out${n}`, stat_energy_to:`sensor.in${n}`, stat_rate:rate});
const make = (batteries, energy, extra = []) => {
  const c = cardWith(makeHass({language:'en', entities:[watt('sensor.grid', 1330), watt('sensor.bat', 1000), watt('sensor.other', 200), watt('sensor.pv', 500)]}), {language:'en'});
  c.energyPrefs = {energy_sources:[{type:'grid', stat_energy_from:'sensor.g', stat_rate:'sensor.grid'}, ...batteries, ...extra], device_consumption:[]};
  c.setPrefs(p=>{ Object.assign(p.energy, energy); });
  return c;
};
const row = c => {
  const html = {}; c.setHTML = (id, v) => { html[id] = v; }; c.queue = () => {}; c.renderSettings([], []);
  return Object.values(html).join('\n').split('<div class="energy-key">').find(x=>x.includes('<b>Battery power</b>'));
};
const hint = /Aura also adds the sources from the HA Energy dashboard/;

test('the same battery sensor in two entries counts once, in both directions', () => {
  const twice = [battery(1, 'sensor.other'), battery(2, 'sensor.bat')];
  assert.equal(make(twice, {battery_power:['sensor.bat']}).energyNow().battery, 1000);
  const flipped = make(twice, {battery_power:['sensor.bat'], invert:['sensor.bat']}).energyNow();
  assert.equal(flipped.battery, -1000);
  assert.equal(flipped.home, 330);
});

test('two different batteries are still added together', () => {
  assert.equal(make([battery(1, 'sensor.bat'), battery(2, 'sensor.other')], {}).energyNow().battery, 1200);
});

test('the same solar sensor in two entries counts once', () => {
  const solar = n => ({type:'solar', stat_energy_from:`sensor.s${n}`, stat_rate:'sensor.pv'});
  assert.equal(make([], {}, [solar(1), solar(2)]).energyNow().solar, 500);
});

test('Settings shows the battery added from the HA Energy dashboard, with its own direction button', () => {
  const html = row(make([battery(1, 'sensor.x'), battery(2, 'sensor.other')], {battery_power:['sensor.bat']}));
  assert.match(html, /data-act="energy-flip" data-id="sensor\.bat"/);
  assert.match(html, /data-act="energy-flip" data-id="sensor\.other"/);
  assert.match(html, /from the HA Energy dashboard/);
  assert.match(html, /data-act="energy-del"[^>]*data-id="sensor\.bat"/);
  assert.doesNotMatch(html, /data-act="energy-del"[^>]*data-id="sensor\.other"/);
  assert.match(html, hint);
});

test('no extra row or hint with one battery or without an own sensor', () => {
  assert.doesNotMatch(row(make([battery(1, 'sensor.other')], {battery_power:['sensor.bat']})), hint);
  assert.doesNotMatch(row(make([battery(1, 'sensor.bat'), battery(2, 'sensor.other')], {})), hint);
});

test('"Don’t count" leaves a second sensor of the same battery out of the live values only', () => {
  // two different sensors of one battery: the own one and the one from the dashboard
  const both = [battery(1, 'sensor.x'), battery(2, 'sensor.other')];
  const c = make(both, {battery_power:['sensor.bat'], skip:['sensor.other']});
  assert.equal(make(both, {battery_power:['sensor.bat']}).energyNow().battery, 1200);
  assert.equal(c.energyNow().battery, 1000);
  assert.equal(c.energyNow().home, 2330);
  // the kWh counters of that entry stay
  assert.equal(c.energySources().battery[1].discharge, 'sensor.out2');
  const html = row(c);
  assert.match(html, /not counted/);
  assert.match(html, /data-act="energy-skip" data-id="sensor\.other"[^>]*>Count</);
  assert.match(row(make(both, {battery_power:['sensor.bat']})), /data-act="energy-skip" data-id="sensor\.other"[^>]*>Don’t count</);
});

test('an unavailable sensor that is not counted does not hide the rest; without an own sensor nothing is left out', () => {
  const gone = [battery(1, 'sensor.x'), battery(2, 'sensor.missing')];
  assert.equal(make(gone, {battery_power:['sensor.bat'], skip:['sensor.missing']}).energyNow().home, 2330);
  assert.equal(make([battery(1, 'sensor.other')], {skip:['sensor.other']}).energyNow().battery, 200);
  assert.equal(make([battery(1, 'sensor.x')], {battery_power:['sensor.bat'], skip:['sensor.bat']}).energyNow().battery, 1000);
});
