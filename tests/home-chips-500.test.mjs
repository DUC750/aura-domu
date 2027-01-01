// #500: choose the chips at the top of Home and their order in Settings
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const plain = v => JSON.parse(JSON.stringify(v));
const entities = [
  {id:'light.hall', name:'Hall', state:'on', area:'hall'}, {id:'light.desk', name:'Desk', state:'off', area:'hall'},
  {id:'sensor.hall_temperature', name:'Hall temperature', state:'21', area:'hall', attrs:{device_class:'temperature', unit_of_measurement:'°C', state_class:'measurement'}},
  {id:'person.anna', name:'Anna', state:'home'},
  {id:'sensor.trv_battery', name:'TRV', state:'8', attrs:{device_class:'battery', unit_of_measurement:'%'}},
];
const setup = (extra = []) => {
  const c = cardWith(makeHass({language:'en', areas:[{id:'hall', name:'Hall'}], entities:[...entities, ...extra]}), {});
  c.queue = () => {};
  const glyphs = () => { c.overview(c.getModel().rows, c.getModel().rooms); return plain(c.snapshot.chips.map(([g]) => g)); };
  return {c, glyphs};
};

test('without a choice the chips stay as they were', () => {
  const {c, glyphs} = setup();
  assert.deepEqual(glyphs(), ['light','thermo','person','bolt']);
  assert.equal(c.homeChips().custom, false);
});

test('each chip can be hidden and shown again', () => {
  const {c, glyphs} = setup();
  c.editHomeChips('chip-toggle','light'); c.editHomeChips('chip-toggle','people');
  assert.deepEqual(glyphs(), ['thermo','bolt']);
  assert.deepEqual(plain(c.uiPrefs().home_chips.hide), ['light','people']);
  c.editHomeChips('chip-toggle','light'); c.editHomeChips('chip-toggle','people');
  assert.deepEqual(glyphs(), ['light','thermo','person','bolt']);
  assert.equal(c.uiPrefs().home_chips, undefined, 'nothing is kept when it is the usual choice');
});

test('the arrows change the order and skip chips this home does not have', () => {
  const {c, glyphs} = setup();
  assert.deepEqual(plain(c.homeChipsHere()), ['light','thermo','power','people','battery','silent']);
  c.editHomeChips('chip-move','people',-1); c.editHomeChips('chip-move','people',-1); c.editHomeChips('chip-move','people',-1);
  assert.deepEqual(glyphs(), ['person','light','thermo','bolt']);
  c.editHomeChips('chip-move','people',-1);
  assert.deepEqual(glyphs(), ['person','light','thermo','bolt'], 'the first one stays first');
  c.editHomeChips('chip-reset');
  assert.deepEqual(glyphs(), ['light','thermo','person','bolt']);
  assert.equal(c.uiPrefs().home_chips, undefined);
});

test('the battery chip has one setting, also used by the window with weak batteries', () => {
  const {c, glyphs} = setup();
  c.editHomeChips('chip-toggle','battery');
  assert.equal(c.uiPrefs().battery_chip, 'off');
  assert.deepEqual(glyphs(), ['light','thermo','person']);
  c.editHomeChips('chip-toggle','battery');
  assert.equal(c.uiPrefs().battery_chip, undefined);
  assert.ok(glyphs().includes('bolt'));
});

test('an alarm always comes first and is not on the list', () => {
  const {c, glyphs} = setup([{id:'binary_sensor.smoke', name:'Smoke', state:'on', area:'hall', attrs:{device_class:'smoke'}}]);
  for (const key of c.homeChipsHere()) c.editHomeChips('chip-toggle',key);
  assert.deepEqual(glyphs(), ['shield']);
  c.editHomeChips('chip-toggle','shield');
  assert.deepEqual(glyphs(), ['shield']);
});

test('a broken saved choice does no harm and a new chip goes to the end', () => {
  const {c} = setup();
  c.setPrefs(q => { q.ui.home_chips = {order:['battery','nothing','battery'], hide:['constructor','light']}; });
  const {order, hide} = plain(c.homeChips());
  assert.equal(order[0], 'battery'); assert.equal(new Set(order).size, 11); assert.equal(order.length, 11);
  assert.deepEqual(hide, ['light']);
});
