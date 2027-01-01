// #494: a cover group shows its blinds in the window, and a group without "Show as" is recognised by its members
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const blind = (id,name,extra = {},state = 'open') => ({id:`cover.${id}`,name,state,attrs:{device_class:'blind',current_position:50,supported_features:15,...extra}});
const group = (ids,extra = {},id = 'cover.group') => ({id,name:'Open plan',state:'open',attrs:{supported_features:15,entity_id:ids,...extra}});
const card = (entities,cfg = {}) => cardWith(makeHass({language:'en',areas:[{id:'kitchen',name:'Kitchen'},{id:'living',name:'Living room'}],entities}),cfg);
const members = (c,id = 'cover.group') => c.deviceParts(c.row(id)).members;

test('the window of a group lists its blinds with their own buttons, in the order of the group', () => {
  const c = card([blind('a','Left'),blind('b','Right <b>'),group(['cover.b','cover.a','cover.gone'],{device_class:'blind'})]);
  const html = members(c);
  assert.match(html,/In this group/);
  assert.ok(html.indexOf('data-id="cover.b"') < html.indexOf('data-id="cover.a"'));
  for (const id of ['cover.a','cover.b']) for (const cmd of ['open_cover','stop_cover','close_cover'])
    assert.match(html,new RegExp(`data-act="cover" data-cmd="${cmd}" data-id="${id}"`));
  assert.match(html,/aria-label="Right &lt;b&gt;"/);
  assert.doesNotMatch(html,/cover\.gone|<b>Right <b>/);
});

test('a single blind has no list; a view-only blind stays without buttons', () => {
  const c = card([blind('a','Left'),blind('b','Right'),group(['cover.a','cover.b'],{device_class:'blind'})]);
  assert.equal(members(c,'cover.a'),null);
  c.setPrefs(p=>{ p.entities['cover.b'] = {readonly:true}; });
  assert.match(members(c),/data-id="cover.a"/);
  assert.match(members(c),/<b>Right<\/b>/);
  assert.doesNotMatch(members(c),/data-id="cover.b"/);
});

test('blinds with the same name also show the room', () => {
  const c = card([{...blind('a','Blind'),area:'kitchen'},{...blind('b','Blind'),area:'living'},group(['cover.a','cover.b'])]);
  assert.match(members(c),/Blind · Kitchen/);
  assert.match(members(c),/Blind · Living room/);
});

test('a group without a class is a blind only when every member is one', () => {
  const gate = {id:'cover.gate',name:'Driveway',state:'closed',attrs:{device_class:'gate',supported_features:11}};
  const kind = (ids,extra) => { const c = card([blind('a','Left'),blind('b','Right'),gate,group(ids,extra)]); return c.coverKindOf(c.row('cover.group')); };
  assert.equal(kind(['cover.a','cover.b']),'shade');
  assert.equal(kind(['cover.a','cover.gate']),'other');
  assert.equal(kind(['cover.a','cover.gone']),'other');
  assert.equal(kind([]),'other');
  assert.equal(kind(['cover.a'],{device_class:'gate'}),'gate');
});

test('groups that contain each other do not hang', () => {
  const c = card([group(['cover.two']),group(['cover.group'],{},'cover.two')]);
  assert.equal(c.coverKindOf(c.row('cover.group')),'other');
});

test('a gate inside a group still needs the second tap', () => {
  const c = card([blind('a','Left'),{id:'cover.gate',name:'Driveway',state:'closed',attrs:{device_class:'gate',supported_features:11}},group(['cover.a','cover.gate'])]);
  assert.match(members(c),/data-act="gate-open" data-id="cover.gate"/);
});

