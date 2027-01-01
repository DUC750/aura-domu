import assert from 'node:assert/strict';
import test from 'node:test';
import {loadCard} from './harness.mjs';

function setup(config = {}, prefs = [], answers = {}, metadata = {}, sensors = {}) {
  const {AuraDomu,storage,run} = loadCard();
  // the average per day counts the days since the start of the month, so the whole clock stands at 5 December
  run(`Date = class extends Date {
    constructor(...args) { super(...(args.length ? args : ['2026-12-05T12:00:00'])); }
    static now() { return new Date().getTime(); }
  };`);
  const c = new AuraDomu();
  const calls = [];
  c._hass = {language:'en',config:{currency:'EUR'}, states:{},callWS:async msg=>{
    calls.push(msg);
    if (msg.type === 'energy/get_prefs') return {energy_sources:prefs,device_consumption:[]};
    if (msg.type === 'energy/info') return {cost_sensors:sensors};
    if (msg.type === 'recorder/get_statistics_metadata') return msg.statistic_ids.map(id=>({statistic_id:id,statistics_unit_of_measurement:metadata[id]}));
    if (msg.type === 'recorder/statistic_during_period') return {change:answers[msg.statistic_id]?.[msg.calendar.period]};
    throw Error(msg.type);
  }};
  c.config = {language:'en',energy_page:config};
  c.energyPrefs = {energy_sources:prefs,device_consumption:[]};
  c.queue = ()=>{};
  c.applyLang();
  const evaluate = async () => { const plan = c.energyCostPlan(config); await c.loadEnergyCosts(plan); return c.energyCostSummary(plan,config); };
  return {c,storage,calls,evaluate};
}
const grid = (fields={})=>({type:'grid',stat_energy_from:'sensor.grid',...fields});

test('form saves a fixed tariff without YAML and values historical grid kWh, never power', async ()=>{
  const {c,storage,evaluate,calls} = setup({},[],{'sensor.grid':{day:4,month:40},'sensor.home':{day:5,month:50}},
    {'sensor.grid':'Wh','sensor.home':'kWh'});
  c.toast = ()=>{};
  c.saveEnergyCostConfig(new Map([['price','0.25'],['currency','eur'],['grid','sensor.grid'],['home','sensor.home']]));
  assert.equal(JSON.parse(storage.get('aura-domu:energy-costs')).currency,'EUR');
  const out = await evaluate();
  assert.equal(out.today.value,1);
  assert.equal(out.month.value,10);
  assert.equal(out.mean.value,2);
  assert.equal(out.month.estimate,true);
  assert.equal(out.totalToday,5);
  assert.equal(out.totalMonth,50);
  assert.ok(calls.filter(x=>x.type==='recorder/statistic_during_period').every(x=>x.units.energy==='kWh'));
});

test('uses HA-generated cost history for a dynamic tariff and never the current rate or a fixed override',async ()=>{
  const prefs = [grid({entity_energy_price:'sensor.agile'})];
  const {c,evaluate,calls} = setup({costs:{price:.9,currency:'GBP',grid:'sensor.grid'}},prefs,
    {'sensor.agile_cost':{day:-1,month:32},'sensor.grid':{day:4,month:40}},
    {'sensor.agile_cost':'GBP','sensor.grid':'kWh'},{'sensor.grid':'sensor.agile_cost'});
  await c.loadEnergyPrefs();
  const out=await evaluate();
  assert.equal(out.today.value,-1);
  assert.equal(out.month.value,32);
  assert.equal(out.month.estimate,false);
  assert.equal(out.month.currency,'GBP');
  assert.equal(calls.some(x=>x.statistic_id === 'sensor.agile'),false);
  c.energyCostSensors={};
  assert.equal((await evaluate()).month,null);
});

test('uses fixed legacy HA flow only as an estimate and preserves zero and null',async ()=>{
  const {evaluate}=setup({},[{type:'grid',flow_from:[{stat_energy_from:'sensor.grid',number_energy_price:.25}]}],
    {'sensor.grid':{day:0,month:null}},{'sensor.grid':'kWh'});
  const out=await evaluate();
  assert.equal(out.today.value,0);
  assert.equal(out.today.estimate,true);
  assert.equal(out.month,null);
  assert.equal(out.mean,null);
});

test('manual cumulative cost and separate device readings in PLN are not added together',async ()=>{
  const {evaluate}=setup({costs:{cost:'sensor.house_cost',devices:{'sensor.kettle':'sensor.kettle_cost','sensor.duplicate':'sensor.house_cost'}}},
    [grid({stat_cost:'sensor.old_cost'})],
    {'sensor.house_cost':{day:8,month:80},'sensor.kettle_cost':{day:.5,month:5}},
    {'sensor.house_cost':'PLN','sensor.kettle_cost':'PLN'});
  const out=await evaluate();
  assert.equal(out.today.value,8);
  assert.equal(out.month.currency,'PLN');
  assert.equal(out.devices.length,1);
  assert.equal(out.devices[0].month.value,5);
});

test('missing currency or different currencies cannot produce a partial cost total; power is never used',async ()=>{
  const sources = [grid({stat_cost:'sensor.eur'}),{type:'grid',stat_energy_from:'sensor.second',stat_cost:'sensor.usd'}];
  for (const unit of ['USD',undefined,'W']) {
    const {evaluate}=setup({},sources,{'sensor.eur':{day:3,month:30},'sensor.usd':{day:5,month:50}}, {'sensor.eur':'EUR','sensor.usd':unit,'sensor.grid':'W'});
    const out=await evaluate();
    assert.equal(out.today,null);
    assert.equal(out.month,null);
    assert.equal(out.totalToday,null);
  }
});

test('existing Energy YAML keeps working without opting into costs',()=>{
  const {c,calls}=setup({power:'sensor.grid_power'});
  const html={};
  c.setHTML=(id,value)=>{html[id]=value;};
  c.renderEnergyCosts(c.config.energy_page);
  assert.match(html['#energy-cost-settings'],/Energy cost settings/);
  assert.equal(html['#energy-cost-results'],'');
  assert.equal(calls.length,0);
  c.renderEnergyCosts({costs:false});
  assert.equal(html['#energy-cost-settings'],'');
});
