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

const sharedBackupFile = text=>({value:'backup.json',files:[{size:new TextEncoder().encode(text).length,text:async()=>text}]});
const sharedBackup = (sections = {home:{rooms:['office']}},dashboard = beta) =>
  JSON.stringify({kind:'aura-domu-shared-dashboard',v:1,dashboard,sections});

test('export, cross-dashboard restore and activation are separate from personal preferences',async ()=>{
  const {card,messages,storage,publish} = await editorSetup();
  card.toast = () => {};
  card.gotPrefs('user',{ui:{home_rooms:['personal'],persons_address:true},entities:{'light.desk':{readonly:true}}});
  storage.set('aura-domu:kiosk','on');
  const personal = card.backupText(), screen = [...storage];
  const saved = {v:1,dashboard:alpha,enabled:true,revision:'initial',sections:{home:{rooms:['old']}}};
  publish(saved);
  const exported = card.sharedDashboardBackupText();
  assert.deepEqual(JSON.parse(exported),JSON.parse(sharedBackup(saved.sections,alpha)));
  assert.doesNotMatch(exported,/revision|enabled|readonly|persons_address|kiosk/);
  await card.sharedDashboardAction('shared-edit');
  await card.readSharedDashboardFile(sharedBackupFile(sharedBackup()));
  assert.match(card.renderSharedDashboardSettings(),new RegExp(`Źródło: ${beta.replace('.','\\.')}`));
  assert.match(card.renderSharedDashboardSettings(),new RegExp(`Cel: ${alpha}`));
  assert.match(card.renderSharedDashboardSettings(),/Wczytaj do szkicu/);
  await card.sharedDashboardAction('shared-save');
  await card.sharedDashboardAction('shared-restore-confirm',beta);
  assert.equal(card.activeSharedDraft().restore.source,beta);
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
  assert.deepEqual(restored.value.sections,{home:{rooms:['office']}});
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
    sharedBackup({customTabs:{own1:{name:'Known to a future editor'}}}),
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
