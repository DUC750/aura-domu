// Etap 5: ustawienia Aura w danych użytkownika HA (wszystkie urządzenia) + kopia w przeglądarce
import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';
const plain = x => JSON.parse(JSON.stringify(x));
const tick = ms => new Promise(r=>setTimeout(r, ms));

function setup({fail = false, slow = 0} = {}) {
  const {AuraDomu, storage} = loadCard();
  const card = new AuraDomu();
  Object.defineProperty(card, 'isConnected', {value:true});
  const subs = [], writes = [], toasts = [];
  const hass = makeHass({});
  hass.connection = {subscribeMessage(cb, msg) { subs.push({cb, msg}); return Promise.resolve(()=>{}); }};
  const remote = {value:null};
  hass.callWS = async msg => { if (fail) throw new Error('nope'); if (msg.type === 'frontend/get_user_data') return {value:remote.value}; if (slow) await tick(slow); writes.push(plain(msg)); remote.value = plain(msg.value); return null; };
  card.toast = m => toasts.push(m);
  card.queue = () => {};
  card.config = {};
  card._hass = hass;
  card.startPrefs();
  const push = (type, value) => subs.find(s=>s.msg.type === type).cb({value});
  return {card, subs, writes, toasts, storage, push, remote};
}

// HA may deliver initial data before the unsubscribe handle resolves.
function delayedPrefs() {
  const {AuraDomu, storage} = loadCard();
  const card = new AuraDomu(), subs = [];
  Object.defineProperty(card,'isConnected',{value:true});
  card.config = {rooms:[]};
  card.queue = card.loadEnergyPrefs = () => {};
  const connection = () => ({subscribeMessage(cb,msg) {
    return new Promise((resolve,reject)=>{
      const entry = {cb,msg,reject,closed:0,ready:()=>resolve(()=>{ entry.closed++; })};
      subs.push(entry);
    });
  }});
  card._hass = {...makeHass({}),connection:connection()};
  card.startPrefs();
  return {card,subs,connection,storage};
}

test('preferences: stop and restart on the same connection releases late handles exactly once', async () => {
  const {card,subs} = delayedPrefs();
  card.stopPrefs();
  card.startPrefs();
  card.startPrefs();
  assert.equal(subs.length,4);
  for (const i of [2,3,1,0]) subs[i].ready();
  await tick(0);
  assert.equal(subs.filter(s=>!s.closed).length,2);
  card.stopPrefs();
  card.stopPrefs();
  assert.deepEqual(subs.map(s=>s.closed),[1,1,1,1]);
});

test('preferences: replacing the connection ignores old failures and both stale callbacks', async () => {
  const {card,subs,connection} = delayedPrefs();
  card.hass = {...card._hass,connection:connection()};
  subs[2].cb({value:{entities:{'light.a':{name:'Current'}}}});
  subs[3].cb({value:{entities:{'light.b':{hidden:true}}}});
  subs[2].ready(); subs[3].ready();
  await tick(0);
  subs[0].reject(new Error('old connection'));
  subs[1].ready();
  await tick(0);
  subs[0].cb({value:{}});
  subs[1].cb({value:{}});
  assert.equal(card.store.status,'synced');
  assert.equal(subs[1].closed,1);
  assert.deepEqual(plain(card.prefs().entities),{'light.a':{name:'Current'},'light.b':{hidden:true}});
  card.stopPrefs();
});

test('preferences: same connection, different user never receives the previous account data', async () => {
  const {card,subs,storage} = delayedPrefs();
  card.hass = {...card._hass,user:{id:'u2'}};
  subs[0].cb({value:{entities:{'light.old':{hidden:true}}}});
  subs[1].cb({value:{rooms:{old:{hidden:true}}}});
  subs[0].ready(); subs[1].ready();
  await tick(0);
  assert.equal(storage.has('aura-domu.aura-domu:u2:prefs'),false);
  assert.deepEqual(plain(card.prefs().rooms),{});
  assert.equal(card.store.status,'local');
  subs[2].cb({value:{entities:{'light.new':{name:'New'}}}});
  subs[2].ready(); subs[3].ready();
  await tick(0);
  assert.equal(card.store.status,'synced');
  assert.match(storage.get('aura-domu.aura-domu:u2:prefs'),/light\.new/);
  card.stopPrefs();
});

