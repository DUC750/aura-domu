// #413: sound in the camera window: off at the start, turned on with a tap, only for streams that have sound
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const ARLO = {id:'camera.aarlo_front', name:'Front', state:'idle', platform:'aarlo', attrs:{entity_picture:'/api/camera_proxy/camera.aarlo_front?token=one'}};
const OTHER = {id:'camera.garden', name:'Garden', state:'idle', platform:'generic', attrs:{entity_picture:'/api/camera_proxy/camera.garden?token=two'}};

function setup() {
  const {AuraDomu, run} = loadCard();
  run(`
    globalThis.timers = [];
    globalThis.setTimeout = (fn,ms) => timers.push({fn,ms});
    globalThis.clearTimeout = id => { if (timers[id - 1]) timers[id - 1].off = true; };
    customElements.define('hui-picture-entity-card', class {});
    globalThis.hosts = [];
    document.createElement = tag => {
      if (tag === 'hui-picture-entity-card') return {setConfig(config) { this.config = config; }};
      const on = {}, host = {dataset:{}, isConnected:false, setAttribute(){}, addEventListener(t,f){ on[t] = f; }, emit(t,detail,from){ on[t]?.({detail, composedPath:() => [from]}); }, append(card){ this.card = card; }, remove(){ this.isConnected = false; }};
      hosts.push(host);
      return host;
    };
  `);
  const c = new AuraDomu();
  c.config = {language:'en'};
  c._hass = makeHass({entities:[ARLO, OTHER]});
  c.applyLang();
  c.queue = () => {};
  const sig = c.signatures = {};
  let visual = '', box = null;
  const dialog = {open:false, showModal(){ this.open = true; }, close(){ this.open = false; }, contains:()=>false};
  c.setHTML = (sel, v) => {
    if (sig[sel] === v) return;
    sig[sel] = v;
    if (!sel.includes('"visual"')) return;
    visual = v;
    const id = v.match(/data-player="([^"]+)"/)?.[1];
    const btn = {innerHTML:'', title:'', setAttribute(k, v){ this[k] = v; }};
    box = id ? {dataset:{player:id}, innerHTML:'', btn, querySelector:s => s === '.pop-cam-sound' ? btn : null, append(h){ h.isConnected = true; }} : null;
  };
  c.$ = sel => sel.startsWith('.aura-dialog') ? dialog : null;
  c.shadowRoot = {activeElement:null, querySelector:s => s.includes('data-player') ? box : null, querySelectorAll:() => []};
  return {c, run, visual:() => visual, box:() => box, hosts:run('hosts'), timers:run('timers')};
}
const player = (localName, {paused = false, play = async () => {}} = {}) => {
  const video = {muted:true, paused, play};
  return {localName, muted:true, video, shadowRoot:{querySelector:s => s === 'video' ? video : null}};
};
const flush = async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); };
const tap = c => c.click({target:{closest:s => s === 'button' ? {dataset:{act:'cam-sound'}, setAttribute(){}} : null}, preventDefault(){}, stopPropagation(){}});
const start = (host, p, hasAudio = true) => { host.emit('load', undefined, p); host.emit('streams', {hasVideo:true, hasAudio}, p); };

test('the window opens muted; a tap turns the sound on and off', () => {
  const {c, box, hosts} = setup();
  c.details(ARLO.id);
  const p = player('ha-web-rtc-player');
  start(hosts[0], p);
  assert.equal(hosts[0].dataset.audio, '');
  assert.equal(p.video.muted, true);
  assert.equal(box().btn.title, 'Turn on camera sound');
  tap(c);
  assert.equal(p.video.muted, false);
  assert.equal(p.muted, false, 'a redraw of the player must not mute it again');
  assert.equal(box().btn['aria-label'], 'Mute camera');
  tap(c);
  assert.equal(p.video.muted, true);
  assert.equal(box().btn.title, 'Turn on camera sound');
});

test('no button for a camera without sound, before the picture and after it is lost', () => {
  const {c, hosts} = setup();
  c.details(ARLO.id);
  const p = player('ha-hls-player');
  hosts[0].emit('streams', {hasVideo:true, hasAudio:true}, p);
  assert.equal(hosts[0].dataset.audio, undefined, 'HLS reports its tracks before the picture');
  hosts[0].emit('load', undefined, p);
  assert.equal(hosts[0].dataset.audio, '');
  hosts[0].emit('streams', {hasVideo:false, hasAudio:false}, p);
  assert.equal(hosts[0].dataset.audio, undefined);
  start(hosts[0], player('ha-web-rtc-player'), false);
  assert.equal(hosts[0].dataset.audio, undefined);
  const css = readFileSync(new URL('../src/aura-domu.js', import.meta.url), 'utf8');
  assert.match(css, /\n\.pop-cam-sound\{display:none;/);
  assert.match(css, /\n\.pop-cam:has\(\[data-playing\]\[data-audio\]\) \.pop-cam-sound\{display:grid\}/);
});

test('when Home Assistant changes from HLS to WebRTC, the sound moves to the new player', () => {
  const {c, hosts} = setup();
  c.details(ARLO.id);
  const hls = player('ha-hls-player'), rtc = player('ha-web-rtc-player');
  start(hosts[0], hls);
  tap(c);
  start(hosts[0], rtc);
  assert.equal(hls.video.muted, true);
  assert.equal(rtc.video.muted, false);
});

test('when the browser refuses sound, the picture keeps playing muted', async () => {
  const {c, box, hosts} = setup();
  c.details(ARLO.id);
  const p = player('ha-web-rtc-player', {paused:true, play:async () => { if (!p.video.muted) throw new Error('NotAllowedError'); p.video.paused = false; }});
  start(hosts[0], p);
  tap(c);
  await flush();
  assert.equal(p.video.muted, true);
  assert.equal(p.video.paused, false);
  assert.equal(box().btn.title, 'Turn on camera sound');
});

test('closing the window mutes the camera and the next opening starts muted', () => {
  const {c, hosts} = setup();
  c.details(ARLO.id);
  const p = player('ha-web-rtc-player');
  start(hosts[0], p);
  tap(c);
  c.stopPopPlayer();
  assert.equal(p.video.muted, true);
  c.renderEditor();
  assert.equal(c.popPlayer?.sound ?? false, false);
  assert.doesNotThrow(() => tap(c));
});
