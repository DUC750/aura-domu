import {readFileSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

// Aura popup for locks, garage doors/gates and covers: tapping the tile opens it instead of HA's more-info dialog
const text = v => String(v || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
function card(entities, config = {}) {
  const c = cardWith(makeHass({entities}), {language:'en', ...config});
  c.queue = () => {};
  // the card's own realm has no DOM: give it a minimal CustomEvent so the HA more-info path can run
  const realm = c.details.constructor('return this')();
  realm.CustomEvent ||= class { constructor(type, init = {}) { this.type = type; this.detail = init.detail; } };
  const html = {}, events = [];
  // the popup is drawn in parts (head, state, visual, controls, info, actions): html['.aura-dialog'] is the whole popup
  const parts = {}, sig = c.signatures ||= {};
  let skel = '';
  const compose = () => skel.replace(/(<div class="[^"]*" data-part="(\w+)"[^>]*>)<\/div>/g, (_, open, k) => `${open}${parts[k] ?? ''}</div>`);
  Object.defineProperty(html, '.aura-dialog', {enumerable:true, get: compose, set: v => { skel = v; }});
  c.setHTML = (sel, v) => {
    if (sig[sel] === v) return;
    sig[sel] = v;
    const m = sel.match(/^\.aura-dialog \[data-part="(\w+)"\]$/);
    if (m) parts[m[1]] = v; else html[sel] = v;
  };
  const dialog = {open:false, showModal(){ this.open = true; }, close(){ this.open = false; }};
  c.$ = sel => sel.startsWith('.aura-dialog') ? dialog : null;
  c.dispatchEvent = ev => { events.push(ev.type === 'hass-more-info' ? ev.detail.entityId : ev.type); return true; };
  return {c, html, events};
}
const LOCK = {id:'lock.front_door', name:'Front door', state:'locked', attrs:{supported_features:1}, device:'dev-lock'};
const LOCK_BAT = {id:'sensor.front_door_battery', name:'Front door battery', state:'15', attrs:{device_class:'battery', unit_of_measurement:'%'}, device:'dev-lock'};
const GARAGE = {id:'cover.garage_door', name:'Garage door', state:'closed', attrs:{device_class:'garage', supported_features:15, current_position:0}};

test('light popup: the brightness slider keeps inside the popup (no tile side margins on top of its full width)', () => {
  const src = readFileSync(new URL('../src/aura-domu.js', import.meta.url), 'utf8');
  assert.match(src, /\.pop-dim \.dim\{width:100%;margin:0\}/);
});

test('tapping a lock or a cover opens the Aura popup; other devices, read-only ones and popups: false keep HA more-info', () => {
  const {c, events} = card([LOCK, GARAGE, {id:'climate.living', name:'Living', state:'heat'}]);
  c.details('lock.front_door');
  assert.deepEqual({...c.editing}, {type:'devpop', id:'lock.front_door'});
  c.editing = null;
  c.details('cover.garage_door');
  assert.equal(c.editing.type, 'devpop');
  c.editing = null;
  c.details('climate.living');
  assert.equal(c.editing, null, 'a thermostat keeps HA more-info: it has more there than a popup would show');
  assert.deepEqual(events, ['climate.living']);
  c.details('lock.front_door', true);
  assert.deepEqual(events, ['climate.living','lock.front_door'], '"Details in Home Assistant" still opens HA');
  const off = card([LOCK], {popups:false});
  off.c.details('lock.front_door');
  assert.deepEqual(off.events, ['lock.front_door']);
  const ro = card([LOCK]);
  ro.c.setPrefs(q => { q.entities['lock.front_door'] = {readonly:true}; });
  ro.c.details('lock.front_door');
  assert.deepEqual(ro.events, ['lock.front_door']);
});

test('lock popup: state, Unlock needs a second tap, Lock is off when locked, Open door when supported, battery of the same device', () => {
  const {c, html} = card([LOCK, LOCK_BAT]);
  c.openEditor({type:'devpop', id:'lock.front_door'});
  let out = html['.aura-dialog'];
  assert.match(out, /<div class="pop-state" data-tone="good"[^>]*>Locked<\/div>/);
  assert.match(out, /data-act="lock" data-cmd="unlock" data-id="lock\.front_door" >/);
  assert.match(out, /data-act="lock" data-cmd="lock" data-id="lock\.front_door" disabled/);
  assert.match(out, /data-cmd="open"/);
  assert.match(text(out), /Battery 15%/);
  assert.match(out, /<div data-warn="true"><span>Battery/, 'a low battery is marked');
  assert.match(out, /data-act="ed-ha" data-val="lock\.front_door"/);
  assert.match(out, /^<button class="round pop-x" data-act="ed-close" aria-label="Close"/, '× in the top-right corner');
  assert.match(out, /<div class="pop-head" data-part="head" tabindex="-1" autofocus>/, 'focus starts on the title, so the × is not highlighted on open');
  c.lockArm = 'lock.front_door';
  c.renderEditor();
  assert.match(html['.aura-dialog'], /class="mini arm" data-act="lock" data-cmd="unlock"/);
});

test('garage popup: guarded ▲ (two taps), ■ ▼, no slider (only blinds have one, as on the tile); unavailable shows a note instead of buttons', () => {
  const {c, html} = card([GARAGE, {id:'cover.gate', name:'Gate', state:'unavailable', attrs:{device_class:'gate'}}]);
  c.openEditor({type:'devpop', id:'cover.garage_door'});
  const out = html['.aura-dialog'];
  assert.match(out, /data-tone="good"[^>]*>Closed</);
  assert.match(out, /class="mini" data-act="gate-open" data-id="cover\.garage_door"[^>]*><span class="pop-arrow" aria-hidden="true">▲<\/span>Open</, 'labelled like the lock buttons');
  c.lockArm = 'cover.garage_door:open'; c.renderEditor();
  assert.match(html['.aura-dialog'], /class="mini arm" data-act="gate-open"[^>]*><span class="pop-arrow" aria-hidden="true">▲<\/span>Tap again</, 'after the first tap it says to tap again, like Unlock');
  c.lockArm = null; c.renderEditor();
  assert.match(out, /data-act="cover" data-cmd="close_cover" data-id="cover\.garage_door" aria-label="Close" disabled/);
  assert.doesNotMatch(out, /class="cover-pos"/, 'the tile only lets the slider move blinds (coverPos), so the popup has none for a garage door');
  assert.match(text(out), /Position 0%/);
  c.openEditor({type:'devpop', id:'cover.gate'});
  assert.match(html['.aura-dialog'], /pop-state" data-tone="bad"/);
  assert.match(text(html['.aura-dialog']), /The device is unavailable\./);
  assert.doesNotMatch(html['.aura-dialog'], /data-act="(gate-open|cover)"/);
});

test('the tile buttons are unchanged after moving them into shared helpers', () => {
  const {c} = card([LOCK, GARAGE]);
  const lock = c.lockTile({entity:'lock.front_door'});
  assert.match(lock, /<span class="entity-extra lock-btns"><button class="mini" data-act="lock" data-cmd="unlock"/);
  const gate = c.coverTile({entity:'cover.garage_door'});
  assert.match(gate, /<span class="entity-extra"><button class="round" data-act="gate-open"/);
});

test('camera popup: live stream for camera_proxy (removed again when the popup closes), snapshot otherwise, off when unavailable', () => {
  const cam = {id:'camera.doorbell', name:'Doorbell', state:'idle', attrs:{entity_picture:'/api/camera_proxy/camera.doorbell?token=abc'}};
  const {c, html} = card([cam, {id:'camera.old', name:'Old', state:'unavailable', attrs:{}}]);
  c.details('camera.doorbell');
  assert.equal(c.editing.type, 'devpop');
  const out = html['.aura-dialog'];
  assert.match(out, /<div class="pop-cam"><iframe sandbox="allow-same-origin"[^>]*srcdoc="[^"]*\/api\/camera_proxy_stream\/camera\.doorbell\?token=abc/);
  assert.match(out, /data-act="ed-ha" data-val="camera\.doorbell"/);
  c.openEditor({type:'devpop', id:'camera.old'});
  assert.match(html['.aura-dialog'], /<div class="pop-cam off">/);
});

test('popup drawing in the Blinds style: blind, garage, gate, door and lock bolt; a state change plays once, opening/closing runs', () => {
  const {c, html} = card([LOCK, GARAGE, {id:'cover.gate', name:'Gate', state:'opening', attrs:{device_class:'gate', supported_features:3}},
    {id:'cover.shed', name:'Shed door', state:'open', attrs:{device_class:'door', supported_features:3}}, {id:'cover.blind', name:'Blind', state:'open', attrs:{device_class:'shade', supported_features:15, current_position:60}}]);
  const art = id => { c.openEditor({type:'devpop', id}); return (html['.aura-dialog'].match(/<div class="blind-art pop-scene[^"]*"[^>]*>/) || [''])[0]; };
  assert.match(art('lock.front_door'), /class="blind-art pop-scene bare" data-kind="lock" data-anim="" data-danim="" style="--o:0;--from:0;--d:0;--dfrom:0"/);
  assert.doesNotMatch(html[".aura-dialog"], /blind-casing|blind-sill|ps-room/, "the lock is the door and its frame bar: no window or bars above and below");
  assert.match(art('cover.garage_door'), /data-kind="garage" data-anim=""/);
  assert.match(art('cover.gate'), /data-kind="gate" data-anim="opening"/);
  assert.match(art('cover.shed'), /data-kind="door" data-anim="" style="--o:1/);
  assert.match(art('cover.blind'), /data-kind="blind" data-anim="" style="--o:0\.6;/, 'a blind shows its position, like on the Blinds page');
  // the lock opens: the bolt moves once from locked to unlocked
  c._hass = {...c._hass, states:{...c._hass.states, 'lock.front_door':{...c._hass.states['lock.front_door'], state:'unlocked'}}};
  c.model = null; c.memoCache?.clear?.();
  assert.match(art('lock.front_door'), /data-anim="change" data-t0="\d+" data-danim="" style="--o:1;--from:0;--ms:1200ms;--d:0;--dfrom:0"/, 'the bolt slides back, the door stays shut');
  // "Open door" (Nuki and others): the door swings open too
  c._hass = {...c._hass, states:{...c._hass.states, 'lock.front_door':{...c._hass.states['lock.front_door'], state:'open'}}};
  c.model = null; c.memoCache?.clear?.();
  assert.match(art('lock.front_door'), /data-danim="change" data-dt0="\d+" style="--o:1;--from:0;--ms:1200ms;--d:1;--dfrom:0;--dms:1200ms"/);
});

test('a gate slides sideways, so its buttons are ◀ (open) ■ ▶ (close), tile and popup; garage doors keep ▲ ■ ▼', () => {
  const {c} = card([GARAGE, {id:'cover.gate', name:'Gate', state:'closed', attrs:{device_class:'gate', supported_features:11}}]);
  const gate = c.coverButtons(c.row('cover.gate'));
  assert.match(gate, /data-act="gate-open"[^>]*>◀</);
  assert.match(gate, /data-cmd="close_cover"[^>]*>▶</);
  assert.match(c.coverButtons(c.row('cover.garage_door')), /data-act="gate-open"[^>]*>▲<[\s\S]*data-cmd="close_cover"[^>]*>▼</);
});

test('person popup: where they are on a map (tiles from HA\'s own map_tiles), zones, accuracy, since, phone battery; no GPS = no map', async () => {
  const {c, html} = card([
    {id:'zone.home', name:'Home', state:'1', attrs:{latitude:52.0, longitude:5.0, radius:100}},
    {id:'person.anna', name:'Anna', state:'not_home', attrs:{latitude:52.003, longitude:5.004, gps_accuracy:25, device_trackers:['device_tracker.anna_phone']}},
    {id:'device_tracker.anna_phone', name:'Anna phone', state:'not_home', attrs:{source_type:'gps', latitude:52.003, longitude:5.004, battery_level:41}},
    {id:'person.tom', name:'Tom', state:'home', attrs:{}},
  ]);
  const ws = [];
  c._hass = {...c._hass, callWS: async msg => { ws.push(msg.type); return {token:'tok 1'}; }};
  c.details('person.anna');
  assert.deepEqual({...c.editing}, {type:'devpop', id:'person.anna'});
  // no map (and so no tile request, not even the token) until "Show map"
  assert.match(html['.aura-dialog'], /<div class="pop-map pop-map-off"><button class="mini" data-act="pop-map" data-id="person\.anna">/);
  assert.match(text(html['.aura-dialog']), /The map loads through Home Assistant from OpenStreetMap\./);
  assert.doesNotMatch(html['.aura-dialog'], /<img/);
  await new Promise(r => setTimeout(r, 0));
  assert.deepEqual(ws, [], 'not even the token is asked for before "Show map"');
  c.popMapShown.add('person.anna'); c.renderEditor();
  await new Promise(r => setTimeout(r, 0));
  c.renderEditor();
  assert.deepEqual(ws, ['map_tiles/access_token']);
  const out = html['.aura-dialog'];
  assert.match(out, /<div class="pop-state" data-tone="open"[^>]*>Away<\/div>/);
  assert.match(out, /<div class="pop-map"[^>]*><div class="pm-tiles"[^>]*>(<img src="\/api\/map_tiles\/raster\/15\/\d+\/\d+\.png\?token=tok%201"[^>]*>){9}/, 'same-origin tiles from HA, like HA\'s own maps');
  assert.doesNotMatch(out, /cartocdn|CARTO/);
  c.renderEditor(); c.renderEditor();
  assert.equal(ws.length, 1, 'the token is reused (renewed every 20 minutes), not asked for on every render');
  assert.match(out, /class="pm-zone home"/, 'the home zone is drawn when it is near');
  assert.match(out, /class="pm-acc"/);
  assert.match(text(out), /Accuracy ± 25 m/);
  assert.match(out, /href="https:\/\/www\.openstreetmap\.org\/\?mlat=52\.003000&amp;mlon=5\.004000/);
  c.openEditor({type:'devpop', id:'person.tom'});
  assert.match(html['.aura-dialog'], /pop-state" data-tone="good"[^>]*>Home</);
  assert.match(html['.aura-dialog'], /class="note-line pop-nomap"/);
  assert.doesNotMatch(html['.aura-dialog'], /pop-map/);
  // own tile server
  const own = card([{id:'person.anna', name:'Anna', state:'home', attrs:{latitude:52, longitude:5}}], {map_tiles:'https://tiles.example/{z}/{x}/{y}.png'});
  own.c.details('person.anna');
  own.c.popMapShown.add('person.anna'); own.c.renderEditor();
  assert.match(own.html['.aura-dialog'], /src="https:\/\/tiles\.example\/15\//);
});

test('camera popup without a picture: small icon, not a full-size one', () => {
  const src = readFileSync(new URL('../src/aura-domu.js', import.meta.url), 'utf8');
  assert.match(src, /\.pop-cam\.off svg\{width:30px;height:30px/);
});

test('a moving gate runs once to the end and stays there: no loop, no jump back to closed when it reports open', () => {
  const {c, html} = card([{id:'cover.gate', name:'Gate', state:'closed', attrs:{device_class:'gate', supported_features:11}}]);
  const realm = c.details.constructor('return this')(), real = realm.Date.now;
  let now = 1_000_000; realm.Date.now = () => now;
  try {
    const set = state => { c._hass = {...c._hass, states:{...c._hass.states, 'cover.gate':{...c._hass.states['cover.gate'], state}}}; c.model = null; c.memoCache?.clear?.(); };
    const art = () => { c.openEditor({type:'devpop', id:'cover.gate'}); return (html['.aura-dialog'].match(/<div class="blind-art pop-scene[^"]*"[^>]*>/) || [''])[0]; };
    art();
    set('opening'); now += 100;
    const run = art();
    assert.match(run, /data-anim="opening" data-t0="1000100" style="--o:1;--from:0;--ms:15000ms"/, 'one 15 s run from closed to open');
    now += 5000;
    assert.equal(art(), run, 'the same run while it moves: the popup is not redrawn, the animation keeps going');
    // the gate reports open after 9 s: the drawing finishes from where it is (60%), it does not jump to closed
    now += 4000; set('open');
    const done = art();
    assert.match(done, /data-anim="change" data-t0="\d+" style="--o:1;--from:0\.6\d*;--ms:\d+ms"/);
    now += 3000;
    assert.match(art(), /data-anim="" style="--o:1;--from:1"/, 'then it stays open');
    // once it is fully open, opening again does not replay
    set('open'); assert.match(art(), /data-anim="" style="--o:1;--from:1"/);
  } finally { realm.Date.now = real; }
  const src = readFileSync(new URL('../src/aura-domu.js', import.meta.url), 'utf8');
  assert.doesNotMatch(src.match(/\.pop-scene[^\n]*/g).join('\n'), /infinite/, 'no looping drawing animations in the popup');
});

test('a cover that reports its position while moving: the drawing follows the position', () => {
  const {c, html} = card([{id:'cover.garage', name:'Garage', state:'opening', attrs:{device_class:'garage', supported_features:15, current_position:40}}]);
  c.openEditor({type:'devpop', id:'cover.garage'});
  assert.match(html['.aura-dialog'], /data-kind="garage" data-anim="" style="--o:0\.4;/);
});

test('■ stops a gate without position mid-way: the drawing stays where it stopped, also when HA then reports "open"', () => {
  const {c, html, calls} = card([{id:'cover.gate', name:'Gate', state:'closed', attrs:{device_class:'gate', supported_features:11}}]);
  const realm = c.details.constructor('return this')(), real = realm.Date.now;
  let now = 2_000_000; realm.Date.now = () => now;
  try {
    const set = state => { c._hass = {...c._hass, states:{...c._hass.states, 'cover.gate':{...c._hass.states['cover.gate'], state}}}; c.model = null; c.memoCache?.clear?.(); };
    const art = () => { c.openEditor({type:'devpop', id:'cover.gate'}); return (html['.aura-dialog'].match(/<div class="blind-art pop-scene[^"]*"[^>]*>/) || [''])[0]; };
    art(); set('opening'); art();
    now += 6000;                       // 6 of 15 s: 40% open
    c.popHold('cover.gate'); set('open');
    assert.match(art(), /data-anim="" style="--o:0\.4;--from:0\.4"/, 'stays at 40%');
    now += 10000; assert.match(art(), /--o:0\.4;/, 'and keeps staying there');
    set('opening'); assert.match(art(), /data-anim="opening" data-t0="\d+" style="--o:1;--from:0\.4;--ms:9000ms"/, 'opening again continues from 40%');
    set('closing'); assert.match(art(), /data-anim="closing"/);
  } finally { realm.Date.now = real; }
});

test('front door: just the door with the padlock (no bolt, handle or frame bar), always the full drawing', () => {
  const {c, html} = card([LOCK]);
  c.openEditor({type:'devpop', id:'lock.front_door'});
  const out = html['.aura-dialog'];
  assert.match(out, /<div class="blind-art pop-scene bare"[^>]*><div class="blind-well"><div class="ps-door ps-swing"><b class="ps-panel"><\/b><b class="ps-panel low"><\/b><span class="ps-badge">/);
  assert.doesNotMatch(out, /ps-jamb|ps-bolt|blind-casing|blind-sill|ps-room|<i><\/i>|<em>/);
});

test('default Aura popup: light (power + brightness), switch, sensor with a 24 h chart, motion sensor, script (Run); thermostat stays HA', async () => {
  const {c, html, events} = card([
    {id:'light.desk', name:'Desk lamp', state:'on', attrs:{brightness:128, supported_color_modes:['brightness']}},
    {id:'switch.kettle', name:'Kettle', state:'off'},
    {id:'sensor.temp', name:'Temperature', state:'21.4', attrs:{unit_of_measurement:'°C', device_class:'temperature'}},
    {id:'binary_sensor.hall_motion', name:'Hall motion', state:'on', attrs:{device_class:'motion'}},
    {id:'script.goodnight', name:'Goodnight', state:'off'},
    {id:'climate.living', name:'Living', state:'heat'},
  ]);
  c.details('light.desk');
  let out = html['.aura-dialog'];
  assert.match(out, /<button class="pop-power" data-act="toggle" data-id="light\.desk" aria-pressed="true"/);
  assert.match(out, /<input class="dim" type="range" min="1" max="100" value="50" data-id="light\.desk"/);
  assert.match(text(out), /Brightness 50%/);
  assert.match(out, /data-act="ed-ha" data-val="light\.desk"/);
  c.details('switch.kettle');
  assert.match(html['.aura-dialog'], /class="pop-power" data-act="toggle" data-id="switch\.kettle" aria-pressed="false"/);
  assert.doesNotMatch(html['.aura-dialog'], /class="dim"/);
  // sensor: one history request, then the chart
  const calls = [];
  c._hass = {...c._hass, callWS: async msg => { calls.push(msg.type); const t = Date.now() / 1000; return {'sensor.temp':[{s:'19',lu:t - 80000},{s:'23',lu:t - 40000},{s:'21.4',lu:t - 100}]}; }};
  c.details('sensor.temp');
  assert.match(html['.aura-dialog'], /<div class="pop-spark empty"/, 'room for the chart while it loads, so nothing jumps');
  await new Promise(r => setTimeout(r, 0));
  c.renderEditor();
  out = html['.aura-dialog'];
  assert.deepEqual(calls, ['history/history_during_period']);
  assert.match(out, /<div class="pop-spark"[^>]*><svg viewBox="0 0 300 70"/);
  assert.match(text(out), /23 °C 19 °C 24 h/);
  c.renderEditor(); c.renderEditor();
  assert.equal(calls.length, 1, 'no new request on every render');
  c.details('binary_sensor.hall_motion');
  assert.match(html['.aura-dialog'], /pop-state" data-tone="open"/);
  assert.doesNotMatch(html['.aura-dialog'], /pop-power|data-part="controls"/);
  c.details('script.goodnight');
  assert.match(html['.aura-dialog'], /data-act="scene" data-id="script\.goodnight"[^>]*>.*Run<\/button>/);
  c.editing = null;
  c.details('climate.living');
  assert.equal(c.editing, null);
  assert.deepEqual(events, ['climate.living']);
});

test('the popup redraws only the part that changed: map, camera and drawing are not rebuilt for a new "Last changed"', () => {
  const {c} = card([LOCK, LOCK_BAT]);
  const set = [];
  const real = c.setHTML;
  c.setHTML = (sel, v) => { const before = c.signatures[sel]; real(sel, v); if (before !== v) set.push(sel); };
  c.openEditor({type:'devpop', id:'lock.front_door'});
  set.length = 0;
  c._hass = {...c._hass, states:{...c._hass.states, 'lock.front_door':{...c._hass.states['lock.front_door'], last_changed:'2020-01-01T10:00:00Z'}}};
  c.model = null; c.memoCache?.clear?.();
  c.renderEditor();
  assert.deepEqual(set, ['.aura-dialog [data-part="info"]']);
  set.length = 0; c.renderEditor();
  assert.deepEqual(set, [], 'nothing at all when nothing changed');
});

test('two taps everywhere a protected cover opens: popup ▲, presets on a gate (tile and popup); closing presets and blinds stay one tap', () => {
  const GATE = {id:'cover.gate', name:'Gate', state:'open', attrs:{device_class:'gate', supported_features:15, current_position:30}};
  const BLIND = {id:'cover.blind', name:'Blind', state:'open', attrs:{device_class:'shade', supported_features:15, current_position:30}};
  const {c, html} = card([GATE, BLIND]);
  const sent = [];
  c.call = async (key, d, sv, data) => { sent.push(`${d}.${sv}:${data.entity_id}:${data.position ?? ''}`); return true; };
  // a real tap through the card's click dispatcher
  const click = (act, id, val) => {
    const button = {tagName:'BUTTON', dataset:{act, id, val}, disabled:false, matches: () => false, closest: sel => /button|data-act/.test(sel) ? button : null, getAttribute: () => null};
    c.click({target:button, preventDefault(){}, stopPropagation(){}});
  };
  click('cover-preset', 'cover.gate', '75');
  assert.deepEqual(sent, [], 'first tap on an opening preset only arms');
  c.openEditor({type:'devpop', id:'cover.gate'});
  assert.match(html['.aura-dialog'], /class="mini arm" data-act="cover-preset" data-id="cover\.gate" data-val="75" aria-label="Tap again"/);
  click('cover-preset', 'cover.gate', '75');
  assert.deepEqual(sent, ['cover.set_cover_position:cover.gate:75'], 'second tap moves the gate');
  click('cover-preset', 'cover.gate', '25');
  assert.deepEqual(sent.length, 2, 'closing to 25% (below the current 30%) needs no second tap, like ▼');
  click('cover-preset', 'cover.blind', '75');
  assert.equal(sent.at(-1), 'cover.set_cover_position:cover.blind:75', 'a blind is not protected: one tap');
  clearTimeout(c.lockArmTimer);
  // lock popup: Unlock and Open door arm first, like the tile
  assert.doesNotMatch(html['.aura-dialog'], /data-sure/);
});

test('person map waits for "Show map" by default (also with an own tile server); person_map: auto shows it straight away', () => {
  const ent = [{id:'person.anna', name:'Anna', state:'not_home', attrs:{latitude:52.003, longitude:5.004}}];
  for (const [cfg, auto] of [[{}, false], [{map_tiles:'https://tiles.example/{z}/{x}/{y}.png'}, false], [{person_map:'auto'}, true]]) {
    const {c, html} = card(ent, cfg);
    c.details('person.anna');
    assert.equal(!/data-act="pop-map"/.test(html['.aura-dialog']), auto, JSON.stringify(cfg));
  }
  const {c, html} = card(ent, {map_tiles:'https://tiles.example/{z}/{x}/{y}.png'});
  c.details('person.anna');
  assert.doesNotMatch(html['.aura-dialog'], /<img/, 'nothing loads before the tap');
  c.popMapShown.add('person.anna'); c.renderEditor();
  assert.match(html['.aura-dialog'], /(<img src="https:\/\/tiles\.example\/15\/\d+\/\d+\.png"[^>]*>){9}/);
  c.details('person.anna');
  assert.match(html['.aura-dialog'], /data-act="pop-map"/, 'reopening asks again');
});

test('camera popup: stream stops with the dashboard (hidden, screensaver), falls back to a snapshot when it fails', () => {
  const {c, html} = card([{id:'camera.doorbell', name:'Doorbell', state:'idle', attrs:{entity_picture:'/api/camera_proxy/camera.doorbell?token=abc'}}]);
  c.details('camera.doorbell');
  assert.match(html['.aura-dialog'], /<iframe sandbox="allow-same-origin"[^>]*data-cam="camera\.doorbell"/);
  c.popCamFailed.add('camera.doorbell'); c.renderEditor();
  assert.doesNotMatch(html['.aura-dialog'], /<iframe/, 'a failed stream is replaced by the snapshot');
  assert.match(html['.aura-dialog'], /<img src="\/api\/camera_proxy\/camera\.doorbell\?token=abc&amp;t=\d+"/);
  c.popCamFailed.clear(); c.saverOn = true; c.renderEditor();
  assert.doesNotMatch(html['.aura-dialog'], /<iframe/, 'no stream behind the screensaver');
  c.saverOn = false;
  const src = c.constructor.toString();
  // hidden page, screensaver and leaving stop the popup stream too; an ordinary redraw outside Security does not
  assert.match(src, /if \(document\.hidden\) \{ this\.stopLiveCameras\(true\);/);
  assert.match(src, /if \(on\) \{ this\.stopLiveCameras\(true\);/);
  assert.match(src, /if \(page !== 'security'\) this\.stopLiveCameras\(\);/);
});

test('"More" on device and appliance tiles opens HA more-info directly; the tile name still opens the popup', () => {
  const {c, events} = card([{id:'fan.bedroom', name:'Bedroom fan', state:'on', attrs:{percentage:50}}]);
  c.details('fan.bedroom', true);
  assert.ok(!c.editing, 'no Aura popup');
  assert.deepEqual(events, ['fan.bedroom']);
  const src = c.constructor.toString();
  assert.equal((src.match(/data-act="details" data-ha="1"/g) || []).length, 4, 'all "More" buttons are marked (device, appliance, ventilation #385), and the value of a number row (#515)');
  assert.match(src, /if \(act === 'details'\) this\.details\(id,button\.dataset\.ha === '1'\);/);
  c.details('fan.bedroom');
  assert.equal(c.editing?.type, 'devpop');
});

test('map on a Home Assistant without map_tiles (older than 2026.9): a note, no outside tile server', async () => {
  const {c, html} = card([{id:'person.anna', name:'Anna', state:'not_home', attrs:{latitude:52.003, longitude:5.004}}], {person_map:'auto'});
  c._hass = {...c._hass, callWS: async () => { throw {code:'unknown_command'}; }};
  c.details('person.anna');
  await new Promise(r => setTimeout(r, 0));
  c.renderEditor();
  assert.match(text(html['.aura-dialog']), /The map needs Home Assistant 2026\.9 or newer\./);
  assert.doesNotMatch(html['.aura-dialog'], /<img/);
});

test('review 2: a redraw outside Security keeps the popup camera stream (no restart on every HA update)', () => {
  const {c} = card([{id:'camera.door', name:'Door', state:'idle', attrs:{entity_picture:'/api/camera_proxy/camera.door?token=a'}}]);
  c.details('camera.door');
  let removed = 0;
  const frame = {remove(){ removed++; }}, visual = {querySelector: () => frame, querySelectorAll: () => [frame]};
  const sig = c.signatures['.aura-dialog [data-part="visual"]'];
  c.$ = sel => sel === '.aura-dialog [data-part="visual"]' ? visual : null;
  c.stopLiveCameras();
  assert.equal(removed, 0, 'render() outside Security leaves the popup stream alone');
  assert.equal(c.signatures['.aura-dialog [data-part="visual"]'], sig);
  c.stopLiveCameras(true);
  assert.equal(removed, 1, 'hidden page / screensaver / leaving stop it');
});

test('review 2: confirmation is cleared when the popup closes or reopens, and nothing is sent to an unavailable device', async () => {
  const lock = {id:'lock.front_door', name:'Front door', state:'locked', attrs:{supported_features:1}};
  const {c} = card([lock, {id:'cover.gate', name:'Gate', state:'closed', attrs:{device_class:'gate', supported_features:15, current_position:0}}]);
  const sent = []; c.call = async (...a) => { sent.push(a[2]); return true; };
  c.details('lock.front_door');
  await c.lockCmd('lock.front_door','unlock');
  assert.equal(c.lockArm, 'lock.front_door');
  c.details('lock.front_door');
  assert.equal(c.lockArm, null, 'reopening the popup clears the armed Unlock');
  await c.lockCmd('lock.front_door','unlock');
  assert.deepEqual(sent, [], 'one tap after reopening only arms again');
  c.disarm();
  // armed, then the lock drops off: the second tap sends nothing
  await c.lockCmd('lock.front_door','unlock');
  c.hass = {...c._hass, states:{...c._hass.states, 'lock.front_door':{...c._hass.states['lock.front_door'], state:'unavailable'}}};
  await c.lockCmd('lock.front_door','unlock');
  assert.deepEqual(sent, []);
  assert.equal(c.lockArm, null);
  // same for a gate preset (armTap)
  assert.equal(c.armTap('cover.gate:preset:50'), false);
  c.hass = {...c._hass, states:{...c._hass.states, 'cover.gate':{...c._hass.states['cover.gate'], state:'unavailable'}}};
  assert.equal(c.armTap('cover.gate:preset:50'), false, 'unavailable: the second tap does not go through');
  assert.equal(c.lockArm, null);
  assert.match(c.constructor.toString(), /if \(this\.editing\?\.type === 'devpop'\) \{ [^}]*this\.disarm\(\); \}/, 'closing the popup clears it too');
});

test('review 2: a temporary map token error says so and retries; only an HA without map_tiles gets the version note', async () => {
  const anna = [{id:'person.anna', name:'Anna', state:'not_home', attrs:{latitude:52.003, longitude:5.004}}];
  const {c, html} = card(anna, {person_map:'auto'});
  let fail = true, asked = 0;
  c._hass = {...c._hass, callWS: async () => { asked++; if (fail) throw {code:'timeout'}; return {token:'t2'}; }};
  c.details('person.anna');
  await new Promise(r => setTimeout(r, 0)); c.renderEditor();
  assert.match(text(html['.aura-dialog']), /The map is not available right now\./);
  assert.doesNotMatch(text(html['.aura-dialog']), /2026\.9/);
  fail = false;
  c.popTileToken.at -= 31e3;
  c.renderEditor(); await new Promise(r => setTimeout(r, 0)); c.renderEditor();
  assert.equal(asked, 2, 'asked again after ~30 s');
  assert.match(html['.aura-dialog'], /\/api\/map_tiles\/raster\/15\/\d+\/\d+\.png\?token=t2/);
});

test('review 2: sensor history memory starts over for another user or a new HA connection', async () => {
  const {c} = card([{id:'sensor.t', name:'T', state:'21', attrs:{unit_of_measurement:'°C'}}]);
  c._hass = {...c._hass, user:{id:'u1'}, connection:{}, callWS: async () => ({'sensor.t':[{lu:Date.now() / 1000 - 60, s:'20'}]})};
  await c.loadPopHistory('sensor.t');
  assert.equal(c.popHistMemo()['sensor.t'].pts.length, 1);
  c._hass = {...c._hass, user:{id:'u2'}};
  assert.equal(c.popHistMemo()['sensor.t'], undefined, 'other user');
  await c.loadPopHistory('sensor.t');
  c._hass = {...c._hass, connection:{}};
  assert.equal(c.popHistMemo()['sensor.t'], undefined, 'new connection');
});

test('review 3: person map only for real coordinates (null, empty, out of range = no GPS; 0,0 and edges stay valid)', () => {
  const cases = [
    [{latitude:null, longitude:null}, false],
    [{latitude:'', longitude:''}, false],
    [{latitude:91, longitude:10}, false],
    [{latitude:52, longitude:181}, false],
    [{latitude:'abc', longitude:5}, false],
    [{latitude:true, longitude:5}, false],
    [{latitude:0, longitude:0}, true],
    [{latitude:-90, longitude:180}, true],
    [{latitude:'52.003', longitude:'5.004'}, true],
  ];
  for (const [attrs, ok] of cases) {
    const {c, html} = card([{id:'person.anna', name:'Anna', state:'not_home', attrs}], {person_map:'auto', map_tiles:'https://tiles.example/{z}/{x}/{y}.png'});
    c.details('person.anna');
    const out = html['.aura-dialog'];
    assert.equal(/tiles\.example/.test(out), ok, JSON.stringify(attrs));
    if (!ok) assert.match(text(out), /No GPS location/, JSON.stringify(attrs));
  }
});

test('"Details in Home Assistant" is a gear next to the ×, not a text button at the bottom; it opens HA more-info', () => {
  const {c, html, events} = card([LOCK]);
  c.openEditor({type:'devpop', id:'lock.front_door'});
  const out = html['.aura-dialog'];
  assert.match(out, /^<button class="round pop-x"[^>]*>.*?<\/button><button class="round pop-ha" data-act="ed-ha" data-val="lock\.front_door" aria-label="Details in Home Assistant" title="Details in Home Assistant">/s);
  assert.equal((out.match(/data-act="ed-ha"/g) || []).length, 1);
  assert.doesNotMatch(text(out), /Details in Home Assistant/, 'icon only');
  const btn = {dataset:{act:'ed-ha', val:'lock.front_door'}, closest:() => null};
  c.$ = () => ({close() {}});
  c.click({target:{closest:sel => sel === 'button' ? btn : null}, preventDefault() {}, stopPropagation() {}});
  assert.deepEqual(events, ['lock.front_door']);
});
