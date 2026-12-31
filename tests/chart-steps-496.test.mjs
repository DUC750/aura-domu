// #496: charts of 1–24 hours with a reading every 5, 15, 30 or 60 minutes and the current, incomplete interval
import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const M = 60000, H = 60 * M, id = 'sensor.probe', now = Date.parse('2026-12-31T18:07:30Z');
const setup = () => {
  const {AuraDomu, run} = loadCard(), card = new AuraDomu();
  card.config = {}; card._hass = makeHass({language:'en', entities:[{id, state:'60', attrs:{state_class:'measurement', unit_of_measurement:'°C'}}]});
  card._hass.config = {...card._hass.config, time_zone:'UTC'}; card.applyLang(); card.ui.page = 'home';
  return {card, run};
};
const load = (run, spec, bars, {stats = () => null, history = () => [], at = now} = {}) => {
  const asked = [];
  return run('chartData')({config:{time_zone:'UTC'}, callWS:async m => {
    asked.push(m); const from = +new Date(m.start_time), to = +new Date(m.end_time);
    if (m.type.startsWith('history/')) return {[id]:history(from, to)};
    const out = [];
    for (let t = from; t < to; t += 5 * M) { const v = stats(t); if (v != null) out.push({start:t, [bars ? 'change' : 'mean']:v}); }
    return {[id]:out};
  }}, id, spec, bars, at).then(data => ({data, asked}));
};

test('the settings keep old tiles as they are and refuse steps that make no chart', () => {
  const {run} = setup(), clean = o => run('cleanSpecialTile')({type:'history', options:{entity:id, name:'', ...o}});
  assert.deepEqual({...clean({range:'24h'}).options}, {entity:id, name:'', range:'24h'});
  assert.deepEqual({...clean({range:'24h', step:'60', live:''}).options}, {entity:id, name:'', range:'24h'});
  assert.deepEqual({...clean({range:'7d', step:'5', live:'on'}).options}, {entity:id, name:'', range:'7d'});
  assert.deepEqual({...clean({range:'3h', step:'5', live:'on'}).options}, {entity:id, name:'', range:'3h', step:'5', live:'on'});
  for (const bad of [{range:'1h', step:'60'}, {range:'3h', step:'7'}, {range:'3h', step:5}, {range:'3h', live:'x'}, {range:'2h'}]) assert.equal(clean(bad), null);
});

test('a sensor that has just started shows a line from its history', async () => {
  const {card, run} = setup(), start = Date.parse('2026-12-31T17:55:00Z');
  const {data} = await load(run, '1h:5:on', false, {history:() => [{lu:start / 1000, s:'20'}, {lu:(start + 5 * M) / 1000, s:'30'}, {lu:(start + 12.5 * M - 1.25 * M) / 1000, s:'50'}]});
  assert.equal(data.points.length, 13);
  assert.deepEqual([...data.points.slice(-3)], [20, 30, 40]);
  assert.ok(data.points.slice(0, 10).every(v => v === null));
  assert.deepEqual([...data.partial.slice(-2)], [false, true]);
  const html = card.historyPlot(data, false, '°C');
  assert.match(html, /<line class="part"/); assert.match(html, /<path class="part"/); assert.match(html, /40 °C · Incomplete interval/);
});

test('finished intervals come from statistics and only the newest minutes from the history', async () => {
  const {run} = setup(), {data, asked} = await load(run, '3h:15:on', false, {stats:t => t < now - 8 * M ? 10 : null, history:from => [{lu:from / 1000, s:'40'}]});
  assert.equal(asked[0].period, '5minute');
  assert.equal(asked[1].start_time, '2026-12-31T18:00:00.000Z');
  assert.equal(data.points.length, 13);
  assert.deepEqual([...data.points.slice(-2)], [10, 40]);
  assert.equal(new Date(data.end).toISOString(), '2026-12-31T18:15:00.000Z');
});

test('hidden current interval: the chart ends with the last finished one', async () => {
  const {run} = setup(), {data} = await load(run, '6h:30:', false, {stats:() => 5});
  assert.equal(data.points.length, 12);
  assert.equal(new Date(data.end).toISOString(), '2026-12-31T18:00:00.000Z');
  assert.ok(data.partial.every(x => !x));
  assert.equal(data.next, Date.parse('2026-12-31T18:30:00Z'));
});

