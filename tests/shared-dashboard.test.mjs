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
  card.toast = () => {};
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

test('the extended draft copies only layout fields and restores personal presentation when disabled',async ()=>{
  const {card,messages,storage} = await editorSetup();
  card.toast = () => {};
  const fixtures = makeHass({
    areas:[{id:'office',name:'Office'},{id:'study',name:'Study'}],
    entities:[
      {id:'light.desk',name:'Desk',state:'on',area:'office'},
      {id:'light.entry',name:'Entry',state:'unavailable',area:'office'},
      {id:'person.alex',name:'Alex',state:'home'},
      {id:'person.sam',name:'Sam',state:'not_home'},
      {id:'alarm_control_panel.home',name:'Alarm',state:'disarmed'},
    ],
  });
  for (const key of ['states','areas','devices','entities','floors']) card._hass[key] = fixtures[key];
  card.config = {rooms:[{id:'office',name:'Office',lights:['light.desk']},{id:'study',name:'Study',lights:['light.entry']}],
    persons:['person.alex','person.sam']};
  card.gotPrefs('user',{
    entities:{'light.desk':{name:'Personal desk',hidden:false,room:'office',readonly:true,confirm:true,pin:'1234'},
      'light.unreadable':{name:'Private name'}},
    rooms:{office:{hidden:true,temperature:'sensor.private'}},
    ui:{people:['person.alex'],persons_address:true,sections_security:['locks','alarm'],alarm_pin:'1234'},
  });
  storage.set('aura-domu:secsections',JSON.stringify({order:[],off:{motion:true}}));
  const personal = plain(card.prefs()), screen = [...storage];
  await card.sharedDashboardAction('shared-edit');
  for (const area of ['entities','rooms','people','security']) await card.sharedDashboardAction('shared-area',area);
  await card.sharedDashboardAction('shared-import');
  const draft = card.activeSharedDraft();
  assert.deepEqual(plain(draft.sections),{
    entities:{'light.desk':{name:'Personal desk',hidden:false,room:'office'}},
    rooms:{office:{hidden:true}},
    people:{hidden:['person.sam']},
    security:{order:['locks','alarm'],hidden:{motion:true}},
  });
  card.editEntity('light.desk',entity=>{ entity.name = 'Shared desk'; entity.room = 'study'; },true);
  card.toggleRoomPref('office');
  card.editSec('sec-toggle','cameras');
  assert.equal(card.labelFor(card.row('light.desk')),'Shared desk');
  assert.equal(card.row('light.desk').room,'study');
  assert.equal(card.row('light.entry').state,'unavailable');
  assert.equal(card.row('light.unreadable'),undefined);
  assert.equal(card.readOnly('light.desk'),true);
  assert.deepEqual(plain(card.personCards().map(({row})=>row.id)),['person.alex']);
  assert.deepEqual(plain(card.prefs()),personal);
  assert.deepEqual([...storage],screen);
  await card.sharedDashboardAction('shared-enabled');
  await card.sharedDashboardAction('shared-save');
  const saved = messages.find(message=>message.type === 'frontend/set_system_data').value;
  assert.doesNotMatch(JSON.stringify(saved),/readonly|confirm|private|1234|address/);
  card._hass.user.is_admin = false;
  card.editEntity('light.desk',entry=>{ entry.name = 'Blocked'; },true);
  card.toggleRoomPref('office');
  assert.equal(card.labelFor(card.row('light.desk')),'Shared desk');
  assert.deepEqual(plain(card.prefs()),personal);
  assert.deepEqual([...storage],screen);
  card._hass.user.is_admin = true;
  await card.sharedDashboardAction('shared-edit');
  await card.sharedDashboardAction('shared-enabled');
  await card.sharedDashboardAction('shared-save');
  assert.equal(card.labelFor(card.row('light.desk')),'Personal desk');
  assert.equal(card.roomPrefs('office').hidden,true);
  assert.deepEqual([...storage],screen);
});

