// #391: a virtual device can be added as a tile on Home, Energy and the other built-in tabs
import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const plain = v => JSON.parse(JSON.stringify(v));
const A = 'virtual:' + 'a'.repeat(32), B = 'virtual:' + 'b'.repeat(32);
const KA = 'virtual.' + 'a'.repeat(32), KB = 'virtual.' + 'b'.repeat(32);

function card({config = {}, devices = true} = {}) {
  const {AuraDomu, location} = loadCard(), c = new AuraDomu();
  location.pathname = '/aura-domu/dom';
  Object.defineProperty(c, 'isConnected', {value:true});
  c.config = config;
  c._hass = makeHass({language:'en', areas:[{id:'garden', name:'Garden'}], entities:[
    {id:'sensor.ph', name:'Acidity', area:'garden', state:'7.2'},
    {id:'sensor.pv_power', name:'PV power', area:'garden', state:'1200', attrs:{unit_of_measurement:'W', device_class:'power'}},
    {id:'sensor.pv_today', name:'PV today', area:'garden', state:'8.4', attrs:{unit_of_measurement:'kWh', device_class:'energy'}},
  ]});
  c.queue = c.toast = () => {};
  c.applyLang();
  c.virtualStorageKey = c.virtualDashboardKey();
  if (devices) c.receiveVirtualDevices({v:1, devices:{
    [A]:{name:'Pool', room:'garden', icon:'water', status:'', rows:[{entity:'sensor.ph', label:'pH'}]},
    [B]:{name:'Solar', room:'garden', icon:'device', status:'sensor.pv_power', rows:[{entity:'sensor.pv_today', label:'Today'}]},
  }});
  c.closePicker = () => {};
  return c;
}
const add = (c, tab, key) => { c.picking = {kind:'tab_add', id:tab, selected:null}; c.choosePicked(key); };

test('#391: "Add tile" on Home and Energy lists the virtual devices, sorted by name, without the ones already added', () => {
  const c = card();
  for (const tab of ['home', 'energy', 'climate', 'security']) {
    const opts = plain(c.pickOptions('tab_add', tab).options);
    assert.deepEqual(opts.filter(([k]) => k.startsWith('virtual.')), [[KA, 'Virtual device: Pool'], [KB, 'Virtual device: Solar']], tab);
  }
  add(c, 'home', KA);
  assert.deepEqual(plain(c.uiPrefs().tab_tiles.home.add), [KA]);
  assert.deepEqual(plain(c.pickOptions('tab_add', 'home').options).filter(([k]) => k.startsWith('virtual.')).map(([k]) => k), [KB]);
});

test('#391: the added tile is the same device card as in the room (rows and status), on Home and on Energy', () => {
  const c = card();
  add(c, 'home', KA);
  add(c, 'energy', KB);
  const m = c.getModel();
  const homeHtml = c.overview(m.rows, m.rooms);
  assert.match(homeHtml, /Pool/); assert.match(homeHtml, /pH/); assert.match(homeHtml, /7\.2/);
  const {visible} = c.resolveTabGroup('energy', [], {includeAdd:true});
  const tile = visible.find(it => it.key === `ent:${KB}`);
  assert.ok(tile, 'energy tile');
  assert.equal(tile.label, 'Solar');
  assert.equal(tile.html, c.deviceCard({...c.virtualDefinitions[B], [Object.getOwnPropertySymbols(c.getModel().roomsCfg.find(r => r.id === 'garden').devices[0])[0]]:B}));
  // the device stays in its room too
  assert.equal(c.getModel().roomsCfg.find(r => r.id === 'garden').devices.length, 2);
});

test('#391: removing the tile removes it from the tab; a deleted virtual device just disappears', () => {
  const c = card();
  add(c, 'home', KA); add(c, 'home', KB);
  c.editTabTile('home', 'hide', `ent:${KA}`);
  assert.deepEqual(plain(c.uiPrefs().tab_tiles.home.add), [KB]);
  c.receiveVirtualDevices({v:1, devices:{[A]:{name:'Pool', room:'garden', icon:'water', status:'', rows:[{entity:'sensor.ph', label:'pH'}]}}});
  const {visible} = c.resolveTabGroup('home', [], {includeAdd:true});
  assert.equal(visible.some(it => it.key === `ent:${KB}`), false);
});

test('#391: saved tile keys pass the stored settings check; bad keys and other dashboards show nothing', () => {
  const c = card();
  add(c, 'energy', KA);
  assert.deepEqual(plain(c.tabCustom('energy').add), [KA]);
  assert.equal(c.virtualTileId('virtual.xyz'), '');
  assert.equal(c.virtualTileId(KA), A);
  // virtual devices of another dashboard are not shown here
  c.virtualStorageKey = 'other';
  assert.equal(c.resolveTabGroup('energy', [], {includeAdd:true}).visible.length, 0);
  assert.equal(c.pickOptions('tab_add', 'energy').options.some(([k]) => k.startsWith('virtual.')), false);
});