test('preferences: disconnect and reconnect with the same object ignores queued callbacks', async () => {
  const {card,subs} = delayedPrefs();
  const hass = card._hass;
  subs[0].ready(); subs[1].ready();
  await tick(0);
  card.hass = {...hass,connection:null};
  subs[0].cb({value:{entities:{'light.old':{hidden:true}}}});
  assert.deepEqual(plain(card.prefs().entities),{});
  card.hass = hass;
  assert.equal(subs.length,4);
  subs[2].ready(); subs[3].ready();
  await tick(0);
  assert.deepEqual(subs.map(s=>s.closed),[1,1,0,0]);
  card.stopPrefs();
});

test('preferences: a stopped subscription cannot trigger a pending save or change sync status', async () => {
  const {card,subs} = delayedPrefs();
  let saves = 0;
  card.savePrefs = () => { saves++; };
  card.stopPrefs();
  card.prefsDirty.set('pending',true);
  subs[0].ready(); subs[1].ready();
  await tick(0);
  assert.equal(saves,0);
  assert.equal(card.store.status,'local');
  assert.deepEqual(subs.map(s=>s.closed),[1,1]);
  card.startPrefs();
  subs[2].ready(); subs[3].ready();
  await tick(0);
  assert.equal(saves,1);
  card.stopPrefs();
});

test('preferences: a failed user subscription keeps local data and the active system subscription', async () => {
  const {card,subs} = delayedPrefs();
  subs[0].reject(new Error('offline'));
  subs[1].ready();
  await tick(0);
  subs[0].cb({value:{entities:{'light.old':{hidden:true}}}});
  subs[1].cb({value:{entities:{'light.home':{hidden:true}}}});
  assert.equal(card.store.status,'local');
  assert.deepEqual(plain(card.prefs().entities),{'light.home':{hidden:true}});
  card.stopPrefs();
  assert.equal(subs[1].closed,1);
});

test('subskrypcja danych użytkownika i domu, klucz osobny dla pulpitu', async () => {
  const {card, subs} = setup();
  await tick(0);
  assert.deepEqual(plain(subs.map(s=>s.msg)), [
    {type:'frontend/subscribe_user_data', key:'aura-domu.aura-domu'},
    {type:'frontend/subscribe_system_data', key:'aura-domu.aura-domu'},
    {type:'frontend/subscribe_system_data', key:'aura-domu.virtual-devices:aura-domu'},
  ]);
  assert.equal(card.store.status, 'synced');
});

test('ustawienia domu + użytkownika: przy tej samej encji wygrywa użytkownik, reszta się łączy', () => {
  const {card, push} = setup();
  push('frontend/subscribe_system_data', {v:1, entities:{'light.a':{hidden:true, name:'Dom'}, 'light.b':{hidden:true}}});
  push('frontend/subscribe_user_data', {v:1, entities:{'light.a':{name:'Moja'}}, rooms:{salon:{temperature:'sensor.t'}}});
  const p = plain(card.prefs());
  assert.deepEqual(p.entities, {'light.a':{hidden:true, name:'Moja'}, 'light.b':{hidden:true}});
  assert.deepEqual(p.rooms, {salon:{temperature:'sensor.t'}});
});

test('seria zmian to jeden zapis do HA, od razu kopia w przeglądarce', async () => {
  const {card, writes, storage} = setup();
  card.setPrefs(p=>{ p.entities['light.a'] = {hidden:true}; });
  card.setPrefs(p=>{ p.entities['light.b'] = {name:'B'}; });
  assert.equal(writes.length, 0);
  assert.match(storage.get('aura-domu.aura-domu:u1:prefs'), /light\.b/);
  await tick(700);
  assert.equal(writes.length, 1);
  assert.equal(writes[0].type, 'frontend/set_user_data');
  assert.deepEqual(writes[0].value.entities, {'light.a':{hidden:true}, 'light.b':{name:'B'}});
});

test('starsza wersja z HA nie nadpisuje zmiany, która czeka na zapis', async () => {
  const {card, push} = setup();
  card.setPrefs(p=>{ p.entities['light.a'] = {hidden:true}; });
  push('frontend/subscribe_user_data', {v:1, entities:{}});
  assert.deepEqual(plain(card.prefs().entities), {'light.a':{hidden:true}});
  await tick(700);
});

