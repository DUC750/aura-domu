import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCard} from './harness.mjs';
const key = 'aura-domu.aura-domu:prefs';
const value = name=>({v:1,entities:{'light.demo':{name}}});
const raw = JSON.stringify(value('Legacy'));
function session(storage,id,server,accept=true) {
  const {AuraDomu,run} = loadCard({storage});
  run('window.confirm=()=>'+accept);
  const c = new AuraDomu();
  c.nav = run("navigator");
  c.config = {};
  c.applyLang = c.toast = c.queue = c.invalidate = ()=>{};
  c._hass = {user:{id},callWS:async m=>{
    if (m.type==='frontend/get_user_data') return {value:server[id]??null};
    server.writes++;
    if (server.fail) throw Error();
    server[id]=m.value;
  }};
  c.ensureStore();
  return c;
}
for (const order of ['AB','BA']) test('legacy stays separate across reload and accounts '+order,async()=>{
  const storage=new Map([[key,raw]]), server={writes:0};
  for (const id of order+order) {
    const c=session(storage,id,server,false);
    assert.deepEqual(Object.keys(c.store.user.entities),[]);
    assert.ok(!c.legacyCopy());
    c.gotPrefs('user',null);
    await c.claimLegacy();
    assert.equal(storage.get(key),raw);
  }
  const [a,b]=order;
  const c=session(storage,a,server);
  c.gotPrefs('user',null);
  server[a]=value('Remote');
  await c.claimLegacy();
  assert.equal(server.writes,0);
  assert.equal(storage.get(key),raw);
  const next=session(storage,b,server);
  next.gotPrefs('user',null);
  server.fail=true;
  await next.claimLegacy();
  assert.equal(storage.get(key),raw);
  assert.equal(server[b],undefined);
  server.fail=false;
  const retry=session(storage,b,server);
  retry.gotPrefs('user',null);
  await retry.claimLegacy();
  await retry.claimLegacy();
  assert.equal(server.writes,2);
  assert.equal(server[b].entities['light.demo'].name,'Legacy');
  assert.equal(storage.has(key),false);
  assert.equal(storage.get(retry.localKey()+':legacy-backup'),raw);
  assert.equal(server[a].entities['light.demo'].name,'Remote');
});
test('pending write, restart, failed verification and scoped data',async()=>{
  const storage=new Map([[key,raw]]), server={writes:0};
  const c=session(storage,'A',server);
  c.gotPrefs('user',null);
  let release;
  c._hass.callWS=async m=>{
    if (m.value) { await new Promise(r=>release=r); return; }
    return {value:null};
  };
  const write=c.claimLegacy();
  await new Promise(r=>setTimeout(r,5));
  const b=session(storage,'B',server);
  b.gotPrefs('user',null);
  await b.claimLegacy();
  assert.equal(server.writes,0);
  release();
  await write;
  assert.equal(storage.get(key),raw);
  storage.set(c.localKey()+':prefs',JSON.stringify(value('Local')));
  assert.equal(session(storage,'A',server).store.user.entities['light.demo'].name,'Local');
});
for (const locks of [false,true]) for (const ids of ['AA','AB','BA']) {
  test('simultaneous transfers '+ids+' with Web Locks '+locks,async()=>{
    const storage=new Map([[key,raw],[key+':pending',(Date.now()-120000)+':expired']]);
    const server={writes:0};
    let queue=Promise.resolve();
    const clients=[...ids].map(id=>{
      const c=session(storage,id,server);
      c.gotPrefs('user',null);
      return c;
    });
    if (locks) for (const c of clients) c.nav.locks={request:(_,fn)=>queue=queue.then(fn)};
    await Promise.all(clients.map(c=>c.claimLegacy()));
    assert.equal(server.writes,1);
    assert.equal(server[ids[0]].entities['light.demo'].name,'Legacy');
    assert.equal(storage.get(clients[0].localKey()+':legacy-backup'),raw);
    assert.equal(storage.has(key),false);
    if (!locks) assert.equal(storage.has(key+':pending'),false);
  });
}

for (const timing of ['before','during','echo','newer','failed recovery','own only']) {
  test('legacy transfer with account notification: '+timing,async()=>{
    const storage=new Map([[key,raw]]), c=session(storage,'A',{});
    const notices=[], foreign=value('Remote');
    let server=null, writes=0, reads=0;
    c.toast=msg=>notices.push(msg);
    c.gotPrefs('user',null);
    c._hass.callWS=async m=>{
      if (m.type==='frontend/get_user_data') {
        reads++;
        if (reads===1 && timing==='before') {
          c.gotPrefs('user',server=foreign);
          return {value:null};
        }
        if (reads===3 && timing==='newer') server=value('Newer');
        return {value:server};
      }
      writes++;
      if (writes===1 && timing!=='own only') c.gotPrefs('user',server=foreign);
      if (writes===2 && timing==='failed recovery') throw Error();
      server=m.value;
      if (timing==='echo' || timing==='own only') c.gotPrefs('user',server);
    };
    await c.claimLegacy();
    await c.claimLegacy();
    if (timing==='own only') {
      assert.equal(writes,1);
      assert.equal(storage.has(key),false);
      assert.ok(!c.store.legacyConflict);
      return;
    }
    assert.equal(writes,timing==='before'?0:timing==='newer'?1:2);
    assert.equal(storage.get(key),raw);
    assert.deepEqual(JSON.parse(storage.get(c.localKey()+':legacy-conflict')),foreign);
    assert.equal(c.store.legacyConflict,true);
    assert.ok(notices.length);
    assert.ok(!c.legacyCopy());
    const wanted=timing==='newer'?'Newer':'Remote';
    assert.equal(c.store.user.entities['light.demo'].name,wanted);
    if (timing!=='failed recovery') assert.equal(server.entities['light.demo'].name,wanted);
  });
}
