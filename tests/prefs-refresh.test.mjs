// A wall tablet keeps the page open for weeks: settings changed on another device must arrive even when the
// subscription to the account failed or was lost (sleeping tablet, restart of Home Assistant)
import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';
const plain = x => JSON.parse(JSON.stringify(x));
const tick = ms => new Promise(r=>setTimeout(r, ms));
const power = (grid, home) => ({energy:{grid_power:grid, ...(home ? {home_power:home} : {})}});

function setup(t, {failFirst = 0} = {}) {
  const {AuraDomu} = loadCard();
  const card = new AuraDomu(), subs = [], remote = {value:null}, state = {fail:failFirst, reads:0, down:false};
  Object.defineProperty(card, 'isConnected', {value:true});
  card.queue = card.loadEnergyPrefs = card.toast = () => {};
  card.config = {};
  card.prefsRetryMs = 20;
  const hass = makeHass({});
  hass.connection = {subscribeMessage(cb, msg) {
    if (msg.type === 'frontend/subscribe_user_data' && state.fail-- > 0) return Promise.reject(new Error('unknown_command'));
    subs.push({cb, msg});
    if (msg.type === 'frontend/subscribe_user_data') cb({value:remote.value});
    return Promise.resolve(()=>{});
  }};
  hass.callWS = async msg => {
    if (msg.type !== 'frontend/get_user_data') return {value:null};
    state.reads++;
    const value = plain(remote.value);
    if (state.wait) await state.wait;
    if (state.down) throw new Error('lost');
    return {value};
  };
  t.after(()=>card.stopPrefs());
  return {card, subs, remote, state, hass, grid:()=>plain(card.prefs().energy.grid_power ?? null)};
}

test('a failed subscription is tried again, so the settings of the account arrive without a reload', async t => {
  const {card, hass, remote, grid} = setup(t, {failFirst:2});
  remote.value = power(['sensor.p1']);
  card.hass = hass;
  await tick(0);
  assert.equal(grid(), null);
  assert.equal(card.store.status, 'local');
  await tick(150);
  assert.deepEqual(grid(), ['sensor.p1']);
  assert.equal(card.store.status, 'synced');
});

test('a lost subscription: the settings are read again after a reconnect and by the clock', async t => {
  const {card, hass, remote, grid} = setup(t);
  remote.value = power(['sensor.p1','sensor.pv'], ['sensor.p1']);
  card.hass = hass;
  await tick(0);
  assert.deepEqual(grid(), ['sensor.p1','sensor.pv']);
  remote.value = power(['sensor.p1']);
  card.hass = {...card._hass, connected:false};
  card.hass = {...card._hass, connected:true};
  await tick(5);
  assert.deepEqual(grid(), ['sensor.p1']);
  assert.equal(card.prefs().energy.home_power, undefined);
  remote.value = power(['sensor.p2']);
  await card.checkPrefs();
  assert.deepEqual(grid(), ['sensor.p1'], 'not more often than every 10 minutes');
  card.prefsCheckedAt = Date.now() - 11 * 60e3;
  await card.checkPrefs();
  assert.deepEqual(grid(), ['sensor.p2']);
});

test('a reading that waited never replaces a newer version or an unsaved change', async t => {
  const {card, subs, hass, remote, state, grid} = setup(t);
  remote.value = power(['sensor.old']);
  card.hass = hass;
  await tick(0);
  let release; state.wait = new Promise(r=>{ release = r; });
  const check = card.checkPrefs(true);
  subs.find(s=>s.msg.type === 'frontend/subscribe_user_data').cb({value:power(['sensor.new'])});
  release(); await check; state.wait = null;
  assert.deepEqual(grid(), ['sensor.new']);
  const reads = state.reads;
  card.setPrefs(p=>{ p.energy.grid_power = ['sensor.mine']; });
  await card.checkPrefs(true);
  assert.equal(state.reads, reads);
  assert.deepEqual(grid(), ['sensor.mine']);
  clearTimeout(card.prefsTimer);
});

test('a failed or empty answer changes nothing', async t => {
  const {card, hass, remote, state, grid} = setup(t);
  remote.value = power(['sensor.p1']);
  card.hass = hass;
  await tick(0);
  state.down = true;
  await card.checkPrefs(true);
  state.down = false; remote.value = null;
  await card.checkPrefs(true);
  assert.deepEqual(grid(), ['sensor.p1']);
});
