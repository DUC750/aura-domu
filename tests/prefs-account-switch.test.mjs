// Zapis ustawień nie może przejść na inne konto HA, gdy konto zmieni się w trakcie zapisu albo przed nim
import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';
const plain = x => JSON.parse(JSON.stringify(x));
const tick = ms => new Promise(r=>setTimeout(r, ms));

// każde konto ma własne dane w HA i własny zapis; odczyt może czekać (getDelay), żeby zmienić konto w trakcie zapisu
function account(id, {getDelay = 0, setDelay = 0} = {}) {
  const remote = {value:null}, writes = [];
  const hass = {...makeHass({}), user:{id, name:id, is_admin:true}};
  hass.connection = {subscribeMessage() { return Promise.resolve(()=>{}); }};
  hass.callWS = async msg => {
    if (msg.type === 'frontend/get_user_data') { if (getDelay) await tick(getDelay); return {value:remote.value}; }
    if (msg.type === 'frontend/set_user_data') { if (setDelay) await tick(setDelay); writes.push(plain(msg)); remote.value = plain(msg.value); return null; }
    return null;
  };
  return {hass, remote, writes};
}

function setup(a) {
  const {AuraDomu, storage} = loadCard();
  const card = new AuraDomu();
  Object.defineProperty(card, 'isConnected', {value:true});
  const toasts = [];
  card.toast = m => toasts.push(m);
  card.queue = card.loadEnergyPrefs = () => {};
  card.config = {};
  card.hass = a.hass;
  return {card, storage, toasts};
}

test('account switch: a pending save is dropped and never writes to the new account', async () => {
  const u1 = account('u1'), u2 = account('u2');
  const {card, storage} = setup(u1);
  card.setPrefs(p=>{ p.entities['light.secret'] = {hidden:true}; });
  card.hass = u2.hass;
  await tick(800);
  assert.equal(u2.writes.length, 0);
  assert.doesNotMatch(storage.get('aura-domu.aura-domu:u2:prefs') || '', /light\.secret/);
  // zmiana poprzedniego konta czeka w jego kopii w przeglądarce i pójdzie do HA przy jego następnym wejściu
  assert.match(storage.get('aura-domu.aura-domu:u1:dirty') || '', /light\.secret/);
  assert.deepEqual(plain(card.prefs().entities), {});
});

test('account switch while reading from HA: the save stops, nothing lands on the new account', async () => {
  const u1 = account('u1', {getDelay:100}), u2 = account('u2');
  const {card, storage, toasts} = setup(u1);
  card.setPrefs(p=>{ p.entities['light.secret'] = {hidden:true}; });
  await tick(650);            // zapis ruszył i czeka na odczyt z HA
  card.hass = u2.hass;
  await tick(200);
  assert.equal(u2.writes.length, 0);
  assert.equal(u1.writes.length, 0);
  assert.doesNotMatch(storage.get('aura-domu.aura-domu:u2:prefs') || '', /light\.secret/);
  assert.match(storage.get('aura-domu.aura-domu:u1:dirty') || '', /light\.secret/);
  assert.deepEqual(plain(card.prefs().entities), {});
  assert.equal(toasts.length, 0);
});

test('account switch while writing: the old write finishes on the old account and leaves the new one alone', async () => {
  const u1 = account('u1', {setDelay:100}), u2 = account('u2');
  const {card, storage} = setup(u1);
  card.setPrefs(p=>{ p.entities['light.secret'] = {hidden:true}; });
  await tick(650);            // odczyt zrobiony, zapis do HA trwa
  card.hass = u2.hass;
  await tick(200);
  assert.equal(u2.writes.length, 0);
  assert.equal(u1.writes.length, 1);
  assert.deepEqual(u1.writes[0].value.entities, {'light.secret':{hidden:true}});
  assert.deepEqual(plain(card.prefs().entities), {});
  assert.doesNotMatch(storage.get('aura-domu.aura-domu:u2:prefs') || '', /light\.secret/);
});

test('account switch: the new account can save its own changes right away', async () => {
  const u1 = account('u1', {getDelay:100}), u2 = account('u2');
  const {card} = setup(u1);
  card.setPrefs(p=>{ p.entities['light.secret'] = {hidden:true}; });
  await tick(650);
  card.hass = u2.hass;
  card.setPrefs(p=>{ p.entities['light.mine'] = {name:'Mine'}; });
  await tick(800);
  assert.equal(u2.writes.length, 1);
  assert.deepEqual(u2.writes[0].value.entities, {'light.mine':{name:'Mine'}});
  assert.equal(u1.writes.length, 0);
});

test('same account, new connection object: a save in progress still completes', async () => {
  const u1 = account('u1', {getDelay:100});
  const {card} = setup(u1);
  card.setPrefs(p=>{ p.entities['light.a'] = {hidden:true}; });
  await tick(650);
  card.hass = {...u1.hass, connection:{subscribeMessage() { return Promise.resolve(()=>{}); }}};
  await tick(800);
  assert.equal(u1.writes.length, 1);
  assert.deepEqual(u1.writes[0].value.entities, {'light.a':{hidden:true}});
  assert.deepEqual(plain(card.prefs().entities), {'light.a':{hidden:true}});
});