test('#391: not offered on own tabs that do not exist, shared Home or with own YAML rooms (they have their own tile lists)', () => {
  const c = card();
  assert.equal(c.virtualTileTab('home'), true);
  assert.equal(c.virtualTileTab('energy'), true);
  assert.equal(c.virtualTileTab('own1'), false);
  assert.equal(c.virtualTileTab('room:garden'), false);
  c.sharedArea = area => area === 'home' ? {tiles:{}} : null;
  assert.equal(c.virtualTileTab('home'), false);
  const yaml = card({config:{rooms:[{id:'garden', name:'Garden'}]}});
  assert.equal(yaml.virtualTileList().length, 0);
});

// own tabs (#419): the same cards on a tab the user made
function ownCard(tiles = {}, opt) {
  const c = card(opt);
  c.setPrefs(q => { q.own.own1 = {name:'Pool', icon:'spark', tiles:{add:[KA, 'sensor.pv_today', KB], ...tiles}}; });
  const html = {};
  c.setHTML = (sel, v) => { html[sel] = v; };
  c.$ = () => null;
  c.renderPageScene = () => {};
  c.ui.page = 'own1';
  return {c, body:() => { c.renderOwnTab('own1'); return html['#own1-body']; }};
}

test('own tab: "Add tile" lists virtual devices and saves the chosen one in the tab', () => {
  const {c, body} = ownCard({add:['sensor.ph']});
  assert.equal(c.virtualTileTab('own1'), true);
  assert.equal(c.virtualTileTab('own2'), false, 'a tab that does not exist');
  add(c, 'own1', KA);
  assert.deepEqual(plain(c.ownTabs().own1.tiles.add), ['sensor.ph', KA]);
  assert.deepEqual(plain(c.pickOptions('tab_add', 'own1').options).filter(([k]) => k.startsWith('virtual.')).map(([k]) => k), [KB]);
  assert.match(body(), /Pool[\s\S]*7\.2/);
});

test('own tab: virtual devices are full cards in their own group; a deleted one disappears', () => {
  const {c, body} = ownCard();
  const html = body();
  assert.ok(html.includes(c.ownEntityTile(KA, 'own1')) && html.includes(c.ownEntityTile(KB, 'own1')));
  assert.equal(c.ownEntityTile(KA, 'own1'), c.resolveTabGroup('own1', [], {includeAdd:true}).visible.find(it => it.key === `ent:${KA}`).html);
  assert.match(html, /Devices<\/h2>[\s\S]*<div class="cards">/);
  assert.doesNotMatch(html, /virtual\.[ab]/);
  c.receiveVirtualDevices({v:1, devices:{[A]:{name:'Pool', room:'garden', icon:'water', status:'', rows:[{entity:'sensor.ph', label:'pH'}]}}});
  assert.doesNotMatch(body(), /Solar|virtual\.b/);
  assert.match(body(), /Pool/);
});

test('own tab with headers: virtual devices move between groups and a deleted one does not block the arrows', () => {
  const {c, body} = ownCard({sep:[{id:'s1', name:'Water'}], order:[`ent:${KA}`, `ent:${KB}`, 'ent:sensor.pv_today', 'sep:s1']});
  c.tabEdit = 'own1';
  assert.match(body(), /Pool[\s\S]*Water/);
  assert.equal(c.ownSepEdit('own1', 'move-to', `ent:${KA}`, 's1'), true);
  assert.deepEqual(plain(c.ownTabs().own1.tiles.order), [`ent:${KB}`, 'ent:sensor.pv_today', 'sep:s1', `ent:${KA}`]);
  c.receiveVirtualDevices({v:1, devices:{[A]:{name:'Pool', room:'garden', icon:'water', status:'', rows:[]}}});
  assert.equal(c.ownSepEdit('own1', 'next', 'ent:sensor.pv_today'), true);
  assert.deepEqual(plain(c.ownTabs().own1.tiles.order), [`ent:${KB}`, 'sep:s1', 'ent:sensor.pv_today', `ent:${KA}`]);
});

test('Customise: a virtual tile has "Edit" for the administrator instead of chips, on own and built-in tabs', () => {
  const {c, body} = ownCard({add:[KA]});
  c.tabEdit = 'own1';
  // the tools of a tile stand in the bar of the picked tile
  c.picked = {tab:'own1',key:`ent:${KA}`};
  c.canManageVirtual = () => false;
  body();
  assert.match(c.pickedTools, /tab-tile-hide/);
  assert.doesNotMatch(c.pickedTools, new RegExp(`data-id="${KA}"|virtual-edit|tab-tile-swap`));
  c.canManageVirtual = () => true;
  body();
  assert.match(c.pickedTools, new RegExp(`data-act="virtual-edit" data-val="${A}"`));
  add(c, 'energy', KB);
  c.picked = {tab:'energy',key:`ent:${KB}`};
  c.tabExtraBlock('energy', true);
  assert.match(c.pickedTools, new RegExp(`data-act="virtual-edit" data-val="${B}"`));
});

test('own tab: no "empty tab" message while the virtual devices are still loading', () => {
  const {c, body} = ownCard({add:[KA]}, {devices:false});
  c.virtualStorageStatus = 'loading';
  assert.doesNotMatch(body(), /own-empty/);
  c.virtualStorageStatus = 'ready';
  assert.match(body(), /own-empty/);
});