test('shared tabs use existing editors and keep account and screen settings intact through publish and disable',async ()=>{
  const {card,messages,storage} = await editorSetup();
  card.toast = () => {};
  card._hass.states = makeHass({}).states;
  card._hass.states['sensor.temp'] = {entity_id:'sensor.temp',state:'21',attributes:{friendly_name:'Test sensor'}};
  card._hass.states['sensor.delay'] = {entity_id:'sensor.delay',state:'6',attributes:{unit_of_measurement:'min'}};
  card.gotPrefs('user',{
    own:{
      own1:{name:'Personal',icon:'mdi:chair',hero:'/local/hero.webp',hero_dark:'asis',hero_text_mode:'custom',hero_text:'My heading',
        future_flag:'private',tiles:{add:['sensor.temp','sensor.missing'],order:['sep:s1','tile:'+tile,'ent:sensor.temp'],
          sep:[{id:'s1',name:'Transit'}],special:{[tile]:{type:'departures',options:{
            name:'Route',departure:['sensor.departure','sensor.missing'],delay:'sensor.delay',
            leave_at:'sensor.leave',travel_time:'sensor.duration',changes:'sensor.changes',disruption:'binary_sensor.alert',
          }}}}},
    },
    entities:{'sensor.temp':{name:'Personal label',chips:[{e:'sensor.delay',zero:true,warn:true}],readonly:true,confirm:true},
      'sensor.unrelated':{name:'Private label'}},
  });
  storage.set('aura-domu:tabs',JSON.stringify({own1:true,own3:true}));
  storage.set('aura-domu:taborder',JSON.stringify(['rooms','own1','climate']));
  storage.set('aura-domu:kiosk','on');
  const personal = plain(card.prefs()), screen = [...storage];
  await card.sharedDashboardAction('shared-edit');
  await card.sharedDashboardAction('shared-area','customTabs');
  assert.deepEqual(plain(card.ownTabs()),{});
  await card.sharedDashboardAction('shared-import');
  assert.equal(card.ownTabs().own1.future_flag,undefined);
  assert.equal(card.ownTabs().own1.hero,'/local/hero.webp');
  assert.equal(card.ownTabs().own1.hero_text,'My heading');
  assert.equal(card.hiddenTabs().includes('own1'),true);
  card.toggleTab('own1');
  card.moveTab('tab-up','own1');
  assert.equal(card.tabOrder()[0],'own1');
  assert.equal(card.hiddenTabs().includes('own1'),false);
  assert.deepEqual(plain(card.ownTabs().own1.presentation),{
    'sensor.temp':{name:'Personal label',chips:[{e:'sensor.delay',zero:true,warn:true}]},
  });
  card.ui.page = card.tabEdit = 'own1';
  card.editing = {type:'entity',id:'sensor.temp',tab:'own1'};
  card.editTilePresentation('sensor.temp',entry=>{ entry.name = 'Shared label'; },true);
  card.editorAction('ed-chip-zero','0');
  assert.match(card.ownEntityTile('sensor.temp','own1'),/Shared label.*\+6/);
  card.editTabTile('own1','hide','ent:sensor.temp');
  assert.equal(card.tabCustom('own1').hide.includes('ent:sensor.temp'),true);
  card.editTabTile('own1','show','ent:sensor.temp');
  assert.equal(card.tabCustom('own1').hide.includes('ent:sensor.temp'),false);
  assert.equal(card.ownSepEdit('own1','rename','sep:s1','Trains'),true);
  const old = card.tabCustom('own1').special[tile];
  const result = card.editSpecialTile('own1','update',tile,{expected:old,instance:{
    type:old.type,options:{...old.options,name:'Shared route'},
  }});
  assert.equal(result.ok,true);
  assert.deepEqual(plain(card.tabCustom('own1').special[tile].options),{...plain(old.options),name:'Shared route'});
  const added = card.editSpecialTile('own1','add',null,{group:'s1',instance:{type:'parcels',options:{entities:['sensor.parcels']}}});
  assert.equal(added.ok,true);
  assert.match(card.tabCustom('own1').order.at(-1),/^tile:/);
  assert.equal(card.editSpecialTile('own1','hide',added.id).ok,true);
  assert.equal(card.editSpecialTile('own1','restore',added.id).ok,true);
  assert.equal(card.ownSave(({own})=>{ own.own2 = {name:'New shared tab',icon:'/local/icon.png'}; }),true);
  assert.deepEqual(plain(card.prefs()),personal);
  assert.deepEqual([...storage],screen);
  assert.equal(messages.length,0);
  await card.sharedDashboardAction('shared-enabled');
  await card.sharedDashboardAction('shared-save');
  assert.equal(card.activeSharedDraft(),undefined);
  assert.deepEqual(messages.map(x=>x.type),['frontend/get_system_data','frontend/set_system_data','frontend/get_system_data']);
  assert.equal(card.tabLabel('own2'),'New shared tab');
  const saved = messages[1].value.sections.customTabs;
  assert.deepEqual(saved.own1.tiles.special[added.id],{type:'parcels',options:{entities:['sensor.parcels']}});
  assert.equal(JSON.stringify(saved).includes('readonly'),false);
  assert.equal(card.needsConfirm('sensor.temp'),true);
  assert.equal(card.readOnly('sensor.temp'),true);
  assert.equal(card.ownSave(({own})=>{delete own.own1;}),false);
  await card.sharedDashboardAction('shared-edit');
  await card.sharedDashboardAction('shared-enabled');
  await card.sharedDashboardAction('shared-save');
  assert.equal(card.tabLabel('own1'),'Personal');
  assert.equal(card.ownTabs().own2,undefined);
  assert.equal(card.hiddenTabs().includes('own1'),true);
  assert.deepEqual(plain(card.prefs()),personal);
  assert.deepEqual([...storage],screen);
});

