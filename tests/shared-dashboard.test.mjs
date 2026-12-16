import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const alpha = 'aura-test', beta = 'aura.-test';
const key = dashboard => 'aura-domu.shared-dashboard:v1:' + dashboard;
const tile = 't' + '1'.repeat(32);
const plain = value => JSON.parse(JSON.stringify(value));
const snapshot = dashboard => ({
  v:1, dashboard, enabled:true, revision:'test-revision',
  sections:{
    entities:{'light.desk':{name:'Desk',hidden:false,room:'office'}},
    rooms:{office:{hidden:false,pos:1}},
    home:{cards:{order:['lights'],on:{lights:true}},rooms:['office'],pins:['media_player.desk'],tiles:{add:['sensor.temp']}},
    navigation:{order:['home','rooms','own1'],hidden:{energy:true},names:{rooms:'Spaces'}},
    customTabs:{own1:{name:'Daily',icon:'mdi:chair',tiles:{
      special:{[tile]:{type:'departures',options:{departure:['sensor.departure']}}},
      order:['tile:'+tile],
    }}},
    security:{order:['alarm','locks'],hidden:{locks:true},tiles:{hide:['cam:camera.office']}},
    people:{hidden:[]},
  },
});

function setup() {
  const {AuraDomu,location,storage,run} = loadCard(), card = new AuraDomu();
  Object.defineProperty(card,'isConnected',{value:true});
  card.config = {};
  card.queue = card.loadEnergyPrefs = () => {};
  const readings = [];
  const panels = {
    [alpha]:{component_name:'lovelace'},[beta]:{component_name:'lovelace'},
    config:{component_name:'config'},
  };
  const connection = {subscribeMessage(receive,request) {
    if (!request.key.startsWith('aura-domu.shared-dashboard:')) return Promise.resolve(()=>{});
    return new Promise((resolve,reject)=>{
      const read = {receive,request,finish:()=>resolve(()=>{ read.closed = true; }),reject};
      readings.push(read);
    });
  }};
  card._hass = {...makeHass({}),user:{id:'regular',is_admin:false},panels,connection,connected:true,
    callWS:async () => { assert.fail('The shared reader must not call a write command'); }};
  location.pathname = '/'+alpha+'/home';
  return {card,location,storage,readings,run};
}

test('a shared snapshot preserves personal settings while stored separately',async ()=>{
  const {card,readings,storage} = setup();
  card.gotPrefs('user',{entities:{'light.desk':{name:'My desk'}}});
  const original = plain(card.prefs()), stored = [...storage];
  const reading = card.startSharedDashboardPrefs();
  assert.equal(card.sharedDashboardState().status,'loading');
  assert.deepEqual(plain(readings[0].request),{type:'frontend/subscribe_system_data',key:key(alpha)});
  const value = snapshot(alpha);
  readings[0].receive({value});
  readings[0].finish();
  await reading;
  assert.deepEqual(plain(card.sharedDashboardState()),{status:'ready',snapshot:value});
  value.sections.entities['light.desk'].name = 'Changed outside the reader';
  assert.equal(card.sharedDashboardState().snapshot.sections.entities['light.desk'].name,'Desk');
  assert.deepEqual(plain(card.prefs()),original);
  assert.deepEqual([...storage],stored);
  readings[0].receive({value:{v:1,dashboard:alpha,enabled:false,revision:'disabled',sections:{people:{hidden:[]}}}});
  assert.deepEqual(plain(card.sharedDashboardState().snapshot.sections),{people:{hidden:[]}});
  assert.equal(card.sharedDashboardState().snapshot.enabled,false);
  readings[0].receive({value:null});
  assert.equal(card.sharedDashboardState().status,'empty');
});

