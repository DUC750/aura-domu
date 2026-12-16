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

test('lock popup: state, single-tap Unlock and Open door, Lock is off when locked, battery of the same device', async () => {
  const {c, html} = card([LOCK, LOCK_BAT]);
  c.openEditor({type:'devpop', id:'lock.front_door'});
  let out = html['.aura-dialog'];
  assert.match(out, /<div class="pop-state" data-tone="good"[^>]*>Locked<\/div>/);
  assert.match(out, /data-act="lock" data-cmd="unlock" data-id="lock\.front_door" data-sure="1" >/);
  assert.match(out, /data-act="lock" data-cmd="lock" data-id="lock\.front_door" data-sure="1" disabled/);
  assert.match(out, /data-cmd="open"/);
  assert.match(text(out), /Battery 15%/);
  assert.match(out, /<div data-warn="true"><span>Battery/, 'a low battery is marked');
  assert.match(out, /data-act="ed-ha" data-val="lock\.front_door"/);
  assert.match(out, /^<button class="round pop-x" data-act="ed-close" aria-label="Close"/, '× in the top-right corner');
  assert.match(out, /<div class="pop-head" data-part="head" tabindex="-1" autofocus>/, 'focus starts on the title, so the × is not highlighted on open');
  // single tap in the popup: the buttons say so, and one tap sends the command (the tile keeps two taps)
  assert.match(out, /class="mini" data-act="lock" data-cmd="unlock" data-id="lock\.front_door" data-sure="1"/);
  assert.match(out, /data-cmd="open" data-id="lock\.front_door" data-sure="1"/);
  c.lockArm = 'lock.front_door'; c.renderEditor();
  assert.doesNotMatch(html['.aura-dialog'], /Tap again|class="mini arm"/, 'no "Tap again" in the popup');
  c.lockArm = null;
  const sent = [];
  c._hass = {...c._hass, callService: async (d, sv, data) => { sent.push(`${d}.${sv}:${data.entity_id}`); }};
  await c.lockCmd('lock.front_door', 'unlock', true);
  assert.deepEqual(sent, ['lock.unlock:lock.front_door'], 'one tap unlocks');
  await c.lockCmd('lock.front_door', 'unlock');
  assert.deepEqual(sent, ['lock.unlock:lock.front_door'], 'the tile still needs a second tap');
  clearTimeout(c.lockArmTimer);
  assert.doesNotMatch(c.lockTile({entity:'lock.front_door'}), /data-sure/);
});

test('garage popup: labelled ▲ Open (one tap), ■ ▼, position slider; unavailable shows a note instead of buttons', () => {
  const {c, html} = card([GARAGE, {id:'cover.gate', name:'Gate', state:'unavailable', attrs:{device_class:'gate'}}]);
  c.openEditor({type:'devpop', id:'cover.garage_door'});
  const out = html['.aura-dialog'];
  assert.match(out, /data-tone="good"[^>]*>Closed</);
  assert.match(out, /class="mini" data-act="gate-open" data-id="cover\.garage_door" data-sure="1"[^>]*><span class="pop-arrow" aria-hidden="true">▲<\/span>Open</, 'labelled, opens with one tap');
  c.lockArm = 'cover.garage_door:open'; c.renderEditor();
  assert.doesNotMatch(html['.aura-dialog'], /Tap again/);
  c.lockArm = null; c.renderEditor();
  assert.doesNotMatch(c.coverTile({entity:'cover.garage_door'}), /data-sure/, 'the tile keeps two taps');
  assert.match(out, /data-act="cover" data-cmd="close_cover" data-id="cover\.garage_door" aria-label="Close" disabled/);
  assert.match(out, /<input class="cover-pos" type="range"[^>]*data-id="cover\.garage_door"/);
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

test('person popup: where they are on a map (person or phone GPS), zones, accuracy, since, phone battery; no GPS = no map', () => {
  const {c, html} = card([
    {id:'zone.home', name:'Home', state:'1', attrs:{latitude:52.0, longitude:5.0, radius:100}},
    {id:'person.anna', name:'Anna', state:'not_home', attrs:{latitude:52.003, longitude:5.004, gps_accuracy:25, device_trackers:['device_tracker.anna_phone']}},
    {id:'device_tracker.anna_phone', name:'Anna phone', state:'not_home', attrs:{source_type:'gps', latitude:52.003, longitude:5.004, battery_level:41}},
    {id:'person.tom', name:'Tom', state:'home', attrs:{}},
  ]);
  c.details('person.anna');
  assert.deepEqual({...c.editing}, {type:'devpop', id:'person.anna'});
  const out = html['.aura-dialog'];
  assert.match(out, /<div class="pop-state" data-tone="open"[^>]*>Away<\/div>/);
  assert.match(out, /<div class="pop-map"[^>]*><div class="pm-tiles"[^>]*>(<img src="https:\/\/basemaps\.cartocdn\.com\/light_all\/15\/\d+\/\d+\.png"[^>]*>){9}/);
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