test('unsupported special tiles block copy and snapshot writes while known references remain intact',async ()=>{
  const {card,messages,publish} = await editorSetup();
  const notices = [];
  card.toast = message=>notices.push(message);
  const unknown = {type:'future',options:{secret:'private'}};
  card.gotPrefs('user',{own:{own1:{icon:'spark',tiles:{special:{[tile]:unknown},order:['tile:'+tile]}}}});
  await card.sharedDashboardAction('shared-edit');
  await card.sharedDashboardAction('shared-area','customTabs');
  card.ownSave(({own})=>{ own.own2 = {name:'Keep this draft'}; });
  await card.sharedDashboardAction('shared-import');
  assert.equal(card.tabLabel('own2'),'Keep this draft');
  assert.equal(notices.length,1);
  assert.deepEqual(plain(card.ownTabs(true).own1.tiles.special[tile]),unknown);
  const future = snapshot(alpha);
  future.sections.customTabs.own1.tiles.special[tile] = unknown;
  publish(future);
  assert.equal(card.sharedDashboardState().status,'invalid');
  assert.equal(card.activeSharedDraft().status,'conflict');
  await card.sharedDashboardAction('shared-save');
  assert.equal(messages.length,0);
  assert.deepEqual(future.sections.customTabs.own1.tiles.special[tile],unknown);
});

test('shared tab render uses only readable states and does not mutate missing, unavailable or hidden tile references',async ()=>{
  const {card,publish} = await editorSetup({admin:false});
  card.toast = () => {};
  card.ui.page = 'own1';
  const markup = {};
  card.setHTML = (selector,html)=>{ markup[selector] = html; };
  card._hass.states = {
    'sensor.visible':{entity_id:'sensor.visible',state:'unavailable',attributes:{friendly_name:'Visible sensor'}},
    'sensor.secret':{entity_id:'sensor.secret',state:'PRIVATE_STATE',attributes:{friendly_name:'Hidden sensor'}},
  };
  const shared = snapshot(alpha);
  shared.sections.entities['sensor.secret'] = {hidden:true};
  const tab = shared.sections.customTabs.own1;
  tab.tiles.add = ['sensor.visible','sensor.secret','sensor.missing'];
  tab.presentation = {'sensor.visible':{name:'Shared name',chips:[{e:'sensor.secret'},{e:'sensor.missing'}]}};
  publish(shared);
  card.renderOwnTab('own1');
  assert.match(markup['#own1-body'],/Shared name/);
  assert.doesNotMatch(markup['#own1-body'],/PRIVATE_STATE|sensor\.secret|sensor\.missing|tile-chips|data-act="tab-add"/);
  assert.deepEqual(plain(card.tabCustom('own1').add),tab.tiles.add);
  assert.deepEqual(plain(card.tabCustom('own1').special),tab.tiles.special);
  assert.equal(card.canEditOwnTabs(),false);
  tab.presentation['sensor.visible'].chips[0].token = 'invalid';
  publish(shared);
  assert.equal(card.sharedDashboardState().status,'invalid');
});

test('shared media tiles require the installed media type and reject private options on every client',async ()=>{
  const {card,readings,run} = setup();
  const reading = card.startSharedDashboardPrefs();
  readings[0].finish();
  await reading;
  const shared = snapshot(alpha), special = shared.sections.customTabs.own1.tiles.special;
  special[tile] = {type:'media',options:{entity:'media_player.test'}};
  const supported = run("Boolean(specialTileType('media'))");
  readings[0].receive({value:shared});
  assert.equal(card.sharedDashboardState().status,supported ? 'ready' : 'invalid');
  if (supported) assert.deepEqual(plain(card.tabCustom('own1').special[tile]),special[tile]);
  special[tile].options.favorites = ['private'];
  readings[0].receive({value:shared});
  assert.equal(card.sharedDashboardState().status,'invalid');

});

