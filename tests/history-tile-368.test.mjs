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
  const data = await run('chartData')({config:{time_zone:'UTC'},callWS:async m=>{
    assert.equal(m.type,'recorder/statistics_during_period');
    assert.deepEqual([...m.types],['mean']);
    return {[entity]:[0,1,3,4,5].map(i=>({start:i*hour,mean:i===4 ? null : i}))};
  }},entity,'24h',false,24*hour);
  assert.deepEqual([...data.points.slice(0,6)],[0,1,null,3,null,5]);
  const svg = card.historyPlot(data,false,'W');
  assert.equal(svg.match(/<line /g).length,1);
  assert.equal(svg.match(/<circle /g).length,4);
});

test('#368 use recorder change for reset-aware consumption and mark incomplete days (#470)',async ()=>{
  const {run,card} = setup();
  const data = await run('chartData')({config:{time_zone:'UTC'},callWS:async m=>{
    assert.deepEqual([...m.types],['change']);
    return {[entity]:Array.from({length:48},(_,i)=>({start:i*hour,change:i===26 ? null : 0.5}))};
  }},entity,'30d',true,720*hour);
  assert.equal(data.points.length,30);
  assert.deepEqual([...data.points.slice(0,3)],[12,11.5,null]);
  assert.deepEqual([...data.partial.slice(0,3)],[false,true,false]);
  assert.equal(card.historyPlot(data,true,'kWh').match(/<rect /g).length,2);
  assert.match(card.historyPlot(data,true,'kWh'),/kWh · Incomplete day/);
  assert.equal(card.historyPlot(data,true,'kWh').match(/<rect class="part"/g).length,1);
});

test('#368 history fallback weights state duration and preserves unavailable intervals',async ()=>{
  const {run} = setup();
  const data = await run('chartData')({config:{time_zone:'UTC'},callWS:async m=>{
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

test('#470 a daily mean uses the hours that exist, and a late last hour is asked for again',async ()=>{
  const {run,card} = setup();
  const load = skip => run('chartData')({config:{time_zone:'UTC'},callWS:async ()=>({[entity]:Array.from({length:168},(_,i)=>({start:i*hour,mean:i%24 < 12 ? 10 : 20})).filter((_,i)=>!skip(i))})},entity,'7d',false,168*hour);
  const night = await load(i=>i%24 < 6);
  assert.equal(night.points.filter(Number.isFinite).length,7);
  assert.ok(Math.abs(night.points[0] - (6*10 + 12*20)/18) < 1e-9);
  assert.equal(night.late,false);
  assert.doesNotMatch(card.historyPlot(night,false,'°C'),/Incomplete/);
  const gone = await load(i=>i < 24 || i === 167);
  assert.equal(gone.points[0],null);
  assert.ok(Number.isFinite(gone.points[6]));
  assert.equal(gone.late,true);
});

test('#510 a chart in a room opens its editor and saves, also without a name',()=>{
  const {card} = setup(), tab = 'room:salon', prefs = {entities:{},rooms:{},cameras:{},energy:{},ui:{tab_tiles:{[tab]:{special:{[id]:{type:'history',options:{entity,name:'',range:'24h'}}}}}}};
  card.prefs = () => prefs; card.setPrefs = f => f(prefs); card.queue = () => {}; card.toast = () => {};
  let opened = null; card.openEditor = e => { opened = e; };
  card.ui.page = 'room'; card.ui.area = 'salon';
  card.openSpecialTileEditor(tab,id); assert.equal(opened,null,'only while customising');
  card.editMode = true;
  card.openSpecialTileEditor(tab,id);
  assert.equal(opened?.id,id); assert.equal(opened.draft.name,'');
  const result = card.editSpecialTile(tab,'update',id,{instance:{type:'history',options:{entity,name:'Prąd',range:'7d'}},expected:opened.expected});
  assert.notEqual(result?.ok,false,JSON.stringify(result));
  card.ui.area = 'kuchnia'; opened = null;
  card.openSpecialTileEditor(tab,id); assert.equal(opened,null,'not from another room');
});

// the same tile on the tabs that are customised in another way, or shown on another page
function onTab(tab,page = tab,hide = []) {
  const {card} = setup(), prefs = {entities:{},rooms:{},cameras:{},energy:{},security:{},ui:{tab_tiles:{[tab]:{special:{[id]:{type:'history',options}},...(hide.length ? {hide} : {})}}}};
  card.prefs = () => prefs; card.setPrefs = f => f(prefs); card.queue = () => {}; card.toast = () => {}; card.armTap = () => true;
  card.opened = null; card.openEditor = e => { card.opened = e; }; card.ui.page = page;
  return {card,prefs};
}
test('a chart on Security shows alone, and can be edited and removed',()=>{
  const {card,prefs} = onTab('security');
  assert.ok(card.secSections().some(s=>s.key === 'extra'),'the only added tile');
  card.openSpecialTileEditor('security',id); assert.equal(card.opened,null);
  card.secEdit = true;
  card.openSpecialTileEditor('security',id); assert.equal(card.opened?.id,id);
  assert.ok(!card.tabEdit,'Security keeps its own mode');
  assert.notEqual(card.editSpecialTile('security','remove',id)?.ok,false);
  assert.equal(prefs.ui.tab_tiles?.security?.special,undefined);
});

test('a chart from Heating shown in Climate can be edited and removed',()=>{
  const {card,prefs} = onTab('heating','climate');
  card.heatInClimate = () => true; card.tabEdit = 'climate';
  card.openSpecialTileEditor('heating',id); assert.equal(card.opened?.id,id); assert.equal(card.tabEdit,'climate');
  assert.notEqual(card.editSpecialTile('heating','remove',id)?.ok,false);
  assert.equal(prefs.ui.tab_tiles?.heating?.special,undefined);
  const own = onTab('heating','climate').card; own.heatInClimate = () => false; own.tabEdit = 'climate';
  own.openSpecialTileEditor('heating',id); assert.equal(own.opened,null);
});

test('a hidden chart can be shown again on every tab',()=>{
  for (const tab of ['rooms','media','calendar','bins','heating','security','room:salon']) {
    const {card,prefs} = onTab(tab,tab,[`tile:${id}`]);
    assert.equal(card.tabExtraBlock(tab,false),'',tab);
    assert.match(card.tabExtraBlock(tab,true),new RegExp(`data-act="tab-tile-show" data-tab="${tab}" data-val="tile:${id}"`),tab);
    card.editTabTile(tab,'show',`tile:${id}`);
    assert.ok(!prefs.ui.tab_tiles[tab].hide?.includes(`tile:${id}`),tab);
    assert.doesNotMatch(card.tabExtraBlock(tab,true),/tab-tile-show/,tab);
  }
});
