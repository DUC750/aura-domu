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

test('#391: not offered on own tabs, shared Home or with own YAML rooms (they have their own tile lists)', () => {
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
