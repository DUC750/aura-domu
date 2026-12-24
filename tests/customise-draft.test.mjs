// Customise on Home: draft, undo, conflict between two devices and changes waiting for a connection.
import test from 'node:test';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {cardWith,loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const plain = x => x === undefined ? undefined : JSON.parse(JSON.stringify(x));
const tick = ms => new Promise(r=>setTimeout(r,ms));
const START = {v:1,entities:{},rooms:{},cameras:{},energy:{},ui:{},own:{},_rev:1};
const KEYS = ['lights','climate','energy','security'];

function fakeHA(value = START) {
  const ha = {value:plain(value),subs:new Set(),writes:0,offline:false};
  ha.callWS = async msg => {
    if (ha.offline) throw new Error('offline');
    if (msg.type === 'frontend/get_user_data') return {value:plain(ha.value)};
    if (msg.type === 'frontend/set_user_data') {
      ha.value = plain(msg.value); ha.writes++;
      await tick(2);
      for (const cb of ha.subs) cb({value:plain(ha.value)});
      return null;
    }
    return {};
  };
  ha.subscribeMessage = (cb,msg) => {
    if (msg.type === 'frontend/subscribe_user_data') { ha.subs.add(cb); setTimeout(()=>cb({value:plain(ha.value)}),0); }
    return Promise.resolve(()=>ha.subs.delete(cb));
  };
  return ha;
}
function device(ha,storage = new Map(),user = 'u1') {
  const card = new (loadCard({storage}).AuraDomu)();
  Object.defineProperty(card,'isConnected',{value:true});
  card.notes = []; card.toast = text=>card.notes.push(text);
  card.queue = card.invalidate = card.applyLang = () => {}; card.config = {}; card.ui.page = 'home';
  card._hass = {...makeHass({}),callWS:ha.callWS,connection:{subscribeMessage:ha.subscribeMessage},user:{id:user,is_admin:true}};
  card.startPrefs();
  card.edit = () => { card.openDraft('home'); card.tabEdit = 'home'; };
  card.place = (key,anchor,after = false) => card.editTabTile('home','place',key,card.keys(),1,{anchor,after});
  card.keys = () => { const saved = card.tabCustom('home').order; return saved.length ? saved : KEYS; };
  return card;
}
const settle = async (...cards) => { for (let i = 0; i < 80; i++) { await tick(25); if (cards.every(c=>!c.prefsTimer && !c.prefsSaving)) break; } await tick(400); };
const order = ha => plain(ha.value.ui.tab_tiles?.home?.order);

test('Cancel writes nothing, Done writes once',async()=>{
  const ha = fakeHA(), card = device(ha); await tick(10);
  card.edit(); card.place('security','lights'); card.place('energy','lights'); card.editTabTile('home','hide','climate');
  assert.deepEqual(plain(card.tabCustom('home').order),['security','energy','lights','climate']);
  await tick(700); assert.equal(ha.writes,0);
  card.closeDraft();
  assert.equal(card.tabEdit,null); assert.deepEqual(plain(card.tabCustom('home').order),[]);
  card.edit(); card.place('security','lights'); card.finishDraft(); await settle(card);
  assert.equal(ha.writes,1); assert.deepEqual(order(ha),['security','lights','climate','energy']);
});
test('Undo and redo, a new change clears redo, history is limited',()=>{
  const card = device(fakeHA()); card.edit();
  card.place('security','lights'); const first = card.keys(); card.place('energy','security');
  card.draftHistory('undo','redo'); assert.deepEqual(plain(card.keys()),plain(first));
  card.draftHistory('redo','undo'); assert.equal(card.keys()[0],'energy');
  card.draftHistory('undo','redo'); card.editTabTile('home','hide','climate');
  assert.equal(card.activeDraft().redo.length,0);
  for (let i = 0; i < 60; i++) card.editTabTile('home',i % 2 ? 'show' : 'hide','lights');
  assert.equal(card.activeDraft().undo.length,50);
});
test('A tile keeps the places of keys that are not on screen',()=>{
  const card = device(fakeHA({...START,ui:{tab_tiles:{home:{order:['lights','gone','climate','energy']}}}}));
  card.store.user = {...card.store.user,ui:{tab_tiles:{home:{order:['lights','gone','climate','energy']}}}}; card.prefsCache = null;
  card.edit(); card.editTabTile('home','place','energy',['lights','climate','energy'],1,{anchor:'lights',after:false});
  assert.deepEqual(plain(card.tabCustom('home').order),['energy','gone','lights','climate']);
});
test('Everything changed on the page belongs to the draft, the language does not',async()=>{
  const ha = fakeHA(), card = device(ha); await tick(10);
  card.edit(); card.setPrefs(p=>{ p.entities['light.x'] = {name:'New'}; p.ui.language = 'de'; }); await settle(card);
  assert.equal(ha.value.ui.language,'de'); assert.equal(ha.value.entities['light.x'],undefined); assert.equal(card.prefs().entities['light.x'].name,'New');
  card.closeDraft(); assert.equal(card.prefs().entities['light.x'],undefined);
});
test('Settings changed on another page while a draft waits are saved without the draft',async()=>{
  const ha = fakeHA(), card = device(ha); await tick(10);
  card.edit(); card.place('security','lights'); card.ui.page = 'settings';
  card.setPrefs(p=>{ p.entities['light.x'] = {name:'New'}; }); await settle(card);
  assert.equal(ha.value.entities['light.x'].name,'New'); assert.equal(order(ha),undefined);
  card.ui.page = 'home'; assert.equal(card.keys()[0],'security');
});
test('A draft survives leaving the page and a reload, but not a change of account',async()=>{
  const ha = fakeHA(), storage = new Map(), card = device(ha,storage); await tick(10);
  card.edit(); card.place('security','lights'); card.ui.page = 'settings';
  assert.equal(card.draftBar(),'');
  card.ui.page = 'home'; card.tabEdit = null;
  assert.deepEqual(plain(card.tabCustom('home').order),[]);
  assert.match(card.draftBar(),/draft-resume/);
  const other = device(ha,storage,'u2'); other.ensureStore(); assert.equal(other.layoutDrafts.size,0);
  const again = device(ha,storage); await tick(10); again.tabEdit = 'home';
  assert.equal(again.keys()[0],'security'); again.finishDraft(); await settle(again);
  assert.equal(order(ha)[0],'security'); assert.equal([...storage.keys()].some(k=>k.endsWith(':u1:drafts')),false);
});
test('Without a connection the draft stays open',async()=>{
  const ha = fakeHA(), card = device(ha); await tick(10);
  card.edit(); card.place('security','lights'); card._hass = {...card._hass,connected:false}; card.finishDraft();
  assert.equal(card.tabEdit,'home'); assert.equal(card.notes.length,1); assert.equal(ha.writes,0);
  card._hass = {...card._hass,connected:true}; card.finishDraft(); await settle(card);
  assert.equal(order(ha)[0],'security');
});
test('A failed save waits in its own slot and arrives after a reload',async()=>{
  const ha = fakeHA(), storage = new Map(), card = device(ha,storage); await tick(10);
  card.edit(); card.place('security','lights'); ha.offline = true; card.finishDraft(); await settle(card);
  assert.ok([...storage.keys()].some(k=>k.endsWith(':dirty-layout'))); assert.equal([...storage.keys()].some(k=>k.endsWith(':dirty')),false);
  ha.offline = false; ha.subs.clear();
  const again = device(ha,storage); await settle(again);
  assert.equal(order(ha)[0],'security'); assert.equal([...storage.keys()].some(k=>k.endsWith(':dirty-layout')),false);
});
test('Two devices editing different tabs at the same time keep both changes',async()=>{
  const ha = fakeHA(), a = device(ha), b = device(ha); await tick(10);
  a.edit(); a.place('security','lights'); a.finishDraft(); b.editTabTile('climate','hide','x'); await settle(a,b); await settle(a,b);
  assert.equal(order(ha)[0],'security'); assert.deepEqual(plain(ha.value.ui.tab_tiles.climate),{hide:['x']});
  assert.deepEqual(plain(a.prefs().ui.tab_tiles),plain(b.prefs().ui.tab_tiles));
});
test('Order and hidden tiles of Home from two devices are merged',async()=>{
  const ha = fakeHA(), a = device(ha), b = device(ha); await tick(10);
  a.edit(); b.edit(); a.place('security','lights'); b.editTabTile('home','hide','climate');
  a.finishDraft(); await settle(a,b); b.finishDraft(); await settle(a,b);
  assert.deepEqual(plain(ha.value.ui.tab_tiles.home),{order:['security','lights','climate','energy'],hide:['climate']});
});
for (const mine of [true,false]) test(`The same order changed on two devices asks first (${mine ? 'mine' : 'other'})`,async()=>{
  const ha = fakeHA(), a = device(ha), b = device(ha); await tick(10);
  a.edit(); b.edit(); a.place('security','lights'); b.place('energy','lights');
  a.finishDraft(); await settle(a,b); b.finishDraft(); await settle(a,b);
  assert.equal(order(ha)[0],'security'); assert.match(b.draftBar(),/draft-mine/);
  if (mine) b.finishDraft(true); else b.closeDraft();
  await settle(a,b); assert.equal(order(ha)[0],mine ? 'energy' : 'security'); assert.equal(b.layoutDrafts.size,0);
});
test('A conflict found while saving becomes a draft again',async()=>{
  const ha = fakeHA(), a = device(ha), b = device(ha); await tick(10);
  a.edit(); b.edit(); a.place('security','lights'); b.place('energy','lights'); a.finishDraft(); b.finishDraft();
  await settle(a,b); await settle(a,b);
  const asks = [a,b].filter(c=>c.layoutDrafts.get('home')?.conflict); assert.equal(asks.length,1);
  const winner = order(ha)[0]; asks[0].finishDraft(true); await settle(a,b);
  assert.notEqual(order(ha)[0],winner);
});
test('Drafts of a room, a custom tab and Security stay apart and are saved separately',async()=>{
  const ha = fakeHA({...START,own:{own1:{name:'Mine',tiles:{add:['light.a','light.b','light.c']}}}}), card = device(ha); await tick(10);
  card.ui.page = 'own1'; card.tabEdit = 'own1'; card.openDraft('own1');
  card.editTabTile('own1','place','ent:light.c',['ent:light.a','ent:light.b','ent:light.c'],1,{anchor:'ent:light.a',after:false});
  card.editTabTile('own1','swap','ent:light.b',[],1,{to:'light.z'});
  card.editTabTile('own1','swap','ent:light.a',[],1,{to:'light.z'});
  assert.deepEqual(plain(card.tabCustom('own1').add),['light.a','light.z','light.c'],'an entity is on a tab only once');
  card.tabEdit = null; card.ui.page = 'security'; card.secEdit = true; card.openDraft('security'); card.editTabTile('security','hide','cam:x');
  card.secEdit = false; card.ui.page = 'room'; card.ui.area = 'living'; card.editMode = true; card.openDraft('room:living');
  card.setPrefs(p=>{ p.ui.tab_tiles = {...p.ui.tab_tiles,'room:living':{order:['b','a']},'room-grid:lights:living':{hide:['entity:light.x']}}; });
  assert.equal(card.layoutDrafts.size,3); assert.equal(ha.writes,0);
  card.finishDraft(); assert.equal(card.editMode,false); await settle(card);
  assert.deepEqual(Object.keys(ha.value.ui.tab_tiles).sort(),['room-grid:lights:living','room:living']);
  card.ui.page = 'own1'; card.finishDraft(); await settle(card);
  assert.deepEqual(plain(ha.value.own.own1.tiles.order),['ent:light.c','ent:light.a','ent:light.z']); assert.equal(ha.value.own.own1.name,'Mine');
  card.ui.page = 'security'; card.closeDraft(); await settle(card); assert.equal(ha.value.ui.tab_tiles.security,undefined);
});
test('A tile dropped under another header moves to that group',()=>{
  const tiles = {add:['light.a','light.b','light.c'],order:['ent:light.a','sep:s1','ent:light.b','ent:light.c'],sep:[{id:'s1',name:'One'}]};
  const card = device(fakeHA()); card.store.user = {...card.store.user,own:{own1:{name:'Mine',tiles}}}; card.prefsCache = null;
  card.ui.page = 'own1'; card.tabEdit = 'own1'; card.openDraft('own1');
  card.editTabTile('own1','place','ent:light.a',tiles.order,1,{anchor:'ent:light.b',after:true});
  assert.deepEqual(plain(card.tabCustom('own1').order),['sep:s1','ent:light.b','ent:light.a','ent:light.c']);
});
test('The same order of another tab changed on two devices asks as well',async()=>{
  const ha = fakeHA(), a = device(ha), b = device(ha); await tick(10);
  for (const c of [a,b]) { c.ui.page = 'climate'; c.tabEdit = 'climate'; c.openDraft('climate'); }
  a.editTabTile('climate','up','b',['a','b','c']); b.editTabTile('climate','up','c',['a','b','c']);
  a.finishDraft(); await settle(a,b); b.finishDraft(); assert.match(b.draftBar(),/draft-mine/);
  b.finishDraft(true); await settle(a,b); assert.deepEqual(plain(ha.value.ui.tab_tiles.climate.order),['a','c','b']);
});
test('Drop target names a neighbour and a side',()=>{
  const {run} = loadCard(), at = (x,y,key = 'a',wide = false) => plain(run(`tileDropTarget({left:0,top:0,right:300,bottom:200},${JSON.stringify(wide
    ? [{key:'a',left:0,top:0,right:300,bottom:90},{key:'b',left:0,top:100,right:300,bottom:200}]
    : [{key:'a',left:0,top:0,right:90,bottom:90},{key:'b',left:100,top:0,right:190,bottom:90},{key:'c',left:200,top:0,right:290,bottom:90}])},'${key}',${x},${y})`));
  assert.deepEqual(at(180,40),{anchor:'b',after:true,stacked:false}); assert.equal(at(110,40),null,'place it already has');
  assert.equal(at(40,40),null); assert.equal(at(600,40),null,'outside');
  assert.deepEqual(at(50,180,'a',true),{anchor:'b',after:true,stacked:true});
});
test('A drag held at the bar or at the menu scrolls to the last or first tile and drops there',()=>{
  const {AuraDomu,run} = loadCard(), card = new AuraDomu(), low = 700; run('globalThis.innerHeight = 844');
  for (const [y,key,start,want] of [[820,'a',0,{anchor:'d',after:true}],[20,'d',1600,{anchor:'a',after:false}]]) {
    const scroller = {scrollTop:start}, shift = start;
    const items = ['a','b','c','d'].map((k,i)=>({key:k,n:{dataset:{},style:{},isConnected:true},left:0,right:300,top:300 + i * 500 - shift,bottom:780 + i * 500 - shift}));
    const g = card.tileDrag = {node:items.find(i=>i.key === key).n,key,items,board:{left:0,right:300,top:items[0].top,bottom:items[3].bottom},x:150,y,x0:150,y0:400,scroller,scroll:start,barTop:low,target:null};
    for (let i = 0; i < 400; i++) card.drawTileDrag();
    const end = scroller.scrollTop; card.drawTileDrag();
    assert.equal(scroller.scrollTop,end,'stops at the end of the tiles');
    assert.deepEqual({anchor:g.target.anchor,after:g.target.after},want);
    card.tileDrag = null;
  }
});
test('Done is offered once: in the bar while a draft is open',async()=>{
  const card = device(fakeHA()); await tick(10); card.tabEdit = 'home';
  assert.match(card.draftBar(),/data-act="hero-tools" data-val="home"/);
  card.edit(); assert.doesNotMatch(card.draftBar(),/hero-tools/); assert.match(card.draftBar(),/draft-done/);
});

test('Customise: a new tab made while another page is edited belongs to the account, not to that draft', () => {
  const c = cardWith(makeHass({entities:[{id:'light.lamp',name:'Lamp',state:'on'}]}),{});
  c.queue = c.invalidate = () => {};
  c.ui.page = 'climate';
  c.openDraft('climate'); c.tabEdit = 'climate';
  assert.equal(c.ownSave(q=>{ q.own.own1 = {name:'New',icon:'spark',hero:'none'}; },true),true);
  assert.equal(c.layoutDrafts.get('climate').changes.size,0);
  c.tabEdit = null; c.ui.page = 'home';
  assert.equal(c.ownTabs(true).own1?.name,'New');
  clearTimeout(c.prefsTimer);
});
test('A notice closed while Home is edited stays closed after Cancel, the layout does not',async()=>{
  const ha = fakeHA(), card = device(ha); await tick(10);
  card.edit(); card.place('security','lights'); card.dismissNotice('battery:x');
  assert.equal(card.keys()[0],'security'); assert.equal(card.activeDraft().undo.length,1,'closing a notice is no step of the layout');
  card.closeDraft(); await settle(card);
  assert.deepEqual(plain(ha.value.ui.notice_seen),['battery:x']); assert.equal(order(ha),undefined);
});
test('The bar of a draft is not covered by the room list',()=>{
  assert.match(fs.readFileSync(new URL('../src/aura-domu.js',import.meta.url),'utf8'),/\.aura:has\(#draft-slot:not\(:empty\)\) \.room-strip\{position:static\}/);
});