/* making and changing a group with the helper form of Home Assistant */
const admin = (entities,{answers = {},entry = 'E1'} = {}) => {
  const hass = makeHass({language:'en',entities}), log = [];
  hass.user = {...hass.user,is_admin:true};
  hass.callApi = async (method,path,data) => {
    log.push(JSON.parse(JSON.stringify([method,path,data ?? null])));
    if (answers[path]) return answers[path](data);
    if (path === 'config/config_entries/flow') return {type:'menu',flow_id:'F',menu_options:['cover','light']};
    if (path === 'config/config_entries/flow/F') return data?.next_step_id ? {type:'form',flow_id:'F',step_id:'cover'} : {type:'create_entry',result:{entry_id:entry}};
    if (path === 'config/config_entries/options/flow') return {type:'form',flow_id:'O',data_schema:[{name:'entities'},{name:'hide_members',default:false,description:{suggested_value:true}}]};
    return {type:'create_entry'};
  };
  hass.callWS = async msg => {
    log.push(JSON.parse(JSON.stringify(['WS',msg.type,msg])));
    if (msg.type === 'config/entity_registry/list') return [{entity_id:'cover.other',config_entry_id:'E0'},{entity_id:'cover.kitchen_blinds',config_entry_id:'E1'}];
    if (msg.type === 'config/entity_registry/get') return {entity_id:msg.entity_id,config_entry_id:entry};
    return {};
  };
  const c = cardWith(hass,{}), tiles = [], said = [];
  c.cgWait = 0; c.editTabTile = (...a) => tiles.push(a); c.toast = t => said.push(t); c.renderEditor = () => {}; c.openEditor = ed => { c.editing = ed; }; c.queue = () => {};
  return {c,log,tiles,said};
};
const two = () => [blind('a','Left'),blind('b','Right')];

test('a new group goes through the helper form of Home Assistant and gets its tile', async () => {
  const {c,log,tiles,said} = admin(two());
  c.cgOpen(); c.editing.name = ' Kitchen blinds ';
  c.cgPick('picked','cover.b'); c.cgPick('picked','cover.a'); c.cgPick('tabs','home');
  await c.cgSave();
  assert.deepEqual(log.filter(x=>x[0] === 'POST'),[
    ['POST','config/config_entries/flow',{handler:'group',show_advanced_options:false}],
    ['POST','config/config_entries/flow/F',{next_step_id:'cover'}],
    ['POST','config/config_entries/flow/F',{name:'Kitchen blinds',entities:['cover.b','cover.a'],hide_members:false}]]);
  assert.deepEqual(tiles,[['covers','add','cover.kitchen_blinds'],['home','add','cover.kitchen_blinds']]);
  assert.match(said.at(-1),/Kitchen blinds/);
});

test('a name and two blinds are needed, nothing is sent before that', async () => {
  const {c,log} = admin(two());
  c.cgOpen(); await c.cgSave();
  assert.equal(c.editing.err,'Enter a name.');
  c.editing.name = 'X'; c.cgPick('picked','cover.a'); await c.cgSave();
  assert.equal(c.editing.err,'Choose at least 2 blinds.');
  assert.equal(log.filter(x=>x[0] === 'POST').length,0);
});

test('an error keeps the window open with the text and closes the unfinished form in Home Assistant', async () => {
  const {c,log,tiles} = admin(two(),{answers:{'config/config_entries/flow/F':d=>{ if (d?.next_step_id) return {type:'form',flow_id:'F'}; if (d) throw {body:{message:'boom'}}; }}});
  c.cgOpen(); c.editing.name = 'X'; c.cgPick('picked','cover.a'); c.cgPick('picked','cover.b');
  await c.cgSave();
  assert.match(c.editing.err,/boom/);
  assert.equal(c.editing.busy,false);
  assert.deepEqual(log.at(-1).slice(0,2),['DELETE','config/config_entries/flow/F']);
  assert.equal(tiles.length,0);
});

test('editing keeps "hide members", renames only when the name changed and leaves a YAML group alone', async () => {
  const all = [...two(),blind('c','Third'),group(['cover.a','cover.b'])];
  const one = admin(all);
  one.c.cgOpen('cover.group'); one.c.cgPick('picked','cover.c'); await one.c.cgSave();
  assert.deepEqual(one.log.filter(x=>x[0] === 'POST').at(-1),['POST','config/config_entries/options/flow/O',{entities:['cover.a','cover.b','cover.c'],hide_members:true}]);
  assert.ok(!one.log.some(x=>x[1] === 'config/entity_registry/update'));
  const two2 = admin(all);
  two2.c.cgOpen('cover.group'); two2.c.editing.name = 'Downstairs'; await two2.c.cgSave();
  assert.equal(two2.log.at(-1)[2].name,'Downstairs');
  const yaml = admin(all,{entry:null});
  yaml.c.cgOpen('cover.group'); await yaml.c.cgSave();
  assert.match(yaml.c.editing.err,/only in Home Assistant/);
  assert.equal(yaml.log.filter(x=>x[0] === 'POST').length,0);
});

