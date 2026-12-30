// Robot vacuum window: the commands of the card, the suction level and "Find robot", each only when the robot supports it
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const speeds = ['quiet', 'max_plus', 'off', 'quiet'];
const entities = () => [
  {id:'vacuum.full', name:'Full', state:'docked', attrs:{supported_features:4 + 16 + 32 + 512 + 8192, fan_speed_list:speeds, fan_speed:'quiet', battery_level:80}},
  {id:'vacuum.simple', name:'Simple', state:'cleaning', attrs:{supported_features:4 + 16 + 8192, fan_speed_list:speeds}},
  {id:'vacuum.old', name:'Old', state:'docked', attrs:{fan_speed_list:speeds, fan_speed:'turbo'}},
  {id:'vacuum.gone', name:'Gone', state:'unavailable', attrs:{supported_features:4 + 16 + 32 + 512 + 8192, fan_speed_list:speeds}},
];
const setup = (prefs = {}, config = {}) => {
  const c = cardWith(makeHass({language:'en', entities:entities()}), config);
  const base = c.prefs.bind(c), calls = [];
  c.prefs = () => { const p = base(); return {...p, entities:{...p.entities, ...prefs}}; };
  c.call = async (...a) => { calls.push(JSON.parse(JSON.stringify(a))); };
  c.queue = () => {}; c.closePicker = () => { c.picking = null; };
  return {c, calls};
};
const controls = (c, id) => String(c.popupParts(c.row(id)).controls || '');
const plain = v => JSON.parse(JSON.stringify(v));

test('the name on the vacuum card opens the Aura window; popups: false and view-only keep the Home Assistant window', () => {
  const {c} = setup();
  assert.match(c.vacuumCard({type:'vacuum', entity:'vacuum.full'}), /<button class="label blind-open" data-act="details" data-id="vacuum.full"/);
  assert.equal(c.devicePopup(c.row('vacuum.full')), true);
  assert.equal(setup({}, {popups:false}).c.devicePopup(c.row('vacuum.full')), false);
  assert.equal(setup({'vacuum.full':{readonly:true}}).c.devicePopup(c.row('vacuum.full')), false);
});

test('a robot with every feature: commands, suction level and Find robot', () => {
  const {c} = setup(), html = controls(c, 'vacuum.full');
  assert.match(html, /data-cmd="start" data-id="vacuum.full"\s*>/);
  assert.match(html, /data-cmd="return_to_base" data-id="vacuum.full" disabled/);
  assert.match(html, /data-cmd="locate" data-id="vacuum.full"\s*>.*Find robot/);
  assert.match(html, /data-pick="suction" data-id="vacuum.full"[^>]*aria-label="Suction: Quiet"/);
  assert.match(String(c.popupParts(c.row('vacuum.full')).info), /80%/);
});

test('parts the robot does not support are left out', () => {
  const {c} = setup();
  const simple = controls(c, 'vacuum.simple');
  assert.match(simple, /data-cmd="pause"/);
  assert.doesNotMatch(simple, /suction|locate/);
  // no supported_features: start, pause and dock as on the card, but no "Find robot" on a guess
  const old = controls(c, 'vacuum.old');
  assert.match(old, /data-pick="suction"/);
  assert.doesNotMatch(old, /locate/);
  assert.doesNotMatch(controls(c, 'vacuum.gone'), /<button/);
});

test('suction levels: readable names, translated by Home Assistant when it can', () => {
  const {c} = setup();
  assert.deepEqual(plain(c.pickOptions('suction', 'vacuum.full').options), [['quiet', 'Quiet'], ['max_plus', 'Max plus'], ['off', 'Off']]);
  // the current level is not in the list: the choice asks to choose
  assert.equal(c.pickOptions('suction', 'vacuum.old').value, '');
  assert.equal(setup({'vacuum.full':{readonly:true}}).c.pickOptions('suction', 'vacuum.full'), null);
  c._hass.formatEntityAttributeValue = (st, key, v) => key === 'fan_speed' && v === 'quiet' ? 'Leise' : v;
  assert.equal(c.vacuumSpeedLabel(c.row('vacuum.full'), 'quiet'), 'Leise');
});

test('choosing a level calls vacuum.set_fan_speed; the current or an unknown one does nothing', () => {
  const {c, calls} = setup();
  for (const val of ['max_plus', 'quiet', 'party']) { c.picking = {kind:'suction', id:'vacuum.full'}; c.choosePicked(val); }
  assert.deepEqual(calls, [['vacuum.full:set_fan_speed', 'vacuum', 'set_fan_speed', {entity_id:'vacuum.full', fan_speed:'max_plus'}, 'Odkurzacz nie przyjął polecenia.']]);
});
