// Light window: choose an effect of the light (effect_list), only for lights that have effects
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const list = ['off', 'candle', 'color_loop', 'candle'];
const entities = () => [
  {id:'light.hue', name:'Hue', state:'on', attrs:{brightness:128, supported_color_modes:['color_temp'], supported_features:44, effect_list:list, effect:'off'}},
  {id:'light.active', name:'Active', state:'on', attrs:{supported_features:4, effect_list:list, effect:'candle'}},
  {id:'light.none', name:'None', state:'on', attrs:{supported_features:44, effect_list:['Slow Temp', 'Stop'], effect:null}},
  {id:'light.dark', name:'Dark', state:'off', attrs:{supported_features:44, effect_list:list, effect:null}},
  {id:'light.nosupport', name:'No support', state:'on', attrs:{supported_features:40, effect_list:list}},
  {id:'light.plain', name:'Plain', state:'on', attrs:{brightness:128, supported_color_modes:['brightness']}},
];
const setup = (prefs = {}) => {
  const c = cardWith(makeHass({language:'en', entities:entities()}), {});
  const base = c.prefs.bind(c), calls = [];
  c.prefs = () => { const p = base(); return {...p, entities:{...p.entities, ...prefs}}; };
  c.call = async (...a) => { calls.push(JSON.parse(JSON.stringify(a.slice(1)))); };
  c.queue = () => {}; c.closePicker = () => { c.picking = null; };
  return {c, calls};
};
const controls = (c, id) => String(c.genericParts(c.row(id)).controls || '');
const plain = v => JSON.parse(JSON.stringify(v));

test('a light with effects gets the choice, with the current effect', () => {
  const {c} = setup();
  assert.match(controls(c, 'light.hue'), /data-pick="effect" data-id="light.hue"[^>]*aria-label="Effect: Off"/);
  assert.match(controls(c, 'light.active'), /aria-label="Effect: Candle"/);
  assert.deepEqual(plain(c.pickOptions('effect', 'light.active').options), [['off', 'Off'], ['candle', 'Candle'], ['color_loop', 'Color loop']]);
});

test('no current effect: the choice asks to choose', () => {
  const {c} = setup();
  const p = c.pickOptions('effect', 'light.none');
  assert.equal(p.value, '');
  assert.deepEqual(plain(p.options.map(o => o[0])), ['', 'Slow Temp', 'Stop']);
});

test('switched-off, view-only and simple lights get no effects', () => {
  const {c} = setup({'light.hue':{readonly:true}});
  for (const id of ['light.dark', 'light.nosupport', 'light.plain', 'light.hue']) assert.doesNotMatch(controls(c, id), /effect/, id);
  assert.equal(c.pickOptions('effect', 'light.hue'), null);
});

test('choosing an effect calls light.turn_on; the current or an unknown one does nothing', async () => {
  const {c, calls} = setup();
  for (const val of ['candle', 'off', 'party']) { c.picking = {kind:'effect', id:'light.hue'}; c.choosePicked(val); }
  assert.deepEqual(calls, [['light', 'turn_on', {entity_id:'light.hue', effect:'candle'}, 'Nie udało się zmienić efektu.']]);
});

test('a translated effect name from Home Assistant is used', () => {
  const {c} = setup();
  c._hass.formatEntityAttributeValue = (st, key, v) => key === 'effect' && v === 'candle' ? 'Kerze' : v;
  assert.equal(c.effectLabel(c.row('light.hue'), 'candle'), 'Kerze');
});