test('only an administrator can make groups', () => {
  const {c} = admin(two());
  assert.match(c.cgSettings(),/data-act="cg-new"/);
  c._hass.user = {...c._hass.user,is_admin:false};
  assert.equal(c.cgSettings(),'');
  c.editing = null; c.cgOpen();
  assert.equal(c.editing,null);
});

// #502, #503: commands for a group look at the covers inside it
const wired = entities => {
  const c = card(entities), calls = [];
  c._hass.callService = async (...a) => { calls.push(JSON.parse(JSON.stringify(a.slice(1,3)))); };
  c.queue = () => {}; c.toast = () => {}; c.openEditor = () => {}; c.$ = () => null;
  return {c, calls};
};

test('#503: closing a group leaves the light gaps of a blind inside it, also in a group of groups', async () => {
  const {c, calls} = wired([blind('a','Left'),blind('b','Right'),group(['cover.a','cover.b'],{},'cover.inner'),group(['cover.inner'])]);
  c.setPrefs(p=>{ p.entities['cover.a'] = {closed_at:19}; }); clearTimeout(c.prefsTimer);
  const want = [['close_cover',{entity_id:['cover.b']}],['set_cover_position',{entity_id:'cover.a',position:19}]];
  await c.call('cover.group:close_cover','cover','close_cover',{entity_id:'cover.group'},'');
  assert.deepEqual(calls,want);
  calls.length = 0;
  await c.call('covers','cover','close_cover',{entity_id:['cover.group','cover.a','cover.b']},'');
  assert.deepEqual(calls,want,'a blind shown next to its group gets one command');
  calls.length = 0;
  await c.call('cover.group:open_cover','cover','open_cover',{entity_id:'cover.group'},'');
  assert.deepEqual(calls,[['open_cover',{entity_id:'cover.group'}]]);
});

test('#503: a group without light gaps stays one command', async () => {
  const {c, calls} = wired([blind('a','Left'),blind('b','Right'),group(['cover.a','cover.b'])]);
  await c.call('cover.group:close_cover','cover','close_cover',{entity_id:'cover.group'},'');
  assert.deepEqual(calls,[['close_cover',{entity_id:'cover.group'}]]);
});

test('#502: a group with a gate asks for the sensors of the gate; a button for all moves only the rest', async () => {
  const gate = {id:'cover.gate',name:'Driveway',state:'open',attrs:{device_class:'gate',supported_features:15}};
  const person = state => ({id:'binary_sensor.person',name:'Person',state,attrs:{device_class:'occupancy'}});
  const make = state => { const x = wired([blind('a','Left'),gate,person(state),group(['cover.a','cover.gate'])]);
    x.c.setPrefs(p=>{ p.entities['cover.gate'] = {gate_check:['binary_sensor.person']}; }); clearTimeout(x.c.prefsTimer); return x; };
  const busy = make('on');
  assert.equal(busy.c.gateHeld('cover.group','stop_cover'),false);
  assert.equal(busy.c.gateHeld('cover.group','close_cover'),true);
  assert.match(busy.c.deviceParts(busy.c.row('cover.group')).controls,/Person/);
  busy.c.gateAsk = null;
  await busy.c.call('covers','cover','close_cover',{entity_id:['cover.a','cover.group']},'');
  assert.deepEqual(busy.calls,[['close_cover',{entity_id:['cover.a']}]]);
  assert.equal(busy.c.gateAsk.id,'cover.group');
  assert.equal(make('off').c.gateHeld('cover.group','close_cover'),false);
});
