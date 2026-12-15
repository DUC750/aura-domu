import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const first = 'virtual:' + '1'.repeat(32), second = 'virtual:' + '2'.repeat(32);
const dashboard = 'aura-domu.virtual-devices:aura-domu';
const plain = x => JSON.parse(JSON.stringify(x));
const definition = (changes = {}) => ({name:'Pool <check>',room:'garden',icon:'water',status:'',rows:[
  {entity:'sensor.ph',label:'pH & level'},
  {entity:'sensor.pressure',label:''},
],...changes});

function server() {
  const values = new Map(), personal = new Map(), listeners = new Map(), writes = [];
  let beforeRead, afterWrite, fail = false, unsupported = false;
  return {
    values,personal,writes,
    fail: () => { fail = true; },
    unsupported: () => { unsupported = true; },
    beforeRead: fn => { beforeRead = fn; },
    afterWrite: fn => { afterWrite = fn; },
    push(key,value) {
      values.set(key,structuredClone(value));
      for (const receive of listeners.get(key) || []) receive({value:structuredClone(value)});
    },
    client(id,admin) {
      return {
        user:{id,is_admin:admin},
        connection:{subscribeMessage:async (receive,{type,key})=>{
          if (type === 'frontend/subscribe_user_data') return ()=>{};
          if (unsupported && key.startsWith('aura-domu.virtual-devices:')) throw new Error('unknown_command');
          if (!listeners.has(key)) listeners.set(key,new Set());
          listeners.get(key).add(receive);
          receive({value:structuredClone(values.get(key))});
          return ()=>listeners.get(key).delete(receive);
        }},
        callWS:async ({type,key,value})=>{
          if (type === 'frontend/get_system_data') {
            if (beforeRead) { const fn = beforeRead; beforeRead = null; fn(); }
            return {value:structuredClone(values.get(key))};
          }
          if (type === 'frontend/set_system_data') {
            if (!admin || fail) throw new Error('rejected');
            writes.push({key,value:structuredClone(value)});
            this.push(key,value);
            if (afterWrite) { const fn = afterWrite; afterWrite = null; fn(); }
          }
          if (type === 'frontend/get_user_data') return {value:personal.get(id)};
          if (type === 'frontend/set_user_data') personal.set(id,structuredClone(value));
          return {};
        },
      };
    },
  };
}

function setup(api,{id = 'admin',admin = true,path = '/aura-domu/dom',config = {}} = {}) {
  const {AuraDomu,location,run} = loadCard(), card = new AuraDomu();
  const html = {};
  location.pathname = path;
  run('globalThis.crypto = {getRandomValues: arr => arr.fill(3)}; globalThis.CSS = {escape: s => s}');
  Object.defineProperty(card,'isConnected',{value:true});
  card.config = config;
  card._hass = {...makeHass({language:'en',areas:[{id:'house',name:'House'},{id:'garden',name:'Garden'}],entities:[
    {id:'light.lamp',name:'Lamp',area:'house',state:'on'},
    {id:'sensor.ph',name:'Acidity',noRegistry:true,state:'7.25',attrs:{unit_of_measurement:'pH'}},
    {id:'sensor.pressure',name:'Pressure',noRegistry:true,state:'unavailable',attrs:{unit_of_measurement:'bar'}},
  ]}),...api.client(id,admin)};
  const dlg = {open:false,showModal(){ this.open = true; },close(){ this.open = false; }};
  card.$ = sel => sel === '.aura-dialog' ? dlg : null;
  card.setHTML = (key,value) => { html[key] = value; };
  card.queue = card.toast = card.loadEnergyPrefs = () => {};
  card.applyLang();
  card.startPrefs();
  return {card,html,dlg,location};
}

function roomHTML(card,html,id) {
  card.ui.area = id;
  card.renderRoom(card.getModel().rooms);
  return html['#room-body'];
}

