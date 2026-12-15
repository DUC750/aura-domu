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
  c.setHTML = (sel, v) => { html[sel] = v; };
  c.$ = sel => sel === '.aura-dialog' ? {open:false, showModal(){ this.open = true; }, close(){ this.open = false; }} : null;
  c.dispatchEvent = ev => { events.push(ev.type === 'hass-more-info' ? ev.detail.entityId : ev.type); return true; };
  return {c, html, events};
}
const LOCK = {id:'lock.front_door', name:'Front door', state:'locked', attrs:{supported_features:1}, device:'dev-lock'};
const LOCK_BAT = {id:'sensor.front_door_battery', name:'Front door battery', state:'15', attrs:{device_class:'battery', unit_of_measurement:'%'}, device:'dev-lock'};
const GARAGE = {id:'cover.garage_door', name:'Garage door', state:'closed', attrs:{device_class:'garage', supported_features:15, current_position:0}};

test('tapping a lock or a cover opens the Aura popup; other devices, read-only ones and popups: false keep HA more-info', () => {
  const {c, events} = card([LOCK, GARAGE, {id:'switch.fan', name:'Fan', state:'on'}]);
  c.details('lock.front_door');
  assert.deepEqual({...c.editing}, {type:'devpop', id:'lock.front_door'});
  c.editing = null;
  c.details('cover.garage_door');
  assert.equal(c.editing.type, 'devpop');
  c.editing = null;
  c.details('switch.fan');
  assert.equal(c.editing, null);
  assert.deepEqual(events, ['switch.fan']);
  c.details('lock.front_door', true);
  assert.deepEqual(events, ['switch.fan','lock.front_door'], '"Details in Home Assistant" still opens HA');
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
  c.lockArm = 'lock.front_door';
  c.renderEditor();
  assert.match(html['.aura-dialog'], /class="mini arm" data-act="lock" data-cmd="unlock"/);
});

test('garage popup: guarded ▲ (two taps), ■ ▼, position slider; unavailable shows a note instead of buttons', () => {
  const {c, html} = card([GARAGE, {id:'cover.gate', name:'Gate', state:'unavailable', attrs:{device_class:'gate'}}]);
  c.openEditor({type:'devpop', id:'cover.garage_door'});
  const out = html['.aura-dialog'];
  assert.match(out, /data-tone="good"[^>]*>Closed</);
  assert.match(out, /data-act="gate-open" data-id="cover\.garage_door"/);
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
