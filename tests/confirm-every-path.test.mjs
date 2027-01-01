// round of checks after 0.41.1: no command gets past its question, no gate is forgotten
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const plain = v => JSON.parse(JSON.stringify(v));
const mkCard = (entities, prefs = {}, config = {}) => {
  const calls = [], toasts = [];
  const hass = makeHass({language: 'pl', areas: [{id: 'salon', name: 'Salon'}], entities: entities.map(e => ({area: 'salon', ...e}))});
  hass.callService = async (domain, service, data) => { calls.push(plain({domain, service, data})); };
  const card = cardWith(hass, {language: 'pl', ...config});
  const dlg = {open: false, showModal() { this.open = true; }, close() { this.open = false; card.gateAsk = null; }, querySelector: () => null, querySelectorAll: () => [], contains: () => false, toggleAttribute() {}};
  card.queue = () => {};
  card.toast = msg => toasts.push(msg);
  card.renderEditor = () => {};
  card.renderPopup = () => {};
  card.signatures = {};
  card.$ = sel => sel === '.aura-dialog' ? dlg : null;
  if (Object.keys(prefs).length) card.setPrefs(p => { for (const [k, v] of Object.entries(prefs)) p.entities[k] = v; });
  clearTimeout(card.prefsTimer);
  return {card, calls, toasts, dlg};
};

test('nested group keeps inner group closed_at and skips unavailable members', () => {
  const {card} = mkCard([
    {id: 'cover.a', state: 'open', attrs: {device_class: 'shutter', supported_features: 15, current_position: 100}},
    {id: 'cover.off', state: 'unavailable', attrs: {device_class: 'shutter', supported_features: 15}},
    {id: 'cover.inner', state: 'open', attrs: {device_class: 'shutter', supported_features: 15, current_position: 100, entity_id: ['cover.a', 'cover.off']}},
    {id: 'cover.outer', state: 'open', attrs: {device_class: 'shutter', supported_features: 15, current_position: 100, entity_id: ['cover.inner']}},
  ], {'cover.inner': {closed_at: 15}});
  const sent = plain(card.coverCalls('close_cover', {entity_id: 'cover.outer'}));
  assert.deepEqual(sent, [['set_cover_position', {entity_id: 'cover.a', position: 15}]]);
});

test('covers skips already-closed held gate and advances when current gate moves on its own', async () => {
  const {card} = mkCard([
    {id: 'cover.g1', state: 'closed', attrs: {device_class: 'gate', supported_features: 15, current_position: 0}},
    {id: 'cover.g2', state: 'open', attrs: {device_class: 'gate', supported_features: 15, current_position: 100}},
    {id: 'cover.g3', state: 'open', attrs: {device_class: 'gate', supported_features: 15, current_position: 100}},
    {id: 'binary_sensor.s1', state: 'on', attrs: {device_class: 'occupancy'}},
  ], {'cover.g1': {gate_check: ['binary_sensor.s1']}, 'cover.g2': {gate_check: ['binary_sensor.s1']}, 'cover.g3': {gate_check: ['binary_sensor.s1']}});
  await card.call('covers', 'cover', 'close_cover', {entity_id: ['cover.g1', 'cover.g2', 'cover.g3']}, 'err');
  assert.equal(card.gateAsk?.id, 'cover.g2');
  // If g2 closes on its own before tap, gateAskTap advances to g3 instead of dropping it
  card.row('cover.g2').state = 'closed';
  card.gateAskTap('cover.g2', 'no', 1);
  assert.equal(card.gateAsk?.id, 'cover.g3');
});

test('allOff requires confirmation when any lit light has confirm enabled', async () => {
  const {card, calls} = mkCard([
    {id: 'light.l1', state: 'on'},
    {id: 'light.l2', state: 'on'},
  ], {'light.l1': {confirm: true}});
  await card.allOff();
  assert.equal(calls.length, 0);
  await card.allOff();
  assert.equal(calls.length, 1);
  assert.equal(calls[0].service, 'turn_off');
  clearTimeout(card.lockArmTimer);
});

test('room light ring all-off and level-on require confirmation when confirm is enabled', async () => {
  const {card, calls} = mkCard([
    {id: 'light.l1', state: 'on', attrs: {supported_color_modes: ['brightness'], brightness: 200}},
    {id: 'light.l2', state: 'off', attrs: {supported_color_modes: ['brightness']}},
  ], {'light.l1': {confirm: true}});
  const room = card.getModel().rooms.find(r => r.id === 'salon');
  const offOpt = card.ringOptions('light', room).find(o => o.key === 'all-off');
  await offOpt.run();
  assert.equal(calls.length, 0);
  await offOpt.run();
  assert.equal(calls.length, 1);
  // Turn both off, then test level-50 turning on off light with confirm
  card.row('light.l1').state = 'off';
  const lvlOpt = card.ringOptions('light', room).find(o => o.key === 'level-50');
  await lvlOpt.run();
  assert.equal(calls.length, 1);
  await lvlOpt.run();
  assert.equal(calls.length, 2);
  clearTimeout(card.lockArmTimer);
});