test('the shared key preserves dashboard identity and never overwrites existing preferences', async () => {
  const api = server();
  api.values.set('aura-domu.aura-domu',{v:1,rooms:{house:{hidden:true}}});
  const a = setup(api);
  const b = setup(api,{path:'/aura-domu/rooms'});
  const c = setup(api,{path:'/aura.-domu/home'});
  assert.equal(a.card.prefsKey(),c.card.prefsKey(),'legacy keys can collide');
  assert.equal(a.card.virtualStorageKey,b.card.virtualStorageKey);
  assert.notEqual(a.card.virtualStorageKey,c.card.virtualStorageKey);
  assert.equal(api.values.has(dashboard),false);
  a.card.openVirtualEditor('', 'garden');
  a.card.editing.draft = definition();
  await a.card.virtualEditorAction('ed-virtual-save');
  assert.equal(api.writes.length,1);
  assert.equal(api.writes[0].key,dashboard);
  assert.deepEqual(api.values.get('aura-domu.aura-domu'),{v:1,rooms:{house:{hidden:true}}});
  assert.equal(Object.keys(b.card.virtualDefinitions).length,1);
  assert.deepEqual(plain(c.card.virtualDefinitions),{});
  c.location.pathname = '/aura-domu/dom';
  c.card.startPrefs();
  assert.equal(Object.keys(c.card.virtualDefinitions).length,1);
});

test('a draft opened on one dashboard cannot be saved from another dashboard', async () => {
  const api = server(), {card,location} = setup(api);
  card.openVirtualEditor('', 'garden');
  card.editing.draft = definition();
  location.pathname = '/other-dashboard/dom';
  card.startPrefs();
  assert.equal(card.canManageVirtual(),true);
  await card.virtualEditorAction('ed-virtual-save');
  assert.equal(api.writes.length,0);
  assert.equal(card.editing.draft.name,'Pool <check>');
  location.pathname = '/aura-domu/dom';
  card.startPrefs();
  await card.virtualEditorAction('ed-virtual-save');
  assert.equal(api.writes.length,1);
  assert.equal(api.writes[0].key,dashboard);
});

