// #78 heat pump on the Heating tab: off by default (nothing changes), switched on in Settings or by YAML
// heating_page.heat_pump; each row is a role the user picks a sensor for, only picked rows are shown.
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith, loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const trv = (id, attrs = {}) => ({id, name:id, state:'heat', attrs:{current_temperature:20, temperature:21, hvac_action:'idle', hvac_modes:['off','heat'], ...attrs}});
const s = (id, state, unit, dc, name = id) => ({id, name, state:String(state), attrs:{...(unit ? {unit_of_measurement:unit} : {}), ...(dc ? {device_class:dc} : {})}});
const pump = [
  s('sensor.heat_pump_compressor_power', 1450, 'W', 'power', 'Heat pump Compressor power'),
  s('sensor.heat_pump_electricity_today', 7.8, 'kWh', 'energy', 'Heat pump Electricity today'),
  s('sensor.heat_pump_heat_today', 31.2, 'kWh', 'energy', 'Heat pump Heat today'),
  s('sensor.heat_pump_status', 'heating', null, 'enum', 'Heat pump Status'),
  s('sensor.heat_pump_flow', 34.5, '°C', 'temperature', 'Heat pump Flow temperature'),
  s('sensor.heat_pump_modulation', 46, '%', null, 'Heat pump Modulation'),
  {id:'water_heater.dhw', name:'Hot water', state:'eco', attrs:{current_temperature:48, temperature:50}},
  {id:'binary_sensor.heat_pump_fault', name:'Heat pump Fault', state:'off', attrs:{device_class:'problem'}},
  {id:'binary_sensor.heat_pump_aux', name:'Heat pump Backup heater', state:'on', attrs:{}},
  s('sensor.house_power', 2100, 'W', 'power', 'House power'),
];
const card = (heating = {}, extra = []) => cardWith(makeHass({entities:[trv('climate.main', {hvac_action:'idle'}), trv('climate.a'), ...pump, ...extra]}),
  {heating_page:{source:'climate.main', rooms:[{name:'Living', climate:'climate.a'}], ...heating}});
function body(c) {
  const html = {};
  c.setHTML = (sel, v) => { html[sel] = v; }; c.$ = () => ({textContent:'', hidden:false, querySelector:() => null, style:{setProperty(){}}, dataset:{}}); c.queue = () => {};
  c.renderHeating();
  return {body:html['#heating-body'], scene:html['#heating-scene-copy'] || ''};
}
const tap = (c, mode) => c.click({target:{closest:() => ({dataset:{act:'heat-pump', mode}, setAttribute() {}})}});
const pick = (c, role, val) => c.setPrefs(p => { if (val) p.ui[`heat_pump_${role}`] = val; else delete p.ui[`heat_pump_${role}`]; });

test('default: off, Heating tab unchanged, Settings shows the switch only', () => {
  const c = card(), {body:b, scene} = body(c);
  assert.equal(c.heatPumpOn(), false);
  assert.doesNotMatch(b, /heatpump|Pompa ciepła/);
  assert.match(b, /Kocioł/);
  assert.match(b, /Praca kotła dziś/);
  assert.match(scene, /Kocioł/);
  assert.equal(c.heatBoilerId(), 'climate.main');
  const t = c.heatPumpTile();
  assert.match(t, /data-mode="off" aria-pressed="true"/);
  assert.doesNotMatch(t, /heat-pump-pick/);
});