test('shared snapshots reject cross-dashboard data and anything outside the layout allowlist',async ()=>{
  const {card,readings} = setup();
  const reading = card.startSharedDashboardPrefs();
  const {receive,finish} = readings[0];
  finish();
  await reading;
  for (const change of [
    v=>{ v.dashboard=beta; },
    v=>{ v.v=2; },
    v=>{ v.enabled='true'; },
    v=>{ v.sections.screen={kiosk:'on'}; },
    v=>{ v.sections.entities['light.desk'].readonly=false; },
    v=>{ v.sections.rooms.office.temperature='sensor.foo'; },
    v=>{ v.sections.security.tiles.actions={'button.open':{name:'Open'}}; },
    v=>{ v.sections.customTabs.own1.hero='/local/panel.jpg?token=example'; },
    v=>{ v.sections.customTabs.own1.tiles.special[tile].type='future'; },
    v=>{ v.sections.customTabs.own1.tiles.special[tile].options.token='example'; },
    v=>{ v.sections.customTabs.own1.tiles.special={}; },
    v=>{ v.sections.people.hidden=['device_tracker.person']; },
    v=>{ v.sections.home.tiles.order=['https://example.test/secret']; },
  ]) {
    const value = snapshot(alpha);
    change(value);
    receive({value});
    assert.deepEqual(plain(card.sharedDashboardState()),{status:'invalid'});
  }
});

test('view changes retain a subscription, while dashboard and account changes clear callbacks and separate legacy collisions',async ()=>{
  const {card,location,readings} = setup();
  const first = card.startSharedDashboardPrefs();
  readings[0].receive({value:snapshot(alpha)});
  location.pathname = '/'+alpha+'/another-view';
  card.onSharedDashboardLocation();
  assert.equal(readings.length,1);
  const legacy = card.prefsKey();
  location.pathname = '/'+beta+'/home';
  assert.equal(card.prefsKey(),legacy);
  assert.equal(card.sharedDashboardState().status,'unavailable');
  const second = card.startSharedDashboardPrefs();
  assert.equal(readings[1].request.key,key(beta));
  readings[0].receive({value:snapshot(alpha)});
  readings[0].finish();
  await first;
  assert.equal(readings[0].closed,true);
  readings[1].receive({value:snapshot(beta)});
  readings[1].finish();
  await second;
  assert.equal(card.sharedDashboardState().snapshot.dashboard,beta);
  card.hass = {...card._hass,user:{id:'another-user',is_admin:false}};
  readings[1].receive({value:snapshot(beta)});
  assert.equal(card.sharedDashboardState().status,'loading');
  assert.equal(readings[2].request.key,key(beta));
  readings[2].finish();
  await Promise.resolve();
  assert.equal(readings[1].closed,true);
});

test('a disconnect, replaced HA connection, unsupported API or non-dashboard path cannot reuse a snapshot',async ()=>{
  const {card,location,readings} = setup();
  const first = card.startSharedDashboardPrefs();
  readings[0].receive({value:snapshot(alpha)});
  readings[0].finish();
  await first;
  card.hass = {...card._hass,connected:false};
  assert.equal(card.sharedDashboardState().status,'unavailable');
  card.hass = {...card._hass,connected:true};
  assert.equal(readings.length,2,'reconnect with the same connection object resubscribes');
  const replaced = {...card._hass.connection};
  card.hass = {...card._hass,connection:replaced};
  assert.equal(readings.length,3);
  readings[1].receive({value:snapshot(alpha)});
  readings[1].finish();
  readings[2].reject(new Error('unknown_command'));
  await new Promise(setImmediate);
  readings[2].receive({value:snapshot(alpha)});
  assert.deepEqual(plain(card.sharedDashboardState()),{status:'unavailable'});
  for (const path of ['/', '/config/dashboard', '/%invalid', '/unknown/home']) {
    location.pathname = path;
    await card.startSharedDashboardPrefs();
    assert.equal(card.sharedDashboardState().status,'unavailable');
  }
  assert.equal(readings.length,3);
  assert.equal(readings[0].closed,true);
  assert.equal(readings[1].closed,true);
});

async function editorSetup({admin = true} = {}) {
  const {card,storage,readings,location,run} = setup();
  run('globalThis.crypto = {getRandomValues: bytes => bytes.fill(42)}');
  card._hass.user.is_admin = admin;
  const messages = [];
  let value = null;
  const publish = next => {
    value = next;
    readings.at(-1).receive({value:next});
  };
  card._hass.callWS = async msg => {
    assert.equal(msg.key,key(alpha));
    messages.push(plain(msg));
    if (msg.type === 'frontend/get_system_data') return {value};
    assert.equal(msg.type,'frontend/set_system_data');
    publish(msg.value);
  };
  const started = card.startSharedDashboardPrefs();
  publish(null);
  readings[0].finish();
  await started;
  return {card,messages,storage,publish,location};
}