test('button press requires confirmation when confirm is enabled', async () => {
  const {card, calls} = mkCard([
    {id: 'button.impuls', state: 'unknown'},
  ], {'button.impuls': {confirm: true}});
  const tap = () => { const btn = {dataset: {act: 'press', id: 'button.impuls'}, closest: s => s === 'button' ? btn : null, matches: () => false}; card.click({target: btn, detail: 1}); };
  tap();
  await new Promise(r => setTimeout(r, 10));
  assert.equal(calls.length, 0);
  tap();
  await new Promise(r => setTimeout(r, 10));
  assert.equal(calls.length, 1);
  assert.equal(calls[0].service, 'press');
  clearTimeout(card.lockArmTimer);
});

test('dim slider on an off light requires confirmation when confirm is enabled', async () => {
  const {card, calls} = mkCard([
    {id: 'light.l1', state: 'off', attrs: {supported_color_modes: ['brightness']}},
  ], {'light.l1': {confirm: true}});
  await card.dim('light.l1', 60);
  assert.equal(calls.length, 0);
  await card.dim('light.l1', 60);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].data.brightness_pct, 60);
  clearTimeout(card.lockArmTimer);
});

test('lockCmd does not arm unavailable or read-only locks on first tap', async () => {
  const {card, calls, toasts} = mkCard([
    {id: 'lock.front', state: 'unavailable'},
    {id: 'lock.ro', state: 'locked'},
  ], {'lock.ro': {readonly: true}});
  await card.lockCmd('lock.front', 'unlock');
  assert.equal(card.lockArm || null, null);
  await card.lockCmd('lock.ro', 'unlock');
  assert.equal(card.lockArm || null, null);
  assert.equal(toasts.length, 1);
  assert.equal(calls.length, 0);
});

test('without "ask before switching" one tap is still enough', async () => {
  const {card, calls} = mkCard([
    {id: 'light.l1', state: 'on', attrs: {supported_color_modes: ['brightness'], brightness: 200}},
    {id: 'light.l2', state: 'off', attrs: {supported_color_modes: ['brightness']}},
    {id: 'button.impuls', state: 'unknown'},
  ]);
  await card.dim('light.l2', 60);
  await card.ringOptions('light', card.getModel().rooms.find(r => r.id === 'salon')).find(o => o.key === 'all-off').run();
  await card.allOff();
  const btn = {dataset: {act: 'press', id: 'button.impuls'}, closest: s => s === 'button' ? btn : null, matches: () => false};
  card.click({target: btn, detail: 1});
  assert.deepEqual(calls.map(c => c.service), ['turn_on', 'turn_off', 'turn_off', 'press']);
});

test('a button that already asked in the tile is pressed after the second tap, not the third', () => {
  const {card, calls} = mkCard([{id: 'button.impuls', state: 'unknown'}], {'button.impuls': {confirm: true}});
  const btn = {dataset: {act: 'press', id: 'button.impuls', confirm: '1'}, closest: s => s === 'button' ? btn : null, matches: () => false};
  card.click({target: btn, detail: 1}); assert.equal(calls.length, 0);
  card.click({target: btn, detail: 1}); assert.equal(calls.length, 1);
  clearTimeout(card.lockArmTimer);
});

test('a position for a group with two levels of light gaps: every blind its own', () => {
  const {card} = mkCard([
    ...['a', 'b'].map(x => ({id: `cover.${x}`, state: 'open', attrs: {device_class: 'shutter', supported_features: 15, current_position: 100}})),
    {id: 'cover.inner', state: 'open', attrs: {device_class: 'shutter', supported_features: 15, current_position: 100, entity_id: ['cover.a']}},
    {id: 'cover.outer', state: 'open', attrs: {device_class: 'shutter', supported_features: 15, current_position: 100, entity_id: ['cover.inner', 'cover.b']}},
  ], {'cover.inner': {closed_at: 15}, 'cover.outer': {closed_at: 30}});
  const at = plain(card.coverCalls('close_cover', {entity_id: 'cover.outer'})).map(([, d]) => `${d.entity_id} ${d.position}`).sort();
  assert.deepEqual(at, ['cover.a 15', 'cover.b 30']);
});
