// Album art that cannot load, and volume that moves smoothly after a tap on the bar
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith, loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const LOCAL = '/api/media_player_proxy/media_player.ma?token=a&cache=b', DIRECT = 'http://192.168.1.5:8097/imageproxy?x=1&y=2';
const id = 'media_player.ma';
function setup(attrs = {}, wait = 0) {
  const c = cardWith(makeHass({language:'en', entities:[{id, name:'Speaker', state:'playing', attrs:{supported_features:1 | 4 | 8 | 16384, volume_level:.2, media_title:'Song', ...attrs}}]}), {});
  const sent = [], toasts = [];
  c.queue = () => {}; c.toast = t => toasts.push(t);
  c.mediaPins = () => [id];
  c._hass.callService = async (domain, service, data) => { if (wait) await new Promise(r => setTimeout(r, wait)); sent.push([service, data.volume_level]); };
  return {c, sent, toasts};
}

test('album art: the copy served by HA first, the direct address as a fallback, nothing unsafe', () => {
  const {c} = setup({entity_picture:DIRECT, entity_picture_local:LOCAL});
  const html = c.mediaChips();
  assert.match(html, /<img data-media-art data-alt="http:\/\/192\.168\.1\.5:8097\/imageproxy\?x=1&amp;y=2" data-glyph="\w+"[^>]*src="\/api\/media_player_proxy/);
  const one = setup({entity_picture:LOCAL, entity_picture_local:null}).c.mediaChips();
  assert.match(one, /data-media-art data-glyph/); assert.doesNotMatch(one, /data-alt/);
  assert.doesNotMatch(setup({entity_picture:'javascript:alert(1)'}).c.mediaChips(), /<img/);
});

test('album art that fails: the other address, then the icon instead of a broken picture', () => {
  const {c} = setup();
  const img = {dataset:{alt:DIRECT, glyph:'speaker'}, src:LOCAL, outerHTML:'<img>', removed:false, remove() { this.removed = true; }};
  c.mediaArtFailed(img);
  assert.equal(img.src, DIRECT); assert.equal(img.dataset.alt, undefined); assert.equal(img.outerHTML, '<img>');
  c.mediaArtFailed(img);
  assert.match(img.outerHTML, /^<svg/);
  const plain = {dataset:{}, remove() { this.removed = true; }};
  c.mediaArtFailed(plain);
  assert.equal(plain.removed, true);
});

test('volume: a large change goes in small steps and ends exactly at the chosen level, up and down', async () => {
  for (const [from, to] of [[.2, 60], [.8, 10]]) {
    const {c, sent} = setup({volume_level:from});
    await c.playerVolume(id, 'volume_set', to);
    const levels = sent.map(x => x[1] * 100);
    assert.ok(levels.length >= 4, String(levels));
    assert.ok(levels.every((v, i) => !i || (to > from * 100 ? v >= levels[i - 1] : v <= levels[i - 1])), String(levels));
    assert.ok(Math.abs(levels[0] - from * 100) < 15, 'starts near the old level');
    assert.equal(Math.round(levels.at(-1)), to);
    assert.equal(c.volRamps.size, 0);
  }
});

test('volume: a small change or an unknown level is one command', async () => {
  const {c, sent} = setup();
  await c.playerVolume(id, 'volume_set', 23);
  assert.deepEqual(sent, [['volume_set', .23]]);
});

test('volume: a newer choice takes over and is not lost, a slow player gets fewer steps', async () => {
  const {c, sent} = setup({}, 40);
  const first = c.playerVolume(id, 'volume_set', 90);
  await new Promise(r => setTimeout(r, 250));
  await Promise.all([first, c.playerVolume(id, 'volume_set', 30)]);
  assert.equal(sent.at(-1)[1], .3);
  assert.ok(Math.max(...sent.map(x => x[1])) < .6, 'the first target was given up');
  const slow = setup({}, 500);
  await slow.c.playerVolume(id, 'volume_set', 60);
  // one step takes at least 900 ms here (500 for the answer, 400 of pause), so 3 or 4 fit, by the timers of the computer; a quick player gets 6 or 7
  assert.ok(slow.sent.length <= 4, String(slow.sent)); assert.equal(slow.sent.at(-1)[1], .6);
});

test('volume: a refused command stops the steps', async () => {
  const {c, toasts} = setup();
  let calls = 0;
  c._hass.callService = async () => { calls++; throw new Error('no'); };
  await c.playerVolume(id, 'volume_set', 80);
  assert.equal(calls, 1); assert.equal(toasts.length, 1); assert.equal(c.volRamps.size, 0);
});

// a player that reports the new level a moment later, like a real one
function live(entities, late = 60) {
  const make = list => makeHass({language:'en', entities:list.map(([eid, level, members]) => ({id:eid, name:eid, state:'playing', attrs:{supported_features:1 | 4 | 8 | 16384 | 524288, volume_level:level, group_members:members}}))});
  const c = cardWith(make(entities), {}), sent = [];
  c.queue = () => {}; c.toast = () => {}; c.mediaPins = () => entities.map(e => e[0]);
  const set = (eid, change) => { const e = entities.find(x => x[0] === eid); change(e); const hass = make(entities); hass.callService = service; c._hass = hass; c.model = null; c._memo = null; c.invalidate?.(); };
  const service = async (domain, name, data) => { sent.push([data.entity_id, Math.round(data.volume_level * 100)]); setTimeout(() => set(data.entity_id, e => { e[1] = data.volume_level; }), late); };
  c._hass.callService = service;
  c.playerRow = eid => { const st = c._hass.states[eid]; return st && {id:eid, domain:'media_player', name:eid, state:st.state, attrs:st.attributes}; };
  return {c, sent, set};
}
const pause = ms => new Promise(r => setTimeout(r, ms));

test('volume: a player that reports late still reaches the chosen level, also after a newer choice', async () => {
  const x = live([[id, .2, [id]]]);
  await x.c.playerVolume(id, 'volume_set', 80);
  assert.equal(x.sent.at(-1)[1], 80);
  const y = live([[id, .2, [id]]], 250), first = y.c.playerVolume(id, 'volume_set', 90);
  await pause(500);
  await Promise.all([first, y.c.playerVolume(id, 'volume_set', 30)]);
  assert.equal(y.sent.at(-1)[1], 30);
});

test('volume: a change made elsewhere wins, the rest of the steps is dropped', async () => {
  const {c, sent, set} = live([[id, .2, [id]]]), run = c.playerVolume(id, 'volume_set', 80);
  while (sent.length < 2) await pause(10);
  await pause(100); set(id, e => { e[1] = .05; });
  const n = sent.length; await run;
  assert.ok(sent.length <= n + 1, String(sent)); assert.ok(sent.at(-1)[1] < 80, String(sent));
});

test('volume: a speaker that joins during the change gets no command; leaving the page still ends at the chosen level', async () => {
  const b = 'media_player.b', d = 'media_player.d';
  const {c, sent, set} = live([[id, .2, [id, b]], [b, .3, [id, b]], [d, .1, [d]]]), run = c.playerVolume(id, 'group_volume', 70, 'all');
  await pause(500); set(id, e => { e[2] = [id, b, d]; }); await run;
  assert.ok(sent.length >= 2); assert.ok(!sent.some(x => x[0] === d), String(sent));
  const x = live([[id, .2, [id]]]); Object.defineProperty(x.c, 'isConnected', {value:true, configurable:true});
  const late = x.c.playerVolume(id, 'volume_set', 80);
  await pause(200); Object.defineProperty(x.c, 'isConnected', {value:false, configurable:true}); await late;
  assert.equal(x.sent.at(-1)[1], 80); assert.ok(x.sent.length <= 4, String(x.sent));
});

test('volume: a player with coarse levels still reaches the chosen level, up and down', async () => {
  for (const [from, to, coarse] of [[20, 80, 20], [80, 20, 20], [30, 70, 10], [100, 40, 20]]) {
    const {c, sent, set} = live([[id, from / 100, [id]]], 30), service = c._hass.callService;
    const round = async (domain, name, data) => { sent.push([id, Math.round(data.volume_level * 100)]); setTimeout(() => { set(id, e => { e[1] = Math.round(data.volume_level * 100 / coarse) * coarse / 100; }); c._hass.callService = round; }, 30); };
    assert.ok(service); c._hass.callService = round;
    await c.playerVolume(id, 'volume_set', to);
    assert.equal(sent.at(-1)[1], to, `${from}-${to} by ${coarse}: ${sent}`);
  }
});

test('volume: the steps stay equal when the player answers unevenly, so the sound does not rush, slow down and rush again', async () => {
  const {c, sent} = setup(), waits = [20, 320, 40, 260, 30, 400, 20], times = [];
  let i = 0;
  c._hass.callService = async (domain, service, data) => { times.push(Date.now()); sent.push(Math.round(data.volume_level * 100)); await pause(waits[i++ % waits.length]); };
  await c.playerVolume(id, 'volume_set', 80);
  const steps = sent.map((v, n) => v - (n ? sent[n - 1] : 20)).slice(1);
  assert.equal(sent.at(-1), 80);
  assert.ok(steps.length >= 3 && Math.max(...steps) - Math.min(...steps) <= 2, String(steps));
  assert.ok(times.every((t, n) => !n || t - times[n - 1] >= 240), 'the player gets time between the steps');
});