test('switched on: auto power + electricity today + hot water, other rows only when picked', () => {
  const c = card();
  tap(c, 'on');
  assert.equal(c.prefs().ui.heat_pump, 'on');
  assert.equal(c.heatPumpEntity('power'), 'sensor.heat_pump_compressor_power');
  assert.equal(c.heatPumpEntity('energy_today'), 'sensor.heat_pump_electricity_today');
  assert.equal(c.heatPumpEntity('hot_water'), 'water_heater.dhw');
  // one sensor per role in the pool -> proposed too (heat today, status, flow, modulation, fault, backup heater)
  assert.equal(c.heatPumpEntity('heat_today'), 'sensor.heat_pump_heat_today');
  assert.equal(c.heatPumpEntity('status'), 'sensor.heat_pump_status');
  assert.equal(c.heatPumpEntity('flow_temp'), 'sensor.heat_pump_flow');
  assert.equal(c.heatPumpEntity('modulation'), 'sensor.heat_pump_modulation');
  assert.equal(c.heatPumpEntity('fault'), 'binary_sensor.heat_pump_fault');
  assert.equal(c.heatPumpEntity('aux_heater'), 'binary_sensor.heat_pump_aux');
  for (const r of ['status','heat_today','flow_temp','modulation','fault','aux_heater']) pick(c, r, 'none');
  const {body:b, scene} = body(c);
  assert.match(b, /class="tile wide-tile heatpump active"/);
  assert.match(b, /Moc teraz<\/span><b>1450 W|Moc teraz<\/span><b>1[\s.,]?450 W/);
  assert.match(b, /Prąd dziś/);
  assert.match(b, /Ciepła woda<\/span><b>48[^<]*Eco|Ciepła woda<\/span><b>48/);
  assert.doesNotMatch(b, /Odszranianie|Usterka|Modulacja|COP/);
  // name follows the heat pump, state from its power (50 W default)
  assert.match(scene, /Pompa ciepła/);
  assert.equal(c.heatBoilerId(), 'sensor.heat_pump_compressor_power');
  assert.equal(c.heatOnMin(), 50);
  assert.equal(c.heatOn(), true);
  assert.match(b, /według pompy ciepła/);
  assert.match(b, /Praca pompy ciepła dziś/);
  assert.match(c.heatPumpTile(), /heat-pump-pick/);
});

test('picked rows, computed COP, warning and fault colours, "do not show"', () => {
  const c = card();
  tap(c, 'on');
  pick(c, 'status', 'sensor.heat_pump_status');
  pick(c, 'heat_today', 'sensor.heat_pump_heat_today');
  pick(c, 'aux_heater', 'binary_sensor.heat_pump_aux');
  pick(c, 'fault', 'binary_sensor.heat_pump_fault');
  pick(c, 'modulation', 'sensor.heat_pump_modulation');
  pick(c, 'hot_water', 'none');
  let {body:b} = body(c);
  assert.match(b, /COP dziś \(wyliczony\)<\/span><b>4/);
  assert.match(b, /<div class="warn"><span>Grzałka elektryczna<\/span><b>włączona/);
  assert.match(b, /Usterka<\/span><b>OK/);
  assert.match(b, /Modulacja<\/span><b>46 %/);
  assert.doesNotMatch(b, /Ciepła woda/);
  c._hass.states['binary_sensor.heat_pump_fault'].state = 'on';
  c._model = null; c.model = null;
  c.hass = {...c._hass, states:{...c._hass.states}};
  ({body:b} = body(c));
  assert.match(b, /<div class="bad"><span>Usterka<\/span>/);
});

test('YAML heat_pump switches it on; Settings "off" wins; boiler sensor keeps priority', () => {
  const c = card({heat_pump:{power:'sensor.heat_pump_compressor_power', flow_temp:'sensor.heat_pump_flow'}, boiler:'climate.a'});
  assert.equal(c.heatPumpOn(), true);
  assert.equal(c.heatBoilerId(), 'climate.a');
  assert.equal(c.heatOnMin(), 30);
  const {body:b} = body(c);
  assert.match(b, /Temperatura zasilania<\/span><b>34/);
  tap(c, 'off');
  assert.equal(c.prefs().ui.heat_pump, 'off');
  assert.doesNotMatch(body(c).body, /heatpump/);
  tap(c, 'on');
  assert.equal(c.prefs().ui.heat_pump, undefined);
  assert.equal(c.heatPumpOn(), true);
});

