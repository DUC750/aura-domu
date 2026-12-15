import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

// Adapted from deku-m/aura-domu parcels-tile for the specialised tile contract.
const parcel = (carrier, barcode, status, extra = {}) => ({carrier, barcode, sender:null, receiver:null, contents:null, status, raw_status:null,
  delivered:status === 'delivered', delivered_at:null, planned_from:null, planned_to:null, pickup:false, pickup_point:null,
  url:`https://track.example/${barcode}`, weight:null, dimensions:null, history:null, ...extra});
const sensor = (id, parcels, platform, tkey, extra = {}) => ({id, state:String(parcels.length), attrs:{parcels, by_carrier:{}}, platform, tkey, ...extra});
const plain = v => JSON.parse(JSON.stringify(v)); // the card runs in its own realm
const card = (entities, config = {}, services = {}) => { const hass = makeHass({entities}); hass.config.time_zone = 'Europe/Amsterdam'; hass.services = services; const c = cardWith(hass, {language:'en', ...config}, {specialTileCreation:true}); c.queue = () => {}; return c; };
const text = v => String(v || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
const AGG = 'sensor.parcel_aggregator_inkomende_pakketten';

test('parcels use explicit instances and leave regular entity tiles alone', () => {
  const c = card([sensor(AGG, [parcel('PostNL','A1','in_transit'), parcel('DHL','B1','at_pickup_point',{pickup:true,pickup_point:'Kiosk 4'}), parcel('DPD','C1','problem',{contents:'Shoes'}), parcel('GLS','D1','out_for_delivery'), parcel('UPS','E1','delivered')], 'parcel_aggregator', 'incoming'),
    {id:'sensor.temp', state:'21', attrs:{unit_of_measurement:'°C'}}]);
  assert.equal(c.ownTileGroup(c.row(AGG)), 'sensors');
  assert.doesNotMatch(c.customEntityTile(AGG), /parcel-tile/);
  const tile = c.parcelTile([]);
  assert.match(tile, /tile wide-tile parcel-tile active/);
  assert.doesNotMatch(c.parcelTile([],true), /href=|track-open|untrack/);
  const groups = [...tile.matchAll(/data-group="([a-z]+)"/g)].map(m=>m[1]);
  assert.deepEqual(groups, ['attention','today','pickup','way','delivered']);
  assert.match(text(tile), /Needs attention: 1/);
  assert.match(text(tile), /Shoes/);
  assert.match(tile, /<span class="when">Kiosk 4<\/span>/);
});

test('order inside the tile: problems first, then today, pickup, on the way; earlier delivery first; newest delivered first', () => {
  const t = h => new Date(Date.now() + h * 3600e3).toISOString();
  const c = card([sensor(AGG, [
    parcel('A','late','in_transit',{planned_from:t(48)}), parcel('B','soon','in_transit',{planned_from:t(2)}),
    parcel('C','odd','lost_in_space'), parcel('D','pick','at_pickup_point'), parcel('E','bad','problem'), parcel('F','today','out_for_delivery'),
    parcel('G','back','returning'), parcel('H','new','registered'), parcel('I','old','delivered',{delivered_at:t(-30)}), parcel('J','fresh','delivered',{delivered_at:t(-1)})], 'parcel_aggregator', 'incoming')]);
  assert.deepEqual(plain(c.parcelsOf([AGG]).map(p=>p.barcode)), ['bad','back','today','pick','soon','late','new','odd','fresh','old']);
  assert.equal(c.parcelsOf([AGG]).find(p=>p.barcode === 'odd').status, 'unknown');
});

test('delivered and outgoing sensors: everything counts as delivered, outgoing shows the receiver', () => {
  const c = card([
    sensor('sensor.parcel_aggregator_delivered', [parcel('PostNL','D0','in_transit')], 'parcel_aggregator', 'delivered'),
    sensor('sensor.parcel_aggregator_outgoing', [parcel('PostNL','O1','in_transit',{receiver:'Oma'})], 'parcel_aggregator', 'outgoing'),
  ]);
  assert.match(c.parcelTile(['sensor.parcel_aggregator_delivered']), /Delivered: 1[\s\S]*data-group="delivered"/);
  assert.match(text(c.parcelTile(['sensor.parcel_aggregator_outgoing'])), /Oma/);
});

test('a row links to tracking only for http(s) addresses and escapes the parcel text', () => {
  const c = card([]);
  const ok = c.parcelRow({...parcel('PostNL','X1','in_transit',{contents:'<img src=x onerror=alert(1)>'}),dir:'in'});
  assert.match(ok, /^<div class="parcel-row" data-status="in_transit"><a class="parcel-main" href="https:\/\/track\.example\/X1" target="_blank" rel="noopener noreferrer"/);
  assert.ok(!ok.includes('<img'), 'contents must be escaped');
  const bad = c.parcelRow({...parcel('PostNL','X2','in_transit',{url:'javascript:alert(1)'}),dir:'in'});
  assert.match(bad, /^<div class="parcel-row" data-status="in_transit"><div class="parcel-main">/);
  assert.ok(!bad.includes('javascript:'));
  for (const url of ['https://','https://user:pw@example.org']) assert.doesNotMatch(c.parcelRow(parcel('A','id','unknown',{url})), /href=/);
});

test('Parcel Aggregator wins over carriers (also with a translated entity_id), carriers are merged without duplicates', () => {
  const agg = card([
    sensor(AGG, [parcel('PostNL','3SA1','in_transit')], 'parcel_aggregator', 'incoming'),
    sensor('sensor.postnl_inkomende_pakketten', [parcel('PostNL','3SA1','in_transit'), parcel('PostNL','3SA2','in_transit')], 'postnl', 'incoming_parcels'),
  ]);
  assert.deepEqual(plain(agg.parcelSources()), [AGG]);
  const carriers = card([
    sensor('sensor.postnl_incoming_parcels', [parcel('PostNL','A1','in_transit'), parcel('PostNL','A2','out_for_delivery')], 'postnl', 'incoming_parcels'),
    sensor('sensor.dhl_incoming_parcels', [parcel('DHL','B1','at_pickup_point'), parcel('PostNL','A1','in_transit')], 'dhl_parcel', 'incoming_parcels'),
    {id:'sensor.something_incoming', state:'3', attrs:{}, platform:'other', tkey:'incoming'},
  ]);
  assert.deepEqual(plain(carriers.parcelsOf(carriers.parcelSources()).map(p=>p.barcode)), ['A2','B1','A1']);
  const bare = card([sensor('sensor.parcel_aggregator_incoming_parcels', [parcel('DPD','D1','registered')], null, null, {noRegistry:true})]);
  assert.deepEqual(plain(bare.parcelSources()), ['sensor.parcel_aggregator_incoming_parcels']);
});

test('the tile follows sensor updates even when Aura keeps its model (only states changed)', () => {
  const c = card([sensor(AGG, [parcel('PostNL','A1','in_transit')], 'parcel_aggregator', 'incoming')]);
  assert.equal(c.parcelsOf([AGG]).length, 1);
  const st = c._hass.states[AGG];
  c._hass = {...c._hass, states:{...c._hass.states, [AGG]:{...st, state:'2', attributes:{...st.attributes, parcels:[...st.attributes.parcels, parcel('DHL','B1','in_transit')]}}}};
  assert.equal(c.parcelsOf([AGG]).length, 2);
});

test('manual selection stays isolated on loss of access, automatic selection falls back only on unavailable data',()=>{
  const carrier = 'sensor.carrier_incoming_parcels';
  const c = card([sensor(AGG, [], 'parcel_aggregator','incoming'),sensor(carrier,[parcel('DHL','private','registered')],'dhl','incoming_parcels')]);
  assert.match(c.parcelTile([]),/No parcels/);
  assert.match(c.parcelTile([carrier]),/private/);
  c._hass.states[AGG].state = 'unavailable';
  assert.match(c.parcelTile([]),/private/);
  assert.doesNotMatch(c.parcelTile([AGG]),/private/);
  c.row(carrier).hidden = true;
  assert.match(c.parcelTile([carrier]),/Unavailable/);
  c.row(carrier).hidden = false;
  c._hass.states[carrier].attributes.parcels = {};
  assert.match(c.parcelTile([]),/Unavailable/);
  delete c._hass.states[carrier];
  assert.doesNotMatch(c.parcelTile([carrier]),/private/);
});

test('instance options are bounded, deduplicated and independent of live data and credentials',()=>{
  const c = card([sensor(AGG,[parcel('A','sensitive','registered')],'parcel_aggregator','incoming')]);
  const id = 't'+'a'.repeat(32), second = 't'+'b'.repeat(32);
  const instance = entities=>({type:'parcels',options:{entities}});
  c.toast = c.renderPageScene = ()=>{};
  c.$ = ()=>null;
  c.gotPrefs('user',{own:{own1:{icon:'tree',tiles:{special:{[id]:instance([AGG,AGG]),[second]:instance([])}}}}});
  c.ui.page = c.tabEdit = 'own1';
  const backup = c.backupText();
  assert.doesNotMatch(backup,/sensitive/);
  assert.equal(c.importPrefs(backup),true);
  assert.deepEqual(plain(c.tabCustom('own1').special),{[id]:instance([AGG]),[second]:instance([])});
  assert.ok(c.pickOptions('tab_add','own1').options.some(([k])=>k==='special:parcels'));
  const opts = c.specialPickerOptions('parcels','entities',{entities:[]});
  assert.equal(opts.max,10);
  assert.equal(opts.empty,'Automatic');
  for (const entities of [42,['light.lamp'],['sensor.x#part'],Array.from({length:11},(_,i)=>'sensor.t'+i)]) {
    assert.equal(c.editSpecialTile('own1','update',id,{expected:instance([AGG]),instance:instance(entities)}).ok,false);
  }
  assert.equal(c.editSpecialTile('own1','update',id,{expected:instance([AGG]),instance:{type:'parcels',options:{entities:[],url:'x'}}}).ok,false);
  assert.deepEqual(plain(c.tabCustom('own1').special[id]),instance([AGG]));
});

test('live attribute changes keep the same count and malformed rows do not break the list',()=>{
  const c = card([sensor(AGG,[parcel('A','original','registered')],'parcel_aggregator','incoming')]);
  assert.match(c.parcelTile([]),/original/);
  c._hass.states[AGG].attributes.parcels = [null,42,{sender:{}},parcel('A','replacement','unknown')];
  assert.match(c.parcelTile([]),/replacement/);
  assert.doesNotMatch(c.parcelTile([]),/original/);
});
