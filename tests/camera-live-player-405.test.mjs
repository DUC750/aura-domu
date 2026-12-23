// #405: okno kamery Arlo (integracja aarlo) pokazuje obraz na żywo z odtwarzacza Home Assistant, a nie ostatnie nagranie z MJPEG
import test from 'node:test';
import assert from 'node:assert/strict';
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
    box = id ? {dataset:{player:id}, innerHTML:'', append(h){ h.isConnected = true; }} : null;
  };
  c.$ = sel => sel.startsWith('.aura-dialog') ? dialog : null;
  c.shadowRoot = {activeElement:null, querySelector:s => s.includes('data-player') ? box : null, querySelectorAll:() => []};
  return {c, run, visual:() => visual, box:() => box, hosts:run('hosts'), timers:run('timers')};
}
const HLS = {localName:'ha-hls-player'};
const flush = async () => { for (let i = 0; i < 5; i++) await Promise.resolve(); };

test('an Arlo camera window plays the live picture in the Home Assistant player', () => {
  const {c, visual, box, hosts} = setup();
  c.details(ARLO.id);
  assert.doesNotMatch(visual(), /camera_proxy_stream/, 'the last recording is not requested');
  assert.equal(hosts.length, 1);
  const {config} = hosts[0].card;
  assert.equal(config.entity, ARLO.id);
  assert.equal(config.camera_view, 'live');
  assert.equal(config.fit_mode, 'contain');
  assert.match(box().innerHTML, /camera_proxy\/camera\.aarlo_front/);
  assert.match(box().innerHTML, /Connecting to the camera/);
  hosts[0].emit('load', undefined, HLS);
  assert.equal(hosts[0].dataset.playing, '');
});

test('the MJPEG picture inside the Home Assistant player is not taken for the live one', async () => {
  const {c, visual, hosts, timers} = setup();
  c.details(ARLO.id);
  for (const localName of ['ha-camera-stream', 'ha-mjpeg-player']) hosts[0].emit('load', undefined, {localName});
  assert.equal(hosts[0].dataset.playing, undefined, 'the last recording stays under the "Connecting" picture');
  timers.filter(t => t.ms === 30000 && !t.off).forEach(t => t.fn());
  await flush();
  assert.match(visual(), /camera_proxy_stream/, 'and the time limit still runs');
});

test('a live stream that loses its picture shows "Connecting" again and can come back', () => {
  const {c, hosts, timers} = setup();
  c.details(ARLO.id);
  const waiting = () => timers.filter(t => t.ms === 30000 && !t.off).length;
  hosts[0].emit('load', undefined, HLS);
  assert.equal(waiting(), 0);
  hosts[0].emit('streams', {hasVideo:false}, {localName:'ha-web-rtc-player'});
  assert.equal(hosts[0].dataset.playing, '', 'the other, unused player does not matter');
  hosts[0].emit('streams', {hasVideo:false}, HLS);
  assert.equal(hosts[0].dataset.playing, undefined);
  assert.equal(waiting(), 1);
  hosts[0].emit('load', undefined, HLS);
  assert.equal(hosts[0].dataset.playing, '');
  assert.equal(waiting(), 0);
});

test('the "Live" chip belongs to the player window and shows only while the player has a picture (#413)', async () => {
  const {readFileSync} = await import('node:fs');
  const css = readFileSync(new URL('../src/aura-domu.js', import.meta.url), 'utf8');
  const {c, visual, box} = setup();
  c.details(ARLO.id);
  assert.match(box().innerHTML, /class="pop-cam-live"[^>]*>Live</);
  assert.match(css, /\n\.pop-cam-live\{display:none;/);
  assert.match(css, /\n\.pop-cam:has\(\[data-playing\]\) \.pop-cam-live\{display:flex\}/);
  c.closeEditor?.();
  c.details(OTHER.id);
  assert.doesNotMatch(visual(), /pop-cam-live/, 'a plain MJPEG picture is not called live');
});

test('other cameras keep the MJPEG picture', () => {
  const {c, visual, hosts} = setup();
  c.details(OTHER.id);
  assert.match(visual(), /camera_proxy_stream\/camera\.garden/);
  assert.equal(hosts.length, 0);
});

test('HA updates and a new picture token do not restart the player', () => {
  const {c, hosts} = setup();
  c.details(ARLO.id);
  c._hass = makeHass({entities:[{...ARLO, state:'streaming', attrs:{entity_picture:'/api/camera_proxy/camera.aarlo_front?token=new'}}, OTHER]});
  c.invalidate?.();
  c.renderEditor();
  assert.equal(hosts.length, 1);
  assert.equal(hosts[0].isConnected, true);
  assert.equal(hosts[0].card.hass, c._hass, 'the player gets the new hass');
});

test('when the player does not start or breaks, the previous picture comes back, without a loop', async () => {
  for (const how of ['timeout', 'broken']) {
    const {c, visual, hosts, timers} = setup();
    c.details(ARLO.id);
    if (how === 'timeout') timers.filter(t => t.ms === 30000 && !t.off).forEach(t => t.fn());
    else { hosts[0].emit('load', undefined, HLS); hosts[0].emit('camera-stream-status-changed', {disconnected:true}); }
    await flush();
    assert.equal(hosts[0].isConnected, false, how);
    assert.match(visual(), /camera_proxy_stream\/camera\.aarlo_front/, how);
    c.renderEditor();
    assert.equal(hosts.length, 1, how);
    c.details(ARLO.id);
    assert.equal(hosts.length, 2, 'opening the window again tries again');
  }
});

test('the stream ends with the window, the screensaver, a hidden page and a lost connection', async () => {
  const stops = {
    screensaver: c => { c.stopLiveCameras(true); c.saverOn = true; c.renderEditor(); },
    hidden: (c, run) => { run('document.hidden = true'); c.stopLiveCameras(true); c.renderEditor(); },
    connection: c => { c.hass = {...c._hass, connected:false}; c.renderEditor(); },
    'other camera': c => { c.details(OTHER.id); },
  };
  for (const [name, stop] of Object.entries(stops)) {
    const {c, run, hosts} = setup();
    c.details(ARLO.id);
    stop(c, run);
    await flush();
    assert.equal(hosts[0].isConnected, false, name);
    assert.equal(c.popPlayer, null, name);
    assert.equal(hosts.length, 1, name);
    assert.equal(c.popCamFailed.size, 0, `${name}: an ordinary stop is not a failure`);
  }
  const src = setup().c.constructor.toString();
  assert.match(src, /addEventListener\('close', \(\) => \{[^\n]*this\.stopPopPlayer\(\)/);
});

test('Settings choice wins over the automatic one and is saved per camera', () => {
  const {c} = setup();
  assert.equal(c.camPlayer(ARLO.id), true);
  assert.equal(c.camPlayer(OTHER.id), false);
  c.setCamPlayer(ARLO.id, 'no');
  c.setCamPlayer(OTHER.id, 'yes');
  assert.equal(c.camPlayer(ARLO.id), false);
  assert.equal(c.camPlayer(OTHER.id), true);
  c.setCamPlayer(ARLO.id, '');
  assert.equal(c.camPlayer(ARLO.id), true);
});

test('the choice survives saving; a wrong value is dropped', () => {
  const {run} = loadCard();
  const out = run(`JSON.stringify(normPrefs({entities:{'camera.a':{camplayer:true},'camera.b':{camplayer:'x'}}}).entities)`);
  assert.deepEqual(JSON.parse(out)['camera.a'], {camplayer:true});
  assert.equal(JSON.parse(out)['camera.b']?.camplayer, undefined);
});