test('a meter adds its 5-minute changes; the current and a broken interval are marked, and no history is asked', async () => {
  const {card, run} = setup(), gap = Date.parse('2026-12-31T15:05:00Z');
  const {data, asked} = await load(run, '6h:60:on', true, {stats:t => t === gap ? null : 1});
  assert.deepEqual([...data.points], [12, 12, 12, 11, 12, 12, 1]);
  assert.deepEqual([...data.partial], [false, false, false, true, false, false, true]);
  assert.equal(asked.length, 1);
  assert.equal(card.historyPlot(data, true, 'kWh').match(/<rect class="part"/g).length, 2);
});

test('exactly at the start of an interval there is no invented reading', async () => {
  const {run} = setup(), {data} = await load(run, '1h:5:on', false, {at:Date.parse('2026-12-31T18:05:00Z'), stats:() => 7});
  assert.equal(data.points.at(-1), null); assert.equal(data.points.at(-2), 7);
});

test('24 hours every 5 minutes stay readable: a line without dots, few spoken values, times on the axis', async () => {
  const {card, run} = setup(), {data} = await load(run, '24h:5:on', false, {stats:t => 20 + (t % (6 * H)) / H, history:from => [{lu:from / 1000, s:'21'}]});
  const html = card.historyPlot(data, false, '°C');
  assert.equal(data.points.length, 289);
  assert.equal(html.match(/<circle /g).length, 1, 'only the first reading has a dot');
  assert.equal(html.match(/aria-label="([^"]*)"/)[1].split(', ').filter(x => x.includes('°C')).length, 3);
  const spans = html.match(/history-times[\s\S]*$/)[0].match(/<span/g).length;
  assert.ok(spans >= 3 && spans <= 8, String(spans));
  for (const spec of ['1h:5:on', '1h:30:on', '3h:60:on', '6h:15:', '12h:30:on']) {
    const n = card.historyPlot((await load(run, spec, false, {stats:() => 5, history:from => [{lu:from / 1000, s:'5'}]})).data, false, 'W').match(/history-times[\s\S]*$/)[0].match(/<span/g).length;
    assert.ok(n >= 3 && n <= 8, `${spec}: ${n}`);
  }
});

test('the chart is refreshed every minute and a short break keeps the last picture', async () => {
  const {card} = setup(), key = `${id}|3h:5:on|mean|°C`, wait = () => new Promise(r => setImmediate(r));
  let calls = 0, fail = false;
  card._hass.callWS = async m => { calls++; if (fail) throw new Error('offline'); return m.type.startsWith('history/') ? {[id]:[{lu:+new Date(m.start_time) / 1000, s:'5'}]} : {}; };
  card.root = {querySelectorAll:q => q === '[data-chart]' ? [{dataset:{chart:key}, closest:() => false}] : []}; card.queue = () => {};
  card.syncHistoryTiles(); await wait(); await wait();
  const first = calls; card.syncHistoryTiles(); assert.equal(calls, first, 'not asked again within a minute');
  const entry = card.historyMemo().get(key); entry.data.next = 0; fail = true;
  card.syncHistoryTiles(); await wait(); await wait();
  assert.ok(calls > first); assert.ok(card.historyMemo().get(key).data); assert.ok(!card.historyMemo().get(key).error);
});

test('the editor offers steps that fit the range and none for days', () => {
  const {card, run} = setup(), ed = run('specialTileType')('history').editor, draft = {...ed.defaults, entity:id};
  const steps = () => [...(ed.render(draft, () => '').match(/name="step">[\s\S]*?<\/select>/)?.[0] || '').matchAll(/value="(\d+)"/g)].map(m => m[1]);
  assert.deepEqual(steps(), ['5','15','30','60']);
  assert.match(ed.render(draft, () => ''), /a roast, solar power or car charging/, 'the window says what it is good for');
  draft.range = '1h'; assert.equal(ed.changed(draft, 'range'), true); assert.equal(draft.step, '5'); assert.deepEqual(steps(), ['5','15','30']);
  draft.range = '7d'; ed.changed(draft, 'range'); assert.deepEqual(steps(), []);
  assert.equal(ed.changed(draft, 'name'), false);
  assert.ok(card);
});
