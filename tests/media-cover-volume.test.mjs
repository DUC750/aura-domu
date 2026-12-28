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
  assert.ok(slow.sent.length <= 3); assert.equal(slow.sent.at(-1)[1], .6);
});

test('volume: a refused command stops the steps', async () => {
  const {c, toasts} = setup();
  let calls = 0;
  c._hass.callService = async () => { calls++; throw new Error('no'); };
  await c.playerVolume(id, 'volume_set', 80);
  assert.equal(calls, 1); assert.equal(toasts.length, 1); assert.equal(c.volRamps.size, 0);
});
