// #474: the 7 and 30 day charts show calendar days in the home's time zone
import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const H = 3600000, id = 'sensor.energy';
const load = async (now, tz, range = '7d', skip = () => false) => {
  const {AuraDomu, run} = loadCard(), c = new AuraDomu();
  c.config = {}; c._hass = makeHass({language:'en', entities:[{id, state:'0', attrs:{state_class:'total_increasing', unit_of_measurement:'kWh'}}]});
  c._hass.config = {...c._hass.config, time_zone:tz}; c.applyLang();
  let asked;
  const data = await run('chartData')({config:{time_zone:tz}, callWS:async m => {
    asked = m; const out = [];
    for (let t = +new Date(m.start_time); t < +new Date(m.end_time); t += H) if (!skip(t)) out.push({start:t, change:1});
    return {[id]:out};
  }}, id, range, true, +new Date(now));
  return {c, data, asked};
};

test('each bar is midnight to midnight and today is marked as incomplete', async () => {
  const {c, data} = await load('2026-12-30T18:30:00Z', 'Europe/Warsaw');
  assert.deepEqual([...data.points], [24,24,24,24,24,24,19]);
  assert.deepEqual([...data.partial], [false,false,false,false,false,false,true]);
  assert.equal(new Date(data.start).toISOString(), '2026-12-23T23:00:00.000Z');
  assert.equal(new Date(data.end).toISOString(), '2026-12-30T23:00:00.000Z');
  const html = c.historyPlot(data, true, 'kWh');
  assert.match(html, /30 Dec · 19 kWh · Incomplete day/);
  assert.match(html, /29 Dec · 24 kWh,/);
});

test('the same past day has the same value in the morning and in the evening', async () => {
  const skip = t => t % (3 * H) === 0;
  const a = (await load('2026-12-30T06:10:00Z', 'Europe/Warsaw', '7d', skip)).data, b = (await load('2026-12-30T21:10:00Z', 'Europe/Warsaw', '7d', skip)).data;
  assert.deepEqual([...a.points.slice(0,6)], [...b.points.slice(0,6)]);
  assert.notEqual(a.points[6], b.points[6]);
});

test('just after midnight there is no empty bar for the new day', async () => {
  const {data} = await load('2026-12-30T23:20:00Z', 'Europe/Warsaw');
  assert.deepEqual([...data.points], Array(7).fill(24));
  assert.ok(data.partial.every(x => !x));
});

test('days on which the clock changes have 23 or 25 hours and are complete', async () => {
  const spring = (await load('2026-03-31T10:30:00Z', 'Europe/Warsaw')).data, autumn = (await load('2026-10-27T11:30:00Z', 'Europe/Warsaw', '30d')).data;
  assert.deepEqual([...spring.points], [24,24,24,24,23,24,12]);
  assert.equal(autumn.points.length, 30);
  assert.equal(autumn.points.filter(v => v === 25).length, 1);
  for (const d of [spring, autumn]) assert.equal(d.partial.filter(Boolean).length, 1);
});

test('time zones west of UTC and with half hours', async () => {
  const la = (await load('2026-12-30T18:30:00Z', 'America/Los_Angeles')).data, india = (await load('2026-12-30T10:40:00Z', 'Asia/Kolkata')).data;
  assert.deepEqual([...la.points], [24,24,24,24,24,24,10]);
  assert.equal(india.points.length, 7);
  assert.ok(india.points.slice(0,6).every(v => v === 24));
  assert.deepEqual([...india.partial], [false,false,false,false,false,false,true]);
});

test('24 hours stay the last 24 hours', async () => {
  const {data} = await load('2026-12-30T18:30:00Z', 'Europe/Warsaw', '24h');
  assert.equal(data.points.length, 24);
  assert.equal(new Date(data.end).toISOString(), '2026-12-30T18:00:00.000Z');
});