test('shared devices use the room renderer, while each account controls its own visibility', async () => {
  const api = server();
  api.values.set(dashboard,{v:1,devices:{[first]:definition({room:'house',status:'light.lamp'}),[second]:definition()}});
  const admin = setup(api);
  const viewer = setup(api,{id:'viewer',admin:false});
  assert.match(roomHTML(viewer.card,viewer.html,'garden'),/Pool &lt;check&gt;.*pH &amp; level.*7\.3 pH/s);
  assert.match(viewer.html['#room-body'],/No reading/);
  const house = roomHTML(viewer.card,viewer.html,'house');
  assert.match(house,/Lamp/);
  assert.match(house,/data-act="details" data-id="light.lamp"/);
  assert.doesNotMatch(house,/data-id="virtual:/);
  assert.doesNotMatch(viewer.card.virtualSettings(),/virtual-edit|virtual-new/);
  viewer.card.openVirtualEditor(first);
  assert.equal(viewer.card.editing,undefined);
  await viewer.card.virtualEditorAction('ed-virtual-save');
  assert.equal(api.writes.length,0);

  viewer.card.editTabTile('room:garden','hide',second);
  await viewer.card.savePrefs();
  assert.doesNotMatch(roomHTML(viewer.card,viewer.html,'garden'),/Pool/);
  viewer.card.editMode = true;
  assert.match(roomHTML(viewer.card,viewer.html,'garden'),/tab-tile-show.*virtual:/);
  assert.match(roomHTML(admin.card,admin.html,'garden'),/Pool/);
  assert.deepEqual(api.personal.get('viewer').ui.tab_tiles['room:garden'].hide,[second]);
  assert.equal(api.writes.length,0);
  assert.doesNotMatch(JSON.stringify(plain(admin.card.effective())),/virtual:|Pool/);
});

test('Room Customise can reset a layout whose only change is a hidden virtual device', async () => {
  const api = server(), garden = 'room:garden', house = 'room:house';
  const shared = {v:1,devices:{[first]:definition()}};
  const adminPrefs = {v:1,ui:{tab_tiles:{[garden]:{hide:[first]}}}};
  const viewerPrefs = {v:1,entities:{'light.lamp':{name:'My lamp'}},rooms:{garden:{temperature:'sensor.ph'}},ui:{tab_tiles:{
    [garden]:{hide:[first]},[house]:{add:['sensor.ph']},
  }}};
  api.values.set(dashboard,shared);
  api.personal.set('admin',adminPrefs);
  api.personal.set('viewer',viewerPrefs);
  const {card,html} = setup(api,{id:'viewer',admin:false});
  card.gotPrefs('user',viewerPrefs);
  card.ui.page = 'room';
  card.editMode = true;

  const hidden = roomHTML(card,html,'garden');
  assert.match(hidden,/data-act="tab-tile-show" data-tab="room:garden"/);
  assert.match(hidden,/data-act="tab-reset" data-val="room:garden"/);
  assert.doesNotMatch(hidden,/data-act="virtual-(new|edit)"/);
  assert.doesNotMatch(hidden,/pH &amp; level/);

  const btn = {dataset:{act:'tab-reset',val:garden},closest:sel=>sel === 'button' ? btn : null};
  card.$ = sel=>sel === '#room-body' ? {contains:el=>el === btn} : null;
  card.click({target:btn,preventDefault(){},stopPropagation(){}});
  await card.savePrefs();

  const restored = roomHTML(card,html,'garden');
  assert.match(restored,/Pool &lt;check&gt;.*pH &amp; level/s);
  assert.doesNotMatch(restored,/data-act="(?:tab-reset|tab-tile-show|virtual-new|virtual-edit)"/);
  const saved = api.personal.get('viewer');
  assert.equal(saved.ui.tab_tiles[garden],undefined);
  assert.deepEqual(saved.ui.tab_tiles[house],viewerPrefs.ui.tab_tiles[house]);
  assert.deepEqual(saved.entities,viewerPrefs.entities);
  assert.deepEqual(saved.rooms,viewerPrefs.rooms);
  assert.deepEqual(api.personal.get('admin'),adminPrefs);
  assert.deepEqual(api.values.get(dashboard),shared);
  assert.deepEqual(api.writes,[]);
});

test('an unsupported or disconnected dashboard never falls back to private definitions', () => {
  const api = server();
  api.unsupported();
  const {card} = setup(api);
  card.gotPrefs('user',{virtual_devices:{[first]:definition()}});
  assert.match(card.virtualSettings(),/shared storage in Home Assistant 2025\.12/);
  assert.doesNotMatch(card.virtualSettings(),/virtual-new|virtual-edit/);
  assert.equal(card.canManageVirtual(),false);
  assert.equal(card.getModel().rooms.find(r=>r.id === 'garden'),undefined);

  const manual = setup(server(),{config:{rooms:[{id:'house',name:'Manual',lights:['light.lamp']}]}});
  manual.card.receiveVirtualDevices({v:1,devices:{[first]:definition({room:'house'})}});
  assert.equal(manual.card.virtualSettings(),'');
  assert.doesNotMatch(roomHTML(manual.card,manual.html,'house'),/Pool/);
});

test('editing changes room and row order without changing a virtual ID or unrelated definitions', async () => {
  const api = server();
  api.values.set(dashboard,{v:1,extra:{retained:true},devices:{[first]:definition(),[second]:definition({name:'Other'})}});
  const {card,html} = setup(api);
  card.openVirtualEditor(first);
  card.editing.draft.name = 'Moved';
  card.virtualPickOptions('room').apply('house');
  await card.virtualEditorAction('ed-virtual-down','0');
  await card.virtualEditorAction('ed-virtual-save');
  assert.equal(api.values.get(dashboard).extra.retained,true);
  const saved = api.values.get(dashboard).devices;
  assert.deepEqual(saved[first],definition({name:'Moved',room:'house',rows:[...definition().rows].reverse()}));
  assert.equal(saved[second].name,'Other');
  assert.match(roomHTML(card,html,'house'),/Moved/);
  card.openVirtualEditor(first);
  await card.virtualEditorAction('ed-virtual-delete');
  assert.ok(api.values.get(dashboard).devices[first]);
  await card.virtualEditorAction('ed-virtual-delete');
  assert.deepEqual(Object.keys(api.values.get(dashboard).devices),[second]);
});

test('both preflight and verification conflicts retain the draft and never silently retry', async () => {
  const api = server();
  const {card,dlg} = setup(api);
  api.push(dashboard,{v:1,devices:{[first]:definition()}});
  card.openVirtualEditor(first);
  card.editing.draft.name = 'Mine';
  api.push(dashboard,{v:1,devices:{[first]:definition({name:'Their edit'})}});
  await card.virtualEditorAction('ed-virtual-save');
  assert.equal(api.writes.length,0);
  assert.equal(dlg.open,true);
  assert.equal(card.editing.draft.name,'Mine');
  assert.equal(card.editing.conflict.current.name,'Their edit');

  await card.virtualEditorAction('ed-virtual-rebase');
  api.afterWrite(()=>api.push(dashboard,{v:1,devices:{[first]:definition({name:'Racing edit'})}}));
  await card.virtualEditorAction('ed-virtual-save');
  assert.equal(api.writes.length,1);
  assert.equal(dlg.open,true);
  assert.equal(card.editing.draft.name,'Mine');
  assert.equal(card.editing.conflict.current.name,'Racing edit');
  assert.equal(api.values.get(dashboard).devices[first].name,'Racing edit');
});

test('offline and rejected saves retain the draft; deleted rooms remain editable', async () => {
  const api = server(), {card,dlg} = setup(api);
  api.push(dashboard,{v:1,devices:{[first]:definition({room:'missing'})}});
  assert.match(card.virtualSettings(),/This room no longer exists/);
  assert.equal(card.getModel().rooms.some(r=>r.id === 'missing'),false);
  card.openVirtualEditor(first);
  card.editing.draft.room = 'garden';
  card._hass.connected = false;
  await card.virtualEditorAction('ed-virtual-save');
  assert.equal(api.writes.length,0);
  assert.equal(card.editing.draft.room,'garden');
  card._hass.connected = true;
  api.fail();
  await card.virtualEditorAction('ed-virtual-save');
  assert.equal(dlg.open,true);
  assert.equal(card.editing.draft.room,'garden');
  assert.equal(api.values.get(dashboard).devices[first].room,'missing');
});

test('shared backup restore validates the entire backup and is separate from the personal backup', async () => {
  const api = server(), {card} = setup(api);
  api.push(dashboard,{v:1,devices:{[first]:definition()}});
  assert.doesNotMatch(card.backupText(),/Pool/);
  card.openEditor({type:'virtual-backup',scope:card.virtualEditorScope(),base:card.virtualRecords,text:JSON.stringify({v:1,devices:{
    [second]:definition({rows:[{entity:'sensor.ph'},{entity:'sensor.ph'}]}),
  }})});
  await card.virtualEditorAction('ed-virtual-restore');
  assert.equal(api.writes.length,0);
  card.editing.text = JSON.stringify({v:1,devices:{[second]:definition({room:'house'})}});
  await card.virtualEditorAction('ed-virtual-restore');
  assert.equal(api.writes.length,0);
  await card.virtualEditorAction('ed-virtual-restore');
  assert.deepEqual(Object.keys(api.values.get(dashboard).devices),[second]);
});

function roomAction(card,act,val) {
  card.ui = {page:'room',area:'house'};
  card.editMode = true;
  const btn = {dataset:{act,val,tab:'room:house'},closest:sel=>sel === 'button' || (sel === '.tile-edit-item' && act === 'virtual-edit') ? btn : null};
  const get = card.$;
  card.$ = sel=>sel === '#room-body' ? {contains:el=>el === btn} : get(sel);
  try { card.click({target:btn,preventDefault(){},stopPropagation(){}}); }
  finally { card.$ = get; }
}

test('Room Customise opens creation for the current room and saves a shared device', async () => {
  const api = server(), {card} = setup(api);
  roomAction(card,'virtual-new','house');
  assert.equal(card.editing?.draft.room,'house');
  card.editing.draft = definition({room:'house'});
  await card.virtualEditorAction('ed-virtual-save');
  assert.equal(Object.values(card.virtualDefinitions)[0].room,'house');
  assert.equal(api.writes.length,1);
});

test('Room Customise allows editing a virtual device inside the tile', async () => {
  const api = server();
  api.values.set(dashboard,{v:1,devices:{[first]:definition({room:'house'})}});
  const {card,html} = setup(api);
  card.editMode = true;
  assert.match(roomHTML(card,html,'house'),/data-act="virtual-edit"/);
  roomAction(card,'virtual-edit',first);
  assert.equal(card.editing?.id,first);
  card.editing.draft.name = 'Updated';
  await card.virtualEditorAction('ed-virtual-save');
  assert.equal(card.virtualDefinitions[first].name,'Updated');
});

test('Room Customise lets viewers restore hidden tiles without managing shared devices', () => {
  const api = server();
  api.values.set(dashboard,{v:1,devices:{[first]:definition({room:'house'})}});
  const {card,html} = setup(api,{id:'viewer',admin:false});
  roomAction(card,'virtual-new','house');
  roomAction(card,'virtual-edit',first);
  assert.equal(card.editing,undefined);
  card.editTabTile('room:house','hide',first);
  assert.match(roomHTML(card,html,'house'),/data-act="tab-tile-show"/);
  roomAction(card,'tab-tile-show',first);
  const body = roomHTML(card,html,'house');
  assert.doesNotMatch(body,/tab-tile-show|virtual-new|virtual-edit/);
  assert.match(body,/Pool &lt;check&gt;.*pH &amp; level/s);
  assert.equal(api.writes.length,0);
});