test('no auto guess when two sensors fit; picker lists heat pump sensors first', () => {
  const c = card({}, [s('sensor.heat_pump_power_2', 10, 'W', 'power', 'Heat pump Fan power')]);
  tap(c, 'on');
  assert.equal(c.heatPumpEntity('power'), null);
  const o = c.heatPumpOptions('power');
  assert.equal(o.options[0][1], 'Brak');
  assert.match(o.options[1][0], /^sensor\.heat_pump/);
  assert.ok(o.options.some(([v]) => v === 'sensor.house_power'));
  assert.ok(!o.options.some(([v]) => v === 'sensor.heat_pump_flow'));
});

test('flat without boiler: card appended after the foot', () => {
  const c = card({system:'rooms'});
  tap(c, 'on');
  assert.match(body(c).body, /heatpump/);
});

test('bad saved values are dropped', () => {
  const c = card();
  c.setPrefs(p => { p.ui.heat_pump = 'yes'; p.ui.heat_pump_power = 'not an entity'; p.ui.heat_pump_x = 'sensor.a'; p.ui.heat_pump_cop = 'none'; });
  const u = c.prefs().ui;
  assert.equal(u.heat_pump, undefined);
  assert.equal(u.heat_pump_power, undefined);
  assert.equal(u.heat_pump_x, undefined);
  assert.equal(u.heat_pump_cop, 'none');
});

test('no heating configured: no settings tile', () => {
  assert.equal(cardWith(makeHass({entities:[]}), {}).heatPumpTile(), '');
});

const sensorOnly = (heating_page, options = {}) => cardWith(makeHass({
  entities:[...pump.filter(({id}) => id.startsWith('sensor.') || id.startsWith('binary_sensor.')),
    {id:'binary_sensor.compressor', name:'Compressor', state:'on'}],
}), {...(heating_page && {heating_page}), ...options});

