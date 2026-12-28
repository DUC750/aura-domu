import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const hour = 3600000, entity = 'sensor.energy', id = 't' + '1'.repeat(32);
const options = {entity,name:'Grid <import>',range:'24h'};
function setup() {
  const {AuraDomu,run} = loadCard(), card = new AuraDomu();
  card.config = {};
  card._hass = makeHass({language:'en',entities:[
    {id:entity,state:'0',attrs:{state_class:'total_increasing',unit_of_measurement:'kWh'}},
    {id:'sensor.text',state:'idle'}, {id:'light.bed',state:'on'},
    {id:'input_number.target',state:'18.5'}
  ]});
  card.applyLang();
  card.ui.page = 'home';
  return {card,run};
}

test('#368 picker, settings validation, sharing and safe rendering',()=>{
  const {card,run} = setup();
  assert.ok(card.pickOptions('tab_add','home').options.some(([k])=>k === 'special:history'));
  const ids = card.specialPickerOptions('history','entity',options).options.map(([k])=>k);
  assert.deepEqual([...ids].sort(),['','input_number.target',entity]);
  const instance = {type:'history',options};
  for (const range of ['24h','7d','30d']) {
    const tiles = {special:{[id]:{type:'history',options:{...options,range}}}};
    assert.ok(run('sharedTiles')(tiles));
    assert.equal(run('cleanTabTileEntry')(tiles).special[id].options.range,range);
  }
  for (const bad of [{range:'6m'},{entity:'light.bed'},{entity:''},{name:'a'.repeat(65)},{path:'x'}])
    assert.equal(run('cleanSpecialTile')({type:'history',options:{...options,...bad}}),null);
  const html = card.specialTileItem('home',id,instance).html;
  assert.match(html,/Grid &lt;import&gt;/);
  assert.match(html,/change\|kWh/);
});

test('#368 hourly means preserve missing periods, nulls and real zeros',async ()=>{
  const {run,card} = setup();
  const data = await run('chartData')({callWS:async m=>{
    assert.equal(m.type,'recorder/statistics_during_period');
    assert.deepEqual([...m.types],['mean']);
    return {[entity]:[0,1,3,4,5].map(i=>({start:i*hour,mean:i===4 ? null : i}))};
  }},entity,'24h',false,24*hour);
  assert.deepEqual([...data.points.slice(0,6)],[0,1,null,3,null,5]);
  const svg = card.historyPlot(data,false,'W');
  assert.equal(svg.match(/<line /g).length,1);
  assert.equal(svg.match(/<circle /g).length,4);
});

test('#368 use recorder change for reset-aware consumption and skip incomplete days',async ()=>{
  const {run,card} = setup();
  const data = await run('chartData')({callWS:async m=>{
    assert.deepEqual([...m.types],['change']);
    return {[entity]:Array.from({length:48},(_,i)=>({start:i*hour,change:i===26 ? null : 0.5}))};
  }},entity,'30d',true,720*hour);
  assert.equal(data.points.length,30);
  assert.deepEqual([...data.points.slice(0,3)],[12,null,null]);
  assert.equal(card.historyPlot(data,true,'kWh').match(/<rect /g).length,1);
});

test('#368 history fallback weights state duration and preserves unavailable intervals',async ()=>{
  const {run} = setup();
  const data = await run('chartData')({callWS:async m=>{
    if (m.type.startsWith('recorder/')) return {};
    assert.equal(m.type,'history/history_during_period');
    return {[entity]:[{lu:3600,s:'10'},{lc:4500,s:'20'},{lu:7200,s:'unavailable'},{lu:10800,s:'0'}]};
  }},entity,'24h',false,24*hour);
  assert.deepEqual([...data.points.slice(0,4)],[null,17.5,null,0]);
});

test('#368 duplicate tiles share a request and late responses cannot cross accounts',async ()=>{
  const {card} = setup();
  let resolve,calls = 0;
  card._hass.callWS = ()=>{ calls++; return new Promise(r=>resolve=r); };
  const tile = {dataset:{chart:entity+'|24h|change|kWh'},closest:()=>false};
  card.root = {querySelectorAll:()=>[tile,tile]};
  card.syncHistoryTiles();
  assert.equal(calls,1);
  card._hass.user = {id:'other'};
  const entries = card.historyMemo();
  resolve({});
  await new Promise(r=>setImmediate(r));
  assert.equal(entries.size,0);
});