test('pierwsze połączenie: ustawienia z przeglądarki trafiają na konto HA', async () => {
  const a = setup();
  a.storage.set('aura-domu.aura-domu:u1:prefs', JSON.stringify({v:1, entities:{'light.x':{hidden:true}}}));
  a.card.store = null;
  a.card.ensureStore();
  a.push('frontend/subscribe_user_data', null);
  await tick(0);
  assert.equal(a.writes.length, 1);
  assert.deepEqual(a.writes[0].value.entities, {'light.x':{hidden:true}});
});

test('błąd zapisu: ustawienia zostają w przeglądarce, użytkownik dostaje komunikat', async () => {
  const {card, toasts, storage} = setup({fail:true});
  card.setPrefs(p=>{ p.entities['light.a'] = {hidden:true}; });
  await tick(700);
  assert.equal(card.store.status, 'local');
  assert.equal(toasts.length, 1);
  assert.match(storage.get('aura-domu.aura-domu:u1:prefs'), /light\.a/);
});

test('wczytanie kopii: zła treść odrzucona, dobra zapisana z nieznanymi polami', async () => {
  const {card, writes} = setup();
  assert.equal(card.importPrefs('to nie json'), false);
  assert.equal(card.importPrefs('{"foo":1}'), false);
  assert.equal(card.importPrefs(JSON.stringify({v:1, entities:{'light.a':{hidden:true}}, future:{x:1}})), true);
  await tick(700);
  assert.deepEqual(writes[0].value.future, {x:1});
  assert.deepEqual(writes[0].value.entities, {'light.a':{hidden:true}});
});

// audyt P1-2: zapis nie gubi zmian z innego urządzenia ani zmian zrobionych w trakcie zapisu
test('zmiana z innego urządzenia w międzyczasie zostaje (nakładamy tylko własne zmienione klucze)', async () => {
  const {card, writes, remote} = setup();
  card.setPrefs(p=>{ p.entities['light.a'] = {hidden:true}; });
  remote.value = {v:1, entities:{'light.b':{name:'Z telefonu'}}, rooms:{}, cameras:{}, energy:{}};
  await tick(700);
  assert.deepEqual(writes.at(-1).value.entities, {'light.b':{name:'Z telefonu'}, 'light.a':{hidden:true}});
  assert.deepEqual(plain(card.prefs().entities), {'light.b':{name:'Z telefonu'}, 'light.a':{hidden:true}});
});

test('starsza wiadomość z subskrypcji w trakcie zapisu nie nadpisuje nowych ustawień', async () => {
  const {card, push} = setup({slow:150});
  card.setPrefs(p=>{ p.entities['light.a'] = {hidden:true}; });
  await tick(650);
  assert.equal(card.prefsSaving, true);
  push('frontend/subscribe_user_data', {v:1, entities:{}});
  assert.deepEqual(plain(card.prefs().entities), {'light.a':{hidden:true}});
  await tick(200);
  assert.equal(card.prefsSaving, false);
});

test('nieudany zapis nie ponawia się w kółko; wraca przy następnej zmianie', async () => {
  const s = setup({fail:true});
  s.card.setPrefs(p=>{ p.entities['light.a'] = {hidden:true}; });
  await tick(1500);
  assert.equal(s.card.prefsTimer, null);
  assert.equal(s.toasts.length, 1);
  s.card.setPrefs(p=>{ p.entities['light.b'] = {hidden:true}; });
  assert.ok(s.card.prefsTimer);
  clearTimeout(s.card.prefsTimer);
});

test('#145: section order syncs independently of Home, tile settings and other tabs', async () => {
  const a = setup(), b = setup();
  const ui = {home_rooms:['b','a'],tab_tiles:{home:{order:['weather','lights']},media:{hide:['med:x']}}};
  a.remote.value = {v:1,ui};
  a.push('frontend/subscribe_user_data', a.remote.value);
  a.card.moveSection('media','room:b',-1,['room:a','room:b']);
  a.card.moveSection('climate','devices',-1,['rooms','devices']);
  await a.card.savePrefs();
  b.push('frontend/subscribe_user_data', a.remote.value);
  assert.deepEqual(plain(b.card.uiPrefs()), {...ui,sections_media:['room:b','room:a'],sections_climate:['devices','rooms']});
  b.remote.value = a.remote.value;
  b.card.moveSection('media',null,0);
  await b.card.savePrefs();
  a.push('frontend/subscribe_user_data', b.remote.value);
  assert.deepEqual(plain(a.card.uiPrefs()), {...ui,sections_climate:['devices','rooms']});
});
