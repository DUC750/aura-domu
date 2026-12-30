// #481 the system mode of a heat pump follows its compressor, and a valve sensor tells hot water from home heating
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const thermo = (id, attrs = {}, state = 'heat') => ({id, name:id, state, attrs:{current_temperature:20, temperature:21, hvac_action:'idle', hvac_modes:['off','heat'], ...attrs}});
const bin = (id, state) => ({id, name:id, state, attrs:{}});
const COMP = 'binary_sensor.ivt_compressor', VALVE = 'binary_sensor.ivt_switch_valve_1';
const PICKS = {heat_pump:'on', heat_pump_compressor:COMP, heat_pump_dhw_valve:VALVE};
const home = ({comp = 'on', valve = 'off', ui = PICKS, page = {}, main = {}, mainState = 'heat', extra = []} = {}) => {
  const c = cardWith(makeHass({entities:[thermo('climate.main', main, mainState), thermo('climate.a', {hvac_action:'heating'}), bin(COMP, comp), bin(VALVE, valve), ...extra]}),
    {heating_page:{source:'climate.main', rooms:[{name:'Living', climate:'climate.a'}], ...page}});
  c.setPrefs(p => { Object.assign(p.ui, ui); });
  return c;
};
function body(c) {
  const html = {};
  c.setHTML = (sel, v) => { html[sel] = v; }; c.$ = () => ({textContent:'', hidden:false, querySelector:() => null, style:{setProperty(){}}, dataset:{}}); c.queue = () => {};
  c.renderHeating();
  return html['#heating-body'];
}
const mode = html => /Tryb systemu: ([^<]*)</.exec(html)[1];
const big = html => /tile boiler[\s\S]*?big-value">([^<]*)</.exec(html)[1];
const demand = html => /Żądanie ciepła<\/span><b>([^<]*)</.exec(html)[1];
const seen = o => { const b = body(home(o)); return [mode(b), big(b), demand(b)]; };

test('compressor off: standby, also with the valve on', () => {
  for (const valve of ['on','off']) assert.deepEqual(seen({comp:'off', valve}), ['Czuwa','Czuwa','Nie – czuwa']);
});

test('compressor on: the valve tells hot water from home heating', () => {
  assert.deepEqual(seen({valve:'on'}), ['Grzanie CWU','Grzanie CWU','TAK – CWU']);
  assert.deepEqual(seen({valve:'off'}), ['Grzanie CO','Grzanie CO','TAK – CO']);
  assert.match(body(home({valve:'on'})), /tile boiler heating active/);
});

test('a valve that works the other way round is one choice in Settings', () => {
  const ui = {...PICKS, heat_pump_valve_on:'home'};
  assert.equal(seen({valve:'on', ui})[0], 'Grzanie CO');
  assert.equal(seen({valve:'off', ui})[0], 'Grzanie CWU');
  const c = home();
  assert.match(c.heatPumpTile(), /data-act="heat-valve" data-mode="dhw" aria-pressed="true"/);
  c.click({target:{closest:() => ({dataset:{act:'heat-valve', mode:'home'}, setAttribute() {}})}});
  assert.equal(c.prefs().ui.heat_pump_valve_on, 'home');
});

test('a valve with words instead of on and off', () => {
  const at = state => home({ui:{...PICKS, heat_pump_dhw_valve:'sensor.valve'}, extra:[{id:'sensor.valve', name:'Valve', state, attrs:{}}]}).heatPumpKind(true);
  assert.deepEqual(['Hot water','DHW','dhw_heating','Heating','heating_circuit','CO','something'].map(at), ['dhw','dhw','dhw','home','home','home',null]);
});

test('no valve or no reading: as before, never a guess', () => {
  const {heat_pump_dhw_valve, ...ui} = PICKS;
  assert.deepEqual(seen({ui}), ['Ogrzewanie','Grzeje','TAK – grzeje']);
  assert.deepEqual(seen({valve:'unavailable'}), ['Ogrzewanie','Grzeje','TAK – grzeje']);
  assert.deepEqual(seen({comp:'unavailable'}), ['Ogrzewanie','Brak odczytu','—']);
  assert.equal(seen({comp:'off', mainState:'off'})[0], 'Wyłączone');
});

test('cooling is not called home heating', () => {
  assert.equal(home({mainState:'cool', main:{hvac_action:'cooling'}}).heatPumpKind(true), null);
  assert.equal(home({mainState:'cool', main:{hvac_action:'cooling'}, valve:'on'}).heatPumpKind(true), 'dhw');
});

test('while the pump heats water, the rooms do not say that they get heat', () => {
  const flow = o => { const c = home(o); return c.heatRoomState(c.heatRooms()[0]).flow; };
  assert.equal(flow({valve:'off'}), true);
  assert.equal(flow({valve:'on'}), false);
});

test('every pump: a pump known by its power also shows standby; a boiler stays as it was', () => {
  const power = w => [{id:'sensor.hp_power', name:'Heat pump power', state:String(w), attrs:{unit_of_measurement:'W', device_class:'power'}}];
  const ui = {heat_pump:'on', heat_pump_power:'sensor.hp_power'};
  assert.equal(seen({ui, extra:power(8)})[0], 'Czuwa');
  assert.equal(seen({ui, extra:power(1400)})[0], 'Ogrzewanie');
  assert.equal(seen({ui:{}, page:{boiler:COMP}, comp:'off'})[0], 'Ogrzewanie');
});

test('the compressor from Settings wins over YAML and counts the running time of the heat pump', () => {
  const c = home({page:{boiler:'binary_sensor.other'}, extra:[bin('binary_sensor.other','off')]});
  assert.equal(c.heatBoilerId(), COMP);
  assert.match(body(c), /Praca pompy ciepła dziś[\s\S]*według pompy ciepła/);
  // compressor given as a frequency
  const hz = n => home({ui:{...PICKS, heat_pump_compressor:'sensor.hz'}, extra:[{id:'sensor.hz', name:'Compressor', state:String(n), attrs:{unit_of_measurement:'Hz'}}]}).heatOn();
  assert.deepEqual([hz(0), hz(46)], [false, true]);
});

test('next to a boiler and on the heat pump tile the same words', () => {
  const ui = {...PICKS, heat_pump_boiler:'both', heat_source:'climate.main', heat_pump_climate:'climate.a'};
  assert.equal(home({ui, valve:'on'}).heatPumpNow().word, 'Grzanie CWU');
  assert.equal(home({ui, valve:'off'}).heatPumpNow().word, 'Grzanie CO');
  const off = home({ui, comp:'off'}).heatPumpNow();
  assert.deepEqual([off.on, off.word, off.note], [false, 'Czuwa', 'stan wg: Sprężarka']);
  assert.match(home({valve:'on'}).heatPumpCard(), /big-value">Grzanie CWU/);
  assert.doesNotMatch(home().heatPumpCard(), /Sprężarka|Zawór ciepłej/);
});

test('Settings offer both sensors, and the account keeps only good values', () => {
  const c = home(), t = c.heatPumpTile();
  for (const id of ['heat_pump_compressor','heat_pump_dhw_valve']) assert.equal(t.split(`data-id="${id}"`).length - 1, 1);
  assert.ok(c.heatPumpOptions('compressor').options.some(([id]) => id === COMP));
  assert.ok(c.heatPumpOptions('dhw_valve').options.some(([id]) => id === VALVE));
  assert.doesNotMatch(home({ui:{}}).heatPumpTile(), /Sprężarka|heat-valve/);
});