const sharedBackupFile = text=>({value:'backup.json',files:[{size:new TextEncoder().encode(text).length,text:async()=>text}]});
const sharedBackup = (sections = {home:{rooms:['office']}},dashboard = beta) =>
  JSON.stringify({kind:'aura-domu-shared-dashboard',v:1,dashboard,sections});

test('export, cross-dashboard restore and activation are separate from personal preferences',async ()=>{
  const {card,messages,storage,publish} = await editorSetup();
  card.toast = () => {};
  card.gotPrefs('user',{ui:{home_rooms:['personal'],persons_address:true},entities:{'light.desk':{readonly:true}}});
  storage.set('aura-domu:kiosk','on');
  const personal = card.backupText(), screen = [...storage];
  const saved = snapshot(alpha);
  const own = saved.sections.customTabs.own1;
  const parcel = 't' + '2'.repeat(32);
  own.hero = '/local/board.webp';
  own.hero_dark = 'asis';
  own.hero_text_mode = 'custom';
  own.hero_text = 'Next departures';
  own.hidden = false;
  own.pos = 0;
  own.tiles.add = ['light.desk'];
  own.tiles.sep = [{id:'s1',name:'Transit'}];
  own.tiles.special[parcel] = {type:'parcels',options:{entities:['sensor.parcels']}};
  own.tiles.order = ['sep:s1','tile:'+tile,'tile:'+parcel,'ent:light.desk'];
  own.tiles.hide = ['tile:'+parcel];
  own.presentation = {'light.desk':{name:'Desk lamp',chips:[{e:'sensor.delay',warn:true,zero:true}]}};
  const restoredSections = {...saved.sections,home:{...saved.sections.home,rooms:['office']}};
  publish(saved);
  const exported = card.sharedDashboardBackupText();
  assert.deepEqual(JSON.parse(exported),JSON.parse(sharedBackup(saved.sections,alpha)));
  assert.doesNotMatch(exported,/revision|enabled|readonly|persons_address|kiosk/);
  await card.sharedDashboardAction('shared-edit');
  await card.readSharedDashboardFile(sharedBackupFile(sharedBackup(restoredSections)));
  assert.match(card.renderSharedDashboardSettings(),new RegExp(`Źródło: ${beta.replace('.','\\.')}`));
  assert.match(card.renderSharedDashboardSettings(),new RegExp(`Cel: ${alpha}`));
  assert.match(card.renderSharedDashboardSettings(),/Wczytaj do szkicu/);
  await card.sharedDashboardAction('shared-save');
  await card.sharedDashboardAction('shared-restore-confirm',beta);
  assert.equal(card.activeSharedDraft().restore.source,beta);
  assert.equal(card.canEditOwnTabs(),false);
  assert.equal(card.ownSave(({own})=>{ delete own.own1; }),false);
  assert.equal(messages.length,0);
  await card.sharedDashboardAction('shared-restore-confirm',alpha);
  assert.deepEqual(plain(card.homeRoomPrefs()),['office']);
  assert.equal(card.activeSharedDraft().enabled,false);
  await card.sharedDashboardAction('shared-enabled');
  assert.equal(card.activeSharedDraft().enabled,false);
  await card.sharedDashboardAction('shared-save');
  const [restored] = messages.filter(m=>m.type === 'frontend/set_system_data');
  assert.equal(restored.key,key(alpha));
  assert.equal(restored.value.enabled,false);
  assert.notEqual(restored.value.revision,saved.revision);
  assert.deepEqual(restored.value.sections,restoredSections);
  assert.deepEqual(plain(card.homeRoomPrefs()),['personal']);
  for (const expected of [true,false]) {
    await card.sharedDashboardAction('shared-edit');
    await card.sharedDashboardAction('shared-enabled');
    await card.sharedDashboardAction('shared-save');
    assert.equal(card.sharedDashboardState().snapshot.enabled,expected);
    assert.deepEqual(plain(card.homeRoomPrefs()),[expected ? 'office' : 'personal']);
    assert.equal(card.backupText(),personal);
    assert.deepEqual([...storage],screen);
  }
});