test('admin previews Home and navigation using existing editors, then saves without changing personal values',async ()=>{
  const {card,messages,storage} = await editorSetup();
  storage.set('aura-domu:tabs',JSON.stringify({media:true,own1:true}));
  storage.set('aura-domu:cards',JSON.stringify({order:['lights'],on:{lights:false}}));
  storage.set('aura-domu:kiosk','on');
  card.gotPrefs('user',{ui:{home_rooms:['personal'],tab_names:{rooms:'My rooms'}}});
  const personal = plain(card.prefs()), screen = [...storage];
  await card.sharedDashboardAction('shared-edit');
  await card.sharedDashboardAction('shared-area','home');
  await card.sharedDashboardAction('shared-area','navigation');
  card.setHomeRoomPrefs(['shared']);
  card.editCards('card-toggle','lights');
  card.editSharedArea('navigation',nav=>{ nav.names = {rooms:'Our rooms'}; });
  assert.equal(card.tabLabel('rooms'),'Our rooms');
  assert.deepEqual(plain(card.homeRoomPrefs()),['shared']);
  assert.deepEqual(plain(card.prefs()),personal);
  assert.deepEqual([...storage],screen);
  await card.sharedDashboardAction('shared-enabled');
  await card.sharedDashboardAction('shared-save');
  assert.deepEqual(messages.map(x=>x.type),['frontend/get_system_data','frontend/set_system_data','frontend/get_system_data']);
  assert.equal(card.activeSharedDraft(),undefined);
  assert.equal(card.tabLabel('rooms'),'Our rooms');
  assert.equal(card.effectiveTabPrefs().media,undefined);
  assert.equal(card.effectiveTabPrefs().own1,true);
  assert.deepEqual(plain(card.prefs()),personal);
  assert.deepEqual([...storage],screen);
  await card.sharedDashboardAction('shared-edit');
  await card.sharedDashboardAction('shared-enabled');
  await card.sharedDashboardAction('shared-save');
  assert.equal(card.tabLabel('rooms'),'My rooms');
  assert.deepEqual(plain(card.homeRoomPrefs()),['personal']);
  assert.deepEqual([...storage],screen);
});

test('readers and demoted admins cannot write, and a competing revision preserves the draft',async ()=>{
  const {card,messages,publish} = await editorSetup({admin:false});
  await card.sharedDashboardAction('shared-edit');
  assert.equal(card.activeSharedDraft(),undefined);
  assert.deepEqual(messages,[]);
  card._hass.user.is_admin = true;
  await card.sharedDashboardAction('shared-edit');
  await card.sharedDashboardAction('shared-area','home');
  card.setHomeRoomPrefs(['draft']);
  publish({v:1,dashboard:alpha,enabled:false,revision:'other',sections:{home:{rooms:['other']}}});
  await card.sharedDashboardAction('shared-save');
  assert.equal(card.activeSharedDraft().status,'conflict');
  assert.deepEqual(plain(card.activeSharedDraft().sections.home.rooms),['draft']);
  assert.deepEqual(messages,[]);
  await card.sharedDashboardAction('shared-reload');
  assert.equal(card.activeSharedDraft().base.revision,'other');
  card.hass = {...card._hass,user:{...card._hass.user,is_admin:false}};
  assert.equal(card.sharedDashboardDraft,null);
  assert.equal(messages.filter(x=>x.type === 'frontend/set_system_data').length,0);
});

test('a disconnect while waiting for the preflight read prevents a queued write',async ()=>{
  const {card} = await editorSetup();
  await card.sharedDashboardAction('shared-edit');
  let finish;
  card._hass.callWS = msg=>{
    assert.equal(msg.type,'frontend/get_system_data');
    return new Promise(resolve=>{ finish = resolve; });
  };
  const save = card.sharedDashboardAction('shared-save');
  card.hass = {...card._hass,connected:false};
  finish({value:null});
  await save;
  assert.equal(card.sharedDashboardDraft,null);
});