test('#324: mapped sensors enable the Heating tab without a thermostat or a source', () => {
  const heat_pump = {
    status:'binary_sensor.compressor',
    power:'sensor.heat_pump_compressor_power',
    flow_temp:'sensor.heat_pump_flow',
  };

  for (const config of [{system:'auto'}, {system:'boiler', boiler:heat_pump.power, boiler_on_power:50, hide_tiles:['plan']}]) {
    const c = sensorOnly({...config, heat_pump});
    let writes = 0;
    c._hass.callApi = async () => { writes++; };
    c._hass.states['automation.heating_plan'] = {entity_id:'automation.heating_plan', state:'on', attributes:{id:'aura_domu_heating_plan'}};
    c.setPrefs(p => { p.rooms['@heatplan'] = {eid:'schedule.heating', ids:'climate.former_thermostat'}; });
    assert.equal(c.hpPrefs().eid, 'schedule.heating');
    assert.equal(c.heatCfg()?.source, null);
    assert.equal(c.heatSystem(), 'rooms');
    assert.equal(c.tabVisible('heating'), true);
    assert.match(c.heatPumpTile(), /heat-pump-pick/);
    const {body: html} = body(c);
    assert.match(html, /class="tile wide-tile heatpump side/);
    assert.match(html, /Temperatura zasilania/);
    assert.doesNotMatch(html, /data-act="(?:heat-mode|heat-all|hp-toggle|hp-open)"/);
    assert.equal(writes, 0, 'opening a sensor-only tab does not rewrite an existing heating automation');
    assert.equal(c.heatRooms().length, 0);
  }
});

test('#324: saved compressor status enables the tab and respects manual hiding', () => {
  const c = sensorOnly(null, {hidden_tabs:['heating']});
  c.setPrefs(p => {
    p.ui.heat_pump = 'on';
    p.ui.heat_pump_status = 'binary_sensor.compressor';
  });
  assert.equal(c.tabAvailable('heating'), true);
  assert.equal(c.tabVisible('heating'), false);

  const model = c.getModel();
  let settings;
  c.queue = () => {};
  c.setHTML = (selector, html) => { if (selector === '#settings-body') settings = html; };
  c.renderSettings(model.rooms, model.rows);
  const toggle = settings.match(/<button[^>]*data-act="tab-toggle" data-tab="heating"[^>]*>/)?.[0];
  assert.ok(toggle);
  assert.doesNotMatch(toggle, /\bdisabled\b/);
  assert.match(toggle, /aria-pressed="false"/);
  c.toggleTab('heating');
  assert.equal(c.tabVisible('heating'), true);
  assert.match(body(c).body, /class="tile wide-tile heatpump side/);
});

test('#324: missing or disabled mappings do not create a Heating tab', () => {
  const power = 'sensor.heat_pump_compressor_power';
  for (const heat_pump of [{}, {power:'sensor.missing'}]) {
    const c = sensorOnly({system:'auto', heat_pump});
    assert.equal(c.tabAvailable('heating'), false);
  }
  const c = sensorOnly({system:'auto', heat_pump:{power}});
  c.setPrefs(p => { p.ui.heat_pump_power = 'none'; });
  assert.equal(c.tabAvailable('heating'), false);
  c.setPrefs(p => {
    delete p.ui.heat_pump_power;
    p.ui.heat_pump = 'off';
  });
  assert.equal(c.tabAvailable('heating'), false);
});

test('header drawing: thermometer shows the main thermostat (measured and target), the dial the COP; only swapped on a change', () => {
  const c = card({heat_pump:{flow_temp:'sensor.heat_pump_flow', hot_water:'water_heater.dhw', power:'sensor.heat_pump_compressor_power', energy_today:'sensor.heat_pump_electricity_today', heat_today:'sensor.heat_pump_heat_today', modulation:'sensor.heat_pump_modulation'}});
  const r = c.heatPumpReadings();
  assert.deepEqual([r.unit, r.temp, r.target, r.mod, r.watt], ['°C', 20, 21, 46, 1450], 'thermostat, not flow or hot water');
  assert.equal(Math.round(r.cop * 10) / 10, 4, 'COP worked out from heat and electricity today');
  let writes = 0, html = '';
  const g = {set innerHTML(v) { writes++; html = v; }};
  c.$ = sel => sel === '.page-scene .hp-live' ? g : null;
  c.heatPumpHeader(); c.heatPumpHeader();
  assert.equal(writes, 1);
  assert.match(html, />COP 4<\/text>/);
  assert.match(html, />30<\/text>.*>20<\/text>.*>10<\/text>.*>°C<\/text>/s);
  assert.match(html, /class="wx-mark hp-target"/);
  const off = card(); off.$ = () => { throw new Error('not touched when the heat pump is off'); };
  off.heatPumpHeader();
});

test('header drawing: a thermostat without a measured temperature shows its target; °F scale; nothing invented without readings', () => {
  const only = cardWith(makeHass({entities:[trv('climate.main', {current_temperature:null, temperature:19.5}), trv('climate.a'), ...pump]}), {heating_page:{source:'climate.main', heat_pump:{}, rooms:[{name:'Living', climate:'climate.a'}]}}).heatPumpReadings();
  assert.equal(only.temp, 19.5); assert.ok(Number.isNaN(only.target));
  const {run} = loadCard(), live = o => run(`heatPumpLive(${o})`);
  const top = o => Number(live(o).match(/class="wx-mercury" d="M548 ([\d.]+)V/)[1]);
  assert.ok(top('{temp:24}') < top('{temp:18}'), 'warmer = higher');
  assert.match(live(`{unit:'°F',temp:70}`), />90<\/text>.*>70<\/text>.*>50<\/text>.*>°F<\/text>/s);
  assert.match(live('{mod:46,watt:900}'), />46%<\/text>/);
  assert.match(live('{watt:900}'), />900 W<\/text>/);
  assert.match(live('{watt:1450}'), />1[.,]5 kW<\/text>/);
  assert.doesNotMatch(live('{}'), /<text|NaN|undefined|wx-hot-arc|hp-target/);
  assert.doesNotMatch(live('{cop:99,temp:900,target:-50}'), /NaN|undefined/);
});