test('unsupported or damaged shared files leave the draft and saved snapshot intact',async ()=>{
  const {card,messages} = await editorSetup();
  const notes = [];
  card.toast = text=>notes.push(text);
  await card.sharedDashboardAction('shared-edit');
  const draft = card.activeSharedDraft();
  const original = JSON.stringify(draft.sections);
  for (const text of [
    '{', '[]', '{}', card.backupText(),
    sharedBackup().replace('"v":1','"v":0'), sharedBackup().replace('"v":1','"v":2'),
    sharedBackup().replace('"v":1','"v":"1"'), sharedBackup().replace('"v":1,',''),
    sharedBackup().replace('"v":1','"v":1,"enabled":true'),
    sharedBackup().replace('"v":1','"v":1,"revision":"old"'),
    sharedBackup({},'../other'), sharedBackup({},''),
    sharedBackup({entities:{'light.desk':{pin:'1234'}}}),
    sharedBackup({entities:{'light.desk':{name:'Desk',readonly:false}}}),
    sharedBackup({security:{tiles:{actions:{'button.lock':{name:'Unlock'}}}}}),
    sharedBackup({screen:{kiosk:'on'}}),
    sharedBackup({home:{rooms:['office'],future:true}}),
    sharedBackup().replace('"rooms":["office"]','"rooms":'+'['.repeat(12000)+'null'+']'.repeat(12000)),
    sharedBackup({customTabs:{own1:{name:'Invalid persistence',presentation:{'light.desk':{name:'Unassigned'}}}}}),
    sharedBackup({customTabs:{own1:{name:'Credentials',auth_token:'example'}}}),
    sharedBackup({customTabs:{own1:{tiles:{special:{[tile]:{type:'future',options:{}}}}}}}),
    sharedBackup().replace('"sections":','"__proto__":{},"sections":'),
    ' '.repeat(512001),
  ]) {
    await card.readSharedDashboardFile(sharedBackupFile(text));
    assert.equal(draft.restore,null);
    assert.equal(JSON.stringify(draft.sections),original);
    assert.equal(card.sharedDashboardState().status,'empty');
  }
  assert.equal(messages.length,0);
  assert.equal(notes.at(-1),'Kopia ustawień jest za duża.');
});

test('preview cancellation, a rejected file, and a competing revision cannot write shared data',async ()=>{
  const {card,messages,publish} = await editorSetup();
  card.toast = () => {};
  await card.sharedDashboardAction('shared-edit');
  await card.readSharedDashboardFile(sharedBackupFile(sharedBackup()));
  await card.sharedDashboardAction('shared-restore-cancel');
  assert.equal(card.activeSharedDraft().restore,null);
  await card.readSharedDashboardFile(sharedBackupFile(sharedBackup()));
  await card.readSharedDashboardFile(sharedBackupFile('{bad'));
  assert.equal(card.activeSharedDraft().restore,null,'A bad replacement file discards the old preview');
  await card.readSharedDashboardFile(sharedBackupFile(sharedBackup()));
  publish({v:1,dashboard:alpha,enabled:true,revision:'other',sections:{home:{rooms:['other']}}});
  await card.sharedDashboardAction('shared-restore-confirm',alpha);
  await card.sharedDashboardAction('shared-save');
  assert.equal(card.activeSharedDraft().status,'conflict');
  assert.deepEqual(plain(card.sharedDashboardState().snapshot.sections),{home:{rooms:['other']}});
  assert.equal(messages.length,0);
});

test('a late file read cannot cross a discarded draft, account, connection, or dashboard',async ()=>{
  const {card,location,messages} = await editorSetup();
  const original = card._hass;
  for (const change of [
    ()=>card.finishSharedDashboardDraft(),
    ()=>{ card._hass = {...original,user:{id:'another',is_admin:true}}; },
    ()=>{ card._hass = {...original,connection:{...original.connection}}; },
    ()=>{ card._hass = {...original,connected:false}; },
    ()=>{ card._hass = {...original,user:{...original.user,is_admin:false}}; },
    ()=>{ location.pathname = '/'+beta+'/home'; },
  ]) {
    card.openSharedDashboardDraft();
    let done;
    const pending = card.readSharedDashboardFile({value:'backup',files:[{size:50,text:()=>new Promise(resolve=>{done=resolve;})}]});
    change();
    done(sharedBackup());
    await pending;
    assert.equal(card.activeSharedDraft(),undefined);
    assert.equal(card.sharedDashboardBackupText(),null);
    card.finishSharedDashboardDraft();
    card._hass = original;
    location.pathname = '/'+alpha+'/home';
  }
  assert.equal(messages.length,0);
});

