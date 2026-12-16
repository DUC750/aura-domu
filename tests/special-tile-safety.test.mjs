import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const first = 't' + '1'.repeat(32), second = 't' + '2'.repeat(32), third = 't' + '3'.repeat(32);
const departureId = 't' + '4'.repeat(32);
const future = {type:'future',options:{version:2,fields:[{path:'example',enabled:true}]}};
const known = {type:'parcels',options:{entities:[]}};
const departures = {type:'departures',options:{name:'Station',departure:['sensor.departure'],delay:'sensor.delay',
  leave_at:'',travel_time:'',changes:'',disruption:'binary_sensor.disruption'}};
const photo = {icon:'tree',name:'Morning',futureTab:{variant:'new'},tiles:{
  special:{[first]:future,[second]:known,[departureId]:departures},
  order:['tile:'+first,'tile:'+second,'tile:'+departureId],hide:['tile:'+first],show:['tile:'+second]}};
const start = {v:1,own:{own1:photo,own2:{icon:'star',name:'Evening'}},futureSection:{sample:1},_rev:1};
const copy = v=>JSON.parse(JSON.stringify(v));
function client(t,remote,specialTileCreation) {
  const {AuraDomu,storage} = loadCard({specialTileCreation}), card = new AuraDomu(), notices = [];
  card.config={language:'en',rooms:[]};
  card.queue=card.refreshScreen=()=>{};
  card.toast=msg=>notices.push(msg);
  card._hass={...makeHass({}),user:{id:'a'},connected:true,connection:{},
    callWS:async msg=>{
      if(msg.type==='frontend/get_user_data')return {value:copy(remote.value)};
      assert.equal(msg.type,'frontend/set_user_data');
      remote.writes=(remote.writes || 0)+1;
      remote.beforeSet?.();
      remote.value=copy(msg.value);
    }};
  card.applyLang();
  card.gotPrefs('user',copy(remote.value));
  card.ui.page=card.tabEdit='own1';
  t.after(()=>{clearTimeout(card.prefsTimer);clearTimeout(card.prefsVerifyTimer);clearTimeout(card.lockArmTimer);});
  return {card,notices,storage};
}
function addRemote(remote) {
  remote.value.own.own1.tiles.special[third]=future;
  remote.value.own.own1.tiles.order.push('tile:'+third);
  remote.value._rev++;
}
test('compatibility build blocks creation and preserves both built-in types and unknown data through save and restore',async t=>{
  const remote={value:copy(start)}, {card}=client(t,remote,false);
  assert.equal(card.pickOptions('tab_add','own1').options.some(([k])=>k.startsWith('special:')),false);
  for (const instance of [known,departures]) {
    assert.equal(card.editSpecialTile('own1','add',null,{instance}).ok,false);
  }
  card.setPrefs(p=>{p.own.own1.name='Commute';});
  await card.savePrefs();
  assert.equal(remote.value.own.own1.name,'Commute');
  assert.deepEqual(remote.value.own.own1.tiles,photo.tiles);
  const backup = card.backupText();
  assert.deepEqual(JSON.parse(backup).own.own1.tiles,photo.tiles);

  const restored={value:{v:1}}, {card:other}=client(t,restored,false);
  assert.equal(other.importPrefs(backup),true);
  await other.savePrefs();
  assert.deepEqual(restored.value.own.own1.tiles,photo.tiles);
});
test('a stale rename, a new specialised tile and changes on another tab are combined',async t=>{
  const remote={value:copy(start)}, {card:a}=client(t,remote), {card:b}=client(t,remote);
  a.setPrefs(p=>{p.own.own1.name='Commute';p.entities['light.x']={hidden:true};});
  b.setPrefs(p=>{
    p.own.own2.name='Night';
    p.own.own1.tiles.special[third]=future;
    p.own.own1.tiles.order.push('tile:'+third);
  });
  await b.savePrefs();await a.savePrefs();
  assert.equal(remote.value.own.own1.name,'Commute');
  assert.equal(remote.value.own.own2.name,'Night');
  assert.deepEqual(remote.value.own.own1.tiles.special,{...photo.tiles.special,[third]:future});
  assert.deepEqual(remote.value.own.own1.tiles.order,[...photo.tiles.order,'tile:'+third]);
  assert.deepEqual(remote.value.own.own1.futureTab,photo.futureTab);
  assert.deepEqual(remote.value.futureSection,start.futureSection);
  assert.equal(remote.value.entities['light.x'].hidden,true);
});
test('overlapping changes block the write and a deliberate edit from the refreshed tab can resolve it',async t=>{
  const remote={value:copy(start)}, {card,notices}=client(t,remote);
  card.setPrefs(p=>{p.own.own1.tiles.hide.push('tile:'+second);});
  addRemote(remote);
  await card.savePrefs();
  assert.equal(remote.writes,undefined);
  assert.ok(card.prefsDirty.size);
  assert.match(notices.at(-1),/was not saved/);
  assert.deepEqual(copy(card.tabCustom('own1').special[third]),future);
  card.setPrefs(p=>{p.own.own1.tiles.hide.push('tile:'+second);});
  await card.savePrefs();
  assert.deepEqual(remote.value.own.own1.tiles.hide,['tile:'+first,'tile:'+second]);
  assert.ok(remote.value.own.own1.tiles.special[third]);
});
test('an old whole-tab pending edit cannot erase current special tiles',async t=>{
  const remote={value:copy(start)}, {card}=client(t,remote);
  card.prefsDirty.set(['own','own1',''].join(String.fromCharCode(0)),{icon:'tree',name:'Stale'});
  await card.savePrefs();
  assert.equal(remote.writes,undefined);
  assert.deepEqual(remote.value.own.own1.tiles,photo.tiles);
});
test('remove and reset require confirmation and never remove a newly added tile on a stale tab',async t=>{
  const remote={value:copy(start)}, {card}=client(t,remote);
  assert.equal(card.editSpecialTile('own1','remove',second).ok,false);
  assert.equal(card.editSpecialTile('own1','remove',second).ok,true);
  await card.savePrefs();
  assert.equal(remote.value.own.own1.tiles.special[second],undefined);
  assert.deepEqual(remote.value.own.own1.tiles.special[first],future);
  card.editTabTile('own1','reset');assert.ok(card.tabCustom('own1').special[first]);
  card.editTabTile('own1','reset');addRemote(remote);
  await card.savePrefs();
  assert.equal(remote.writes,1);
  assert.ok(remote.value.own.own1.tiles.special[third]);
  card.editTabTile('own1','reset');card.editTabTile('own1','reset');
  await card.savePrefs();
  assert.equal(remote.value.own.own1.tiles,undefined);
});
test('restore confirmation is tied to the current data and Undo restores the previous compatible backup',async t=>{
  const remote={value:copy(start)}, {card}=client(t,remote);
  const old=JSON.stringify({own:{own1:{icon:'tree'}},screen:{theme:'dark'}});
  assert.equal(card.importPrefs(old),false);
  assert.equal(card.screenValue('theme'),undefined);
  assert.equal(card.importPrefs(old),true);
  addRemote(remote);await card.savePrefs();
  assert.equal(remote.writes,undefined);
  assert.ok(remote.value.own.own1.tiles.special[third]);
  assert.equal(card.importPrefs(old),false);
  assert.equal(card.importPrefs(old),true);
  await card.savePrefs();
  assert.equal(remote.value.own.own1.tiles,undefined);
  card.undoImport();await card.savePrefs();
  assert.ok(remote.value.own.own1.tiles.special[third]);
});
test('a peer update observed while GET is pending is included',async t=>{
  const remote={value:copy(start)}, {card}=client(t,remote);
  const call=card._hass.callWS;let finish;
  card._hass.callWS=msg=>msg.type==='frontend/get_user_data'?new Promise(r=>{finish=r;}):call(msg);
  card.setPrefs(p=>{p.own.own1.name='Walk';});
  const saving=card.savePrefs();
  const old=copy(remote.value);addRemote(remote);card.gotPrefs('user',copy(remote.value));
  finish({value:old});await saving;
  assert.equal(remote.value.own.own1.name,'Walk');
  assert.ok(remote.value.own.own1.tiles.special[third]);
});
test('an unobserved write after GET remains outside the client-side guard',async t=>{
  const remote={value:copy(start)}, {card}=client(t,remote);
  card.setPrefs(p=>{p.own.own1.name='Walk';});
  remote.beforeSet=()=>addRemote(remote);
  await card.savePrefs();
  assert.equal(remote.writes,1);
  assert.equal(remote.value.own.own1.tiles.special[third],undefined);
});
