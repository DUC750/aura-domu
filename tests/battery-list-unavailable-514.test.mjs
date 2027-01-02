// #514: the battery list also shows devices whose battery sensor is unavailable, at the end and not as low batteries
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const plain = v => JSON.parse(JSON.stringify(v));
const pct = (id, state, extra = {}) => ({id, name:id, state:String(state), attrs:{device_class:'battery', unit_of_measurement:'%'}, ...extra});
const bin = (id, state, extra = {}) => ({id, name:id, state, attrs:{device_class:'battery'}, ...extra});
function setup(entities, devices = []) {
  const c = cardWith(makeHass({language:'en', devices:devices.map(id=>({id})), entities}), {}), html = {};
  c.setHTML = (sel, v) => { html[sel] = v; };
  c.queue = () => {};
  const $ = c.$.bind(c); c.$ = sel => sel === '.aura-dialog' ? {} : $(sel);
  const dialog = (all = false) => { c.editing = {type:'batteries'}; c.batDlgAll = all; c.renderEditor(); return html['.aura-dialog']; };
  const lines = all => [...dialog(all).matchAll(/<b>([^<]*)<\/b><small>([^<]*)<\/small>/g)].map(m=>`${m[1]}: ${m[2].split(' · ')[0]}`);
  const lost = () => plain(c.lostBatteries(c.getModel().rows).map(r=>r.id));
  return {c, dialog, lines, lost};
}
const home = () => setup([pct('sensor.z_gone','unavailable'), bin('binary_sensor.b_gone','unknown'), pct('sensor.low',8), pct('sensor.full',90)]);

test('both views show them at the end as Unavailable, without a percentage', () => {
  const {dialog, lines} = home();
  assert.deepEqual(lines(false), ['sensor.low: 8%', 'binary_sensor.b_gone: Unavailable', 'sensor.z_gone: Unavailable']);
  assert.deepEqual(lines(true), ['sensor.low: 8%', 'sensor.full: 90%', 'binary_sensor.b_gone: Unavailable', 'sensor.z_gone: Unavailable']);
  assert.doesNotMatch(dialog(true), /NaN/);
  assert.match(dialog(true), /All \(4\)/);
  assert.match(dialog(false), /Show all \(4\)/);
  assert.match(dialog(false), /<h2>Batteries<\/h2>/);
  // neither red nor green
  assert.equal(dialog(true).match(/data-warn="false" data-lost="true"/g).length, 2);
});

test('they are not low: the chip, the notices and Silent sensors stay as they were', () => {
  const {c} = home(), rows = c.getModel().rows;
  c.setPrefs(p=>{ p.ui.notice_battery = true; p.ui.notice_silent = true; });
  assert.deepEqual(plain(c.allBatteries(rows).map(r=>r.id)), ['sensor.low','sensor.full']);
  assert.deepEqual(plain(c.lowBatteries(rows).map(r=>r.id)), ['sensor.low']);
  c.overview(rows, c.getModel().rooms);
  assert.deepEqual(plain(c.snapshot.chips.find(([, , act])=>act === 'battery-list')), ['bolt','1 low battery','battery-list']);
  assert.match(c.noticeList(rows).find(n=>n.kind === 'battery').title, /^1 low battery/);
  assert.equal(c.silentSensors(rows, Date.now() + 1e10, true).some(x=>/gone/.test(x.row.id)), false);
});

test('they can be muted and unmuted like a silent sensor', () => {
  const {c, dialog} = home(), button = on => new RegExp(`data-act="ed-batmute" data-val="sensor\\.z_gone" aria-pressed="${on}"`);
  assert.match(dialog(), button(false));
  c.editorAction('ed-batmute', 'sensor.z_gone');
  assert.match(dialog(), button(true));
  c.editorAction('ed-batmute', 'sensor.z_gone');
  assert.match(dialog(), button(false));
});

test('one line per device: a working battery or a percentage sensor wins', () => {
  const {lost} = setup([pct('sensor.a',70,{device:'a'}), bin('binary_sensor.a_low','unavailable',{device:'a'}),
    pct('sensor.b','unknown',{device:'b'}), bin('binary_sensor.b_low','off',{device:'b'}),
    pct('sensor.c','unavailable',{device:'c'}), bin('binary_sensor.c_low','unavailable',{device:'c'})], ['a','b','c']);
  assert.deepEqual(lost(), ['sensor.c']);
});

test('hidden entities, phones and other battery sensors are left out as before', () => {
  const {lost} = setup([pct('sensor.hidden','unavailable',{hidden:true}), pct('sensor.phone','unavailable',{platform:'mobile_app'}),
    {id:'sensor.volt', name:'volt', state:'unavailable', attrs:{device_class:'voltage', unit_of_measurement:'V'}},
    {id:'sensor.no_unit', name:'no unit', state:'unavailable', attrs:{device_class:'battery'}}]);
  assert.deepEqual(lost(), []);
});

test('without unavailable batteries the window is the same as before', () => {
  const {dialog, lines} = setup([pct('sensor.full',90)]);
  assert.deepEqual(lines(false), []);
  assert.match(dialog(false), /<h2>Low batteries<\/h2>/);
  assert.match(dialog(false), /All batteries are fine/);
  assert.doesNotMatch(dialog(true), /data-lost|ed-batmute/);
});

test('when the device comes back, its battery is a normal one again', () => {
  const {c, lines} = home();
  c._hass.states['sensor.z_gone'] = {...c._hass.states['sensor.z_gone'], state:'55'};
  c.invalidate();
  assert.deepEqual(lines(true), ['sensor.low: 8%', 'sensor.z_gone: 55%', 'sensor.full: 90%', 'binary_sensor.b_gone: Unavailable']);
});