test('reader accounts and an unsupported system store expose no shared backup controls',async ()=>{
  const {card,messages,publish} = await editorSetup({admin:false});
  publish({v:1,dashboard:alpha,enabled:true,revision:'current',sections:{home:{rooms:['existing']}}});
  assert.equal(card.sharedDashboardBackupText(),null);
  assert.doesNotMatch(card.renderSharedDashboardSettings(),/shared-backup-(file|download)/);
  await card.readSharedDashboardFile(sharedBackupFile(sharedBackup()));
  await card.sharedDashboardAction('shared-save');
  assert.equal(messages.length,0);
  card._hass.user.is_admin = true;
  card.receiveSharedDashboard(card.sharedDashboardRead,{status:'unavailable'});
  assert.equal(card.sharedDashboardBackupText(),null);
  assert.doesNotMatch(card.renderSharedDashboardSettings(),/shared-backup-(file|download)/);
});

test('a disconnect after sending a restored snapshot stops verification without replaying the write',async ()=>{
  const {card,messages} = await editorSetup();
  card.toast = () => {};
  await card.sharedDashboardAction('shared-edit');
  await card.readSharedDashboardFile(sharedBackupFile(sharedBackup(snapshot(beta).sections)));
  await card.sharedDashboardAction('shared-restore-confirm',alpha);
  let sent, acknowledge;
  const writeSent = new Promise(resolve=>{ sent = resolve; });
  card._hass.callWS = async msg=>{
    messages.push(plain(msg));
    if (msg.type === 'frontend/get_system_data') return {value:null};
    return new Promise(resolve=>{ acknowledge = resolve; sent(); });
  };
  const save = card.sharedDashboardAction('shared-save');
  await writeSent;
  card.hass = {...card._hass,connected:false};
  acknowledge({});
  await save;
  assert.equal(card.activeSharedDraft(),undefined);
  assert.deepEqual(messages.map(x=>x.type),['frontend/get_system_data','frontend/set_system_data']);
  assert.equal(messages[1].value.enabled,false);
  assert.deepEqual(messages[1].value.sections,snapshot(beta).sections);
});

test('virtual devices on a shared custom tab: accepted, shown, hidden with the tab layout, gone when deleted (#419)',async ()=>{
  const {card,readings} = setup();
  const reading = card.startSharedDashboardPrefs();
  readings[0].finish();
  await reading;
  const hex = 'a'.repeat(32), id = 'virtual.' + hex, markup = {};
  card.applyLang();
  card.renderPageScene = () => {};
  card.setHTML = (target,html)=>{ markup[target] = html; };
  card.$ = () => null;
  card.toast = () => {};
  card.virtualStorageKey = card.virtualDashboardKey();
  const devices = list => card.receiveVirtualDevices({v:1,devices:list});
  devices({['virtual:' + hex]:{name:'Pool box',room:'office',icon:'water',status:'',rows:[{entity:'sensor.ph',label:'pH'}]}});
  const show = tiles => {
    const shared = snapshot(alpha);
    shared.sections.customTabs.own1.tiles = tiles;
    readings[0].receive({value:shared});
    assert.equal(card.sharedDashboardState().status,'ready');
    card.renderOwnTab('own1');
    return markup['#own1-body'];
  };
  assert.match(show({add:[id]}),/Pool box/);
  assert.match(show({add:[id],sep:[{id:'s1',name:'Water'}],order:['sep:s1','ent:' + id]}),/Water[\s\S]*Pool box/);
  assert.doesNotMatch(show({add:[id],hide:['ent:' + id]}),/Pool box/);
  assert.doesNotMatch(show({add:[id]}),/tile-edit-bar|virtual-edit/,'a regular user cannot edit it');
  card.canEditOwnTabs = () => true;
  show({add:[id],hide:['ent:' + id]});
  card.tabEdit = 'own1'; // a new snapshot closes Customise, so it is opened after it
  card.renderOwnTab('own1');
  assert.match(markup['#own1-body'],/Pool box/,'the administrator can bring it back');
  card.tabEdit = null;
  devices({});
  assert.doesNotMatch(show({add:[id]}),/Pool box|virtual\./);
});
